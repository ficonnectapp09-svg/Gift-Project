import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', index: true },
    actorEmail: { type: String, trim: true, lowercase: true },
    action: { type: String, required: true, trim: true, index: true },
    module: { type: String, required: true, trim: true, index: true },
    recordId: { type: String, trim: true },
    previousValues: { type: mongoose.Schema.Types.Mixed },
    newValues: { type: mongoose.Schema.Types.Mixed },
    reason: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    userAgent: { type: String, trim: true },
  },
  { collection: 'audit_logs', timestamps: true }
);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
