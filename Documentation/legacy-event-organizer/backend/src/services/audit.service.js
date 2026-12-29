import { AuditLog } from '../models/index.js';

export async function recordAuditLog({ req, organizerId, actorEmail, action, module, recordId, previousValues, newValues, reason }) {
  try {
    await AuditLog.create({
      organizerId: organizerId || req?.organizer?.id,
      actorEmail: actorEmail || req?.organizer?.email,
      action,
      module,
      recordId: recordId ? String(recordId) : undefined,
      previousValues,
      newValues,
      reason,
      ipAddress: req?.ip,
      userAgent: req?.get?.('user-agent'),
    });
  } catch {
    // Audit logging should never crash primary business flow if non-critical
  }
}
