export const USER_ROLES = {
  BRIDE_FAMILY: 'bride_family',
  GROOM_FAMILY: 'groom_family',
  HOST_FAMILY: 'host_family',
  BRIDE_COLLECTOR: 'bride_collector',
  GROOM_COLLECTOR: 'groom_collector',
  HOST_COLLECTOR: 'host_collector',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];
export type FamilySide = 'bride' | 'groom' | 'host';

export interface BackendUser {
  id?: string;
  _id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  userType?: string;
  role?: string;
  familySideScope?: FamilySide | null;
  familySide?: FamilySide | null;
  status?: string;
  activeEventOwnerships?: Array<{ familySide?: FamilySide; status?: string }>;
  completedEventOwnershipCount?: number;
}

export function resolveUserRole(user: BackendUser | null | undefined): UserRole | null {
  if (!user) return null;
  const type = user.userType || user.role;
  const side = user.familySideScope || user.familySide;

  if (type === USER_ROLES.BRIDE_FAMILY) return USER_ROLES.BRIDE_FAMILY;
  if (type === USER_ROLES.GROOM_FAMILY) return USER_ROLES.GROOM_FAMILY;
  if (type === USER_ROLES.HOST_FAMILY) return USER_ROLES.HOST_FAMILY;
  if (type === USER_ROLES.BRIDE_COLLECTOR) return USER_ROLES.BRIDE_COLLECTOR;
  if (type === USER_ROLES.GROOM_COLLECTOR) return USER_ROLES.GROOM_COLLECTOR;
  if (type === USER_ROLES.HOST_COLLECTOR) return USER_ROLES.HOST_COLLECTOR;

  if (type === 'collection_executive' || type === 'collector') {
    if (side === 'groom') return USER_ROLES.GROOM_COLLECTOR;
    if (side === 'host') return USER_ROLES.HOST_COLLECTOR;
    if (side === 'bride') return USER_ROLES.BRIDE_COLLECTOR;
  }
  if (type === 'family') {
    if (side === 'groom') return USER_ROLES.GROOM_FAMILY;
    if (side === 'host') return USER_ROLES.HOST_FAMILY;
    if (side === 'bride') return USER_ROLES.BRIDE_FAMILY;
  }
  if (type === 'guest' && user.activeEventOwnerships?.length) {
    const activeSide = user.activeEventOwnerships[0]?.familySide || 'host';
    if (activeSide === 'groom') return USER_ROLES.GROOM_FAMILY;
    if (activeSide === 'bride') return USER_ROLES.BRIDE_FAMILY;
    return USER_ROLES.HOST_FAMILY;
  }
  return null;
}

export function isCompletedEventOwner(user: BackendUser | null | undefined): boolean {
  return Boolean(user && !resolveUserRole(user) && (user.completedEventOwnershipCount || 0) > 0);
}

export function isFamilyRole(role: UserRole | null): boolean {
  return role === USER_ROLES.BRIDE_FAMILY || role === USER_ROLES.GROOM_FAMILY || role === USER_ROLES.HOST_FAMILY;
}

export function isCollectorRole(role: UserRole | null): boolean {
  return (
    role === USER_ROLES.BRIDE_COLLECTOR ||
    role === USER_ROLES.GROOM_COLLECTOR ||
    role === USER_ROLES.HOST_COLLECTOR
  );
}

export function getFamilySideFromRole(role: UserRole | null): FamilySide {
  if (role === USER_ROLES.GROOM_FAMILY || role === USER_ROLES.GROOM_COLLECTOR) {
    return 'groom';
  }
  if (role === USER_ROLES.HOST_FAMILY || role === USER_ROLES.HOST_COLLECTOR) {
    return 'host';
  }
  return 'bride';
}

export function getRoleDisplayLabel(role: UserRole | null): string {
  switch (role) {
    case USER_ROLES.BRIDE_FAMILY:
      return 'Bride Family';
    case USER_ROLES.GROOM_FAMILY:
      return 'Groom Family';
    case USER_ROLES.HOST_FAMILY:
      return 'Host Family';
    case USER_ROLES.BRIDE_COLLECTOR:
      return 'Bride Moi Collector';
    case USER_ROLES.GROOM_COLLECTOR:
      return 'Groom Moi Collector';
    case USER_ROLES.HOST_COLLECTOR:
      return 'Host Moi Collector';
    default:
      return 'Family Portal';
  }
}

export function getRoleDefaultDashboard(role: UserRole | null): string {
  if (isCollectorRole(role)) return '/collector/dashboard';
  if (isFamilyRole(role)) return '/family/dashboard';
  return '/login';
}
