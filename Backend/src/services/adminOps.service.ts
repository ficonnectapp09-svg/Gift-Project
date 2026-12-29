import bcrypt from 'bcryptjs';
import { Request } from 'express';
import {
  AdminRole,
  AuditLog,
  Notification,
  Permission,
  SupportTicket,
  SystemSetting,
  User,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { buildDateRangeFilter } from '../validators/common.validator.js';
import { recordAuditLog } from './audit.service.js';
import { dispatchNotificationMessage } from './messaging.service.js';

// --- Notifications ---
export async function listNotifications(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.channel && query.channel !== 'all') filter.channel = String(query.channel);
  if (query.deliveryStatus && query.deliveryStatus !== 'all') filter.deliveryStatus = String(query.deliveryStatus);
  if (query.isRead === 'true') filter.isRead = true;
  if (query.isRead === 'false') filter.isRead = false;
  return paginateQuery(Notification, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function sendNotification(data: Record<string, unknown>, req: Request) {
  const notification = await dispatchNotificationMessage({
    channel: (data.channel as 'in_app' | 'email' | 'sms' | 'whatsapp') || 'in_app',
    recipientUserId: data.recipientUserId as string | undefined,
    recipientEmail: data.recipientEmail as string | undefined,
    recipientPhone: data.recipientPhone as string | undefined,
    title: String(data.title),
    message: String(data.message),
    templateKey: data.templateKey as string | undefined,
    module: (data.module as string) || 'notifications',
    sentBy: req.user?.id,
  });
  await recordAuditLog({ req, action: 'NOTIFICATION_DISPATCHED', module: 'notifications', recordId: String(notification._id), newValues: { channel: notification.channel, deliveryStatus: notification.deliveryStatus } });
  return notification;
}

export async function markNotificationRead(id: string) {
  return Notification.findByIdAndUpdate(id, { isRead: true, readAt: new Date() }, { new: true });
}

// --- Support Tickets ---
export async function listSupportTickets(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.priority && query.priority !== 'all') filter.priority = String(query.priority);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ ticketNumber: rx }, { subject: rx }, { requesterName: rx }, { requesterEmail: rx }];
  }
  return paginateQuery(SupportTicket, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'assignedTo', select: 'name email' },
    { path: 'escalatedTo', select: 'name email' },
    { path: 'weddingId', select: 'weddingCode brideName groomName' },
  ]);
}

export async function createSupportTicket(data: Record<string, unknown>, req: Request) {
  const ticket = await SupportTicket.create({
    ...data,
    ticketNumber: generateCode('TKT'),
  });
  await recordAuditLog({ req, action: 'SUPPORT_TICKET_CREATED', module: 'support', recordId: String(ticket._id), newValues: { ticketNumber: ticket.ticketNumber, priority: ticket.priority } });
  return ticket;
}

export async function updateSupportTicket(id: string, data: Record<string, unknown>, req: Request) {
  const ticket = await SupportTicket.findById(id);
  if (!ticket) throw new AppError(404, 'Support ticket not found', 'NOT_FOUND');

  const prev = { status: ticket.status, priority: ticket.priority, assignedTo: ticket.assignedTo };
  if (data.status) ticket.status = data.status as typeof ticket.status;
  if (data.priority) ticket.priority = data.priority as typeof ticket.priority;
  if (data.assignedTo !== undefined) ticket.assignedTo = data.assignedTo as never;
  if (data.escalatedTo) {
    ticket.escalatedTo = data.escalatedTo as never;
    ticket.escalationReason = data.escalationReason ? String(data.escalationReason) : 'Escalated by admin';
    ticket.escalatedAt = new Date();
    ticket.status = 'escalated';
  }
  if (data.internalNote && req.user) {
    ticket.internalNotes.push({
      note: String(data.internalNote),
      authorId: req.user.id as never,
      authorName: req.user.name,
      createdAt: new Date(),
    });
  }
  if (data.resolutionSummary) {
    ticket.resolutionSummary = String(data.resolutionSummary);
  }
  if (data.status === 'resolved' || data.status === 'closed') {
    ticket.resolvedBy = req.user?.id as never;
    ticket.resolvedAt = new Date();
  }
  await ticket.save();

  await recordAuditLog({
    req,
    action: 'SUPPORT_TICKET_UPDATED',
    module: 'support',
    recordId: id,
    previousValues: prev,
    newValues: { status: ticket.status, priority: ticket.priority },
  });
  return ticket;
}

// --- Users & RBAC Roles ---
export async function listAdminUsers(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = { userType: 'admin' };
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  return paginateQuery(User, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'roleId', select: 'name slug permissions' },
  ]);
}

export async function createAdminUser(
  data: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    roleId: string;
    customPermissions?: string[];
    deniedPermissions?: string[];
    familySideScope?: 'bride' | 'groom' | null;
  },
  req: Request
) {
  const role = await AdminRole.findById(data.roleId).lean();
  if (!role) throw new AppError(404, 'Role not found', 'ROLE_NOT_FOUND');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    name: data.name,
    email: data.email.toLowerCase(),
    phone: data.phone,
    passwordHash,
    userType: 'admin',
    roleId: role._id,
    customPermissions: data.customPermissions ?? [],
    deniedPermissions: data.deniedPermissions ?? [],
    familySideScope: data.familySideScope ?? null,
    status: 'active',
  });

  await recordAuditLog({
    req,
    action: 'ADMIN_USER_CREATED',
    module: 'users',
    recordId: String(user._id),
    newValues: { email: user.email, roleSlug: role.slug, familySideScope: user.familySideScope },
  });

  const safeObj = user.toObject();
  delete (safeObj as { passwordHash?: string }).passwordHash;
  return safeObj;
}

