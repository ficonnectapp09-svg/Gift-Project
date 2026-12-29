import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as adminOps from '../services/adminOps.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import {
  createAdminUserSchema,
  createSupportTicketSchema,
  sendNotificationSchema,
  updateSupportTicketSchema,
} from '../validators/domain.validator.js';

export const notificationsRouter = Router();
notificationsRouter.use(authenticate, requireAdminPortal);
notificationsRouter.get(
  '/',
  requirePermission('notifications:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminOps.listNotifications(req.query);
    res.json({ success: true, data });
  })
);
notificationsRouter.post(
  '/',
  requirePermission('notifications:send'),
  validateSchema(sendNotificationSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const created = await adminOps.sendNotification(req.body, req);
    res.status(201).json({ success: true, data: created });
  })
);
notificationsRouter.patch(
  '/:id/read',
  requirePermission('notifications:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await adminOps.markNotificationRead(p(req.params.id));
    res.json({ success: true, data: updated });
  })
);

export const supportRouter = Router();
supportRouter.use(authenticate, requireAdminPortal);
supportRouter.get(
  '/',
  requirePermission('support:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminOps.listSupportTickets(req.query);
    res.json({ success: true, data });
  })
);
supportRouter.post(
  '/',
  requirePermission('support:create'),
  validateSchema(createSupportTicketSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await adminOps.createSupportTicket(req.body, req);
    res.status(201).json({ success: true, data: ticket });
  })
);
supportRouter.patch(
  '/:id',
  requirePermission('support:update'),
  validateSchema(updateSupportTicketSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await adminOps.updateSupportTicket(p(req.params.id), req.body, req);
    res.json({ success: true, data: ticket });
  })
);

export const usersRouter = Router();
usersRouter.use(authenticate, requireAdminPortal);
usersRouter.get(
  '/',
  requirePermission('users:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminOps.listAdminUsers(req.query);
    res.json({ success: true, data });
  })
);
usersRouter.post(
  '/',
  requirePermission('users:create'),
  validateSchema(createAdminUserSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await adminOps.createAdminUser(req.body, req);
    res.status(201).json({ success: true, data: user });
  })
);
usersRouter.put(
  '/:id',
  requirePermission('users:update'),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await adminOps.updateAdminUser(p(req.params.id), req.body, req);
    res.json({ success: true, data: user });
  })
);
usersRouter.get(
  '/roles-permissions',
  requirePermission('users:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminOps.listRolesAndPermissions();
    res.json({ success: true, data });
  })
);
usersRouter.post(
  '/roles',
  requirePermission('users:roles'),
  asyncHandler(async (req: Request, res: Response) => {
    const role = await adminOps.upsertRolePermissions(undefined, req.body, req);
    res.status(201).json({ success: true, data: role });
  })
);
usersRouter.put(
  '/roles/:roleId',
  requirePermission('users:roles'),
  asyncHandler(async (req: Request, res: Response) => {
    const role = await adminOps.upsertRolePermissions(p(req.params.roleId), req.body, req);
    res.json({ success: true, data: role });
  })
);

export const settingsRouter = Router();
settingsRouter.use(authenticate, requireAdminPortal);
settingsRouter.get(
  '/',
  requirePermission('settings:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const settings = await adminOps.listSystemSettings();
    res.json({ success: true, data: settings });
  })
);
settingsRouter.put(
  '/:settingKey',
  requirePermission('settings:update'),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await adminOps.upsertSystemSetting(p(req.params.settingKey), req.body, req);
    res.json({ success: true, data: updated });
  })
);

export const auditLogsRouter = Router();
auditLogsRouter.use(authenticate, requireAdminPortal);
auditLogsRouter.get(
  '/',
  requirePermission('audit_logs:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminOps.listAuditLogs(req.query);
    res.json({ success: true, data });
  })
);
