/**
 * Status badge mappings for uniform display across modules.
 */
export const STATUS_VARIANTS = {
  approved: 'success',
  verified: 'success',
  paid: 'success',
  completed: 'success',
  active: 'success',
  resolved: 'success',
  closed: 'neutral',
  pending: 'warning',
  in_progress: 'info',
  processing: 'info',
  eligible: 'info',
  open: 'info',
  under_review: 'warning',
  rejected: 'danger',
  failed: 'danger',
  cancelled: 'danger',
  unverified: 'neutral',
};

export const getStatusVariant = (status) => {
  if (!status || typeof status !== 'string') {
    return 'neutral';
  }
  const normalized = status.trim().toLowerCase().replace(/\s+/g, '_');
  return STATUS_VARIANTS[normalized] || 'neutral';
};
