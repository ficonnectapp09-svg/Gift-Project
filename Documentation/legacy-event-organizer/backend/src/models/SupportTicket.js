import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, trim: true, index: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true, index: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['wedding', 'moi_transaction', 'settlement', 'refund', 'moi_card', 'gift', 'travel', 'invitation', 'technical', 'other'],
      default: 'other',
      index: true,
    },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium', index: true },
    status: { type: String, enum: ['open', 'in_progress', 'escalated', 'resolved', 'closed'], default: 'open', index: true },
    weddingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wedding', index: true },
    internalNotes: [
      {
        note: { type: String, required: true },
        authorName: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    resolutionSummary: { type: String, trim: true },
    resolvedAt: { type: Date },
  },
  { collection: 'support_tickets', timestamps: true }
);

export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