export async function updateAdminUser(id: string, data: Record<string, unknown>, req: Request) {
  const user = await User.findById(id);
  if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

  const prev = { status: user.status, roleId: user.roleId, familySideScope: user.familySideScope };
  if (data.name) user.name = String(data.name);
  if (data.phone !== undefined) user.phone = String(data.phone);
  if (data.roleId) user.roleId = data.roleId as never;
  if (Array.isArray(data.customPermissions)) user.customPermissions = data.customPermissions as string[];
  if (Array.isArray(data.deniedPermissions)) user.deniedPermissions = data.deniedPermissions as string[];
  if (data.familySideScope !== undefined) user.familySideScope = data.familySideScope as 'bride' | 'groom' | null;
  if (data.status) {
    user.status = data.status as typeof user.status;
    if (data.status !== 'active') user.tokenVersion += 1;
  }
  await user.save();

  await recordAuditLog({
    req,
    action: 'ADMIN_USER_UPDATED',
    module: 'users',
    recordId: id,
    previousValues: prev,
    newValues: data,
  });
  return user;
}

export async function listRolesAndPermissions() {
  const [roles, permissions] = await Promise.all([
    AdminRole.find({}).sort({ isSystemRole: -1, name: 1 }).lean(),
    Permission.find({}).sort({ module: 1, key: 1 }).lean(),
  ]);
  return { roles, permissions };
}

export async function upsertRolePermissions(
  roleId: string | undefined,
  data: { name: string; description?: string; permissions: string[]; isActive?: boolean },
  req: Request
) {
  if (roleId) {
    const role = await AdminRole.findById(roleId);
    if (!role) throw new AppError(404, 'Role not found', 'NOT_FOUND');
    const prevPerms = [...role.permissions];
    role.name = data.name;
    if (data.description !== undefined) role.description = data.description;
    role.permissions = data.permissions;
    if (typeof data.isActive === 'boolean') role.isActive = data.isActive;
    await role.save();
    await recordAuditLog({
      req,
      action: 'ROLE_PERMISSIONS_UPDATED',
      module: 'users',
      recordId: roleId,
      previousValues: { permissionsCount: prevPerms.length },
      newValues: { permissionsCount: data.permissions.length },
    });
    return role;
  }

  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const role = await AdminRole.create({
    name: data.name,
    slug,
    description: data.description || '',
    permissions: data.permissions,
    isSystemRole: false,
    isActive: true,
  });
  await recordAuditLog({ req, action: 'ROLE_CREATED', module: 'users', recordId: String(role._id), newValues: { slug } });
  return role;
}

// --- Platform Settings ---
export async function listSystemSettings() {
  return SystemSetting.find({}).sort({ section: 1, settingKey: 1 }).lean();
}

export async function upsertSystemSetting(
  settingKey: string,
  input: { section: string; value: Record<string, unknown>; reason?: string },
  req: Request
) {
  const existing = await SystemSetting.findOne({ settingKey });
  if (existing) {
    const prevValue = existing.value;
    const nextVersion = existing.version + 1;
    existing.history.push({
      version: nextVersion,
      previousValue: prevValue,
      newValue: input.value,
      changedBy: req.user?.id as never,
      changedByName: req.user?.name,
      reason: input.reason,
      changedAt: new Date(),
    });
    existing.value = input.value;
    existing.version = nextVersion;
    existing.updatedBy = req.user?.id as never;
    await existing.save();

    await recordAuditLog({
      req,
      action: 'SYSTEM_SETTING_UPDATED',
      module: 'settings',
      recordId: String(existing._id),
      previousValues: prevValue,
      newValues: input.value,
      reason: input.reason,
    });
    return existing;
  }

  const created = await SystemSetting.create({
    settingKey,
    section: input.section,
    value: input.value,
    version: 1,
    history: [
      {
        version: 1,
        previousValue: {},
        newValue: input.value,
        changedBy: req.user?.id,
        changedByName: req.user?.name,
        reason: input.reason || 'Initial configuration',
        changedAt: new Date(),
      },
    ],
    updatedBy: req.user?.id,
  });

  await recordAuditLog({
    req,
    action: 'SYSTEM_SETTING_CREATED',
    module: 'settings',
    recordId: String(created._id),
    newValues: input.value,
    reason: input.reason,
  });
  return created;
}

// --- Audit Logs ---
export async function listAuditLogs(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.module && query.module !== 'all') filter.module = String(query.module);
  if (query.action) filter.action = new RegExp(escapeRegex(String(query.action)), 'i');
  if (query.recordId) filter.recordId = String(query.recordId);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ userEmail: rx }, { action: rx }, { module: rx }, { recordId: rx }, { reason: rx }];
  }
  Object.assign(filter, buildDateRangeFilter(query.startDate as string, query.endDate as string, 'timestamp'));

  return paginateQuery(
    AuditLog,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: 'timestamp',
      sortOrder: 'desc',
      allowedSortFields: ['timestamp', 'createdAt'],
    },
    [{ path: 'userId', select: 'name email' }]
  );
}
