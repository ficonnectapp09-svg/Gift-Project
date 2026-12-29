import { Request } from 'express';
import { AuditLog } from '../models/index.js';
import { logger } from '../config/logger.js';

export interface RecordAuditParams {
  req?: Request;
  userId?: string;
  userEmail?: string;
  role?: string;
  action: string;
  module: string;
  recordId?: string;
  previousValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  reason?: string;
}

export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    const actor = params.req?.user;
    await AuditLog.create({
      userId: params.userId ?? actor?.id,
      userEmail: params.userEmail ?? actor?.email,
      role: params.role ?? actor?.roleName ?? 'system',
      action: params.action,
      module: params.module,
      recordId: params.recordId,
      previousValues: params.previousValues ?? null,
      newValues: params.newValues ?? null,
      reason: params.reason,
      ipAddress: params.req?.ip,
      userAgent: params.req?.get('user-agent'),
      timestamp: new Date(),
    });
  } catch (err) {
    logger.error('Failed to persist audit log entry', {
      module: params.module,
      action: params.action,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
