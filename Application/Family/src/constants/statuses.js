export const STATUS_VARIANT = {
  active: 'success',
  approved: 'success',
  confirmed: 'success',
  accepted: 'success',
  successful: 'success',
  completed: 'success',
  paid: 'success',
  received: 'success',
  attended: 'success',
  checked_in: 'success',
  sent: 'info',
  assigned: 'info',
  generated: 'info',
  unassigned: 'neutral',
  pending: 'warning',
  verification_required: 'warning',
  partial: 'warning',
  invited: 'info',
  not_attended: 'neutral',
  declined: 'danger',
  blocked: 'danger',
  cancelled: 'danger',
  suspended: 'danger',
  rejected: 'danger',
  failed: 'danger',
  reversed: 'danger',
  refunded: 'warning',
  used: 'neutral',
  read: 'neutral',
  unread: 'info',
};

export const getStatusVariant = (status) => {
  if (!status) {
    return 'neutral';
  }
  const key = String(status).trim().toLowerCase().replace(/\s+/g, '_');
  return STATUS_VARIANT[key] || 'neutral';
};
