/**
 * Authoritative roles supported by the single Family & Moi Collection mobile app.
 * Role is always determined by the backend user/session payload, never trusted from client input.
 */
export const USER_ROLES = {
  BRIDE_FAMILY: 'bride_family',
  GROOM_FAMILY: 'groom_family',
  HOST_FAMILY: 'host_family',
  BRIDE_COLLECTOR: 'bride_collector',
  GROOM_COLLECTOR: 'groom_collector',
  HOST_COLLECTOR: 'host_collector',
};

export const FAMILY_SIDES = {
  BRIDE: 'bride',
  GROOM: 'groom',
  HOST: 'host',
};

/**
 * Resolves the normalized role from backend user profile.
 * Handles both explicit userType ('bride_family', 'groom_family') and
 * 'collection_executive' combined with backend-supplied familySideScope ('bride' | 'groom').
 */
export const resolveUserRole = (user) => {
  if (!user) {
    return null;
  }
  const type = user.userType || user.role;
  const side = user.familySideScope || user.familySide || user.side;

  if (type === USER_ROLES.BRIDE_FAMILY) {
    return USER_ROLES.BRIDE_FAMILY;
  }
  if (type === USER_ROLES.GROOM_FAMILY) {
    return USER_ROLES.GROOM_FAMILY;
  }
  if (type === USER_ROLES.HOST_FAMILY) {
    return USER_ROLES.HOST_FAMILY;
  }
  if (type === USER_ROLES.BRIDE_COLLECTOR) {
    return USER_ROLES.BRIDE_COLLECTOR;
  }
  if (type === USER_ROLES.GROOM_COLLECTOR) {
    return USER_ROLES.GROOM_COLLECTOR;
  }
  if (type === USER_ROLES.HOST_COLLECTOR) {
    return USER_ROLES.HOST_COLLECTOR;
  }
  if (type === 'collection_executive' || type === 'collector') {
    if (side === FAMILY_SIDES.GROOM) {
      return USER_ROLES.GROOM_COLLECTOR;
    }
    if (side === FAMILY_SIDES.HOST) {
      return USER_ROLES.HOST_COLLECTOR;
    }
    if (side === FAMILY_SIDES.BRIDE) {
      return USER_ROLES.BRIDE_COLLECTOR;
    }
  }
  if (type === 'family') {
    if (side === FAMILY_SIDES.GROOM) {
      return USER_ROLES.GROOM_FAMILY;
    }
    if (side === FAMILY_SIDES.HOST) {
      return USER_ROLES.HOST_FAMILY;
    }
    if (side === FAMILY_SIDES.BRIDE) {
      return USER_ROLES.BRIDE_FAMILY;
    }
  }
  if (type === 'guest' && Array.isArray(user.activeEventOwnerships) && user.activeEventOwnerships.length > 0) {
    const activeSide = user.activeEventOwnerships[0]?.familySide || FAMILY_SIDES.HOST;
    if (activeSide === FAMILY_SIDES.GROOM) return USER_ROLES.GROOM_FAMILY;
    if (activeSide === FAMILY_SIDES.BRIDE) return USER_ROLES.BRIDE_FAMILY;
    return USER_ROLES.HOST_FAMILY;
  }
  return null;
};

export const isCompletedEventOwner = (user) =>
  Boolean(user && !resolveUserRole(user) && (user.completedEventOwnershipCount || 0) > 0);

export const isFamilyRole = (role) =>
  role === USER_ROLES.BRIDE_FAMILY || role === USER_ROLES.GROOM_FAMILY || role === USER_ROLES.HOST_FAMILY;

export const isCollectorRole = (role) =>
  role === USER_ROLES.BRIDE_COLLECTOR || role === USER_ROLES.GROOM_COLLECTOR || role === USER_ROLES.HOST_COLLECTOR;

export const getFamilySideFromRole = (role) => {
  if (role === USER_ROLES.BRIDE_FAMILY || role === USER_ROLES.BRIDE_COLLECTOR) {
    return FAMILY_SIDES.BRIDE;
  }
  if (role === USER_ROLES.GROOM_FAMILY || role === USER_ROLES.GROOM_COLLECTOR) {
    return FAMILY_SIDES.GROOM;
  }
  if (role === USER_ROLES.HOST_FAMILY || role === USER_ROLES.HOST_COLLECTOR) {
    return FAMILY_SIDES.HOST;
  }
  return FAMILY_SIDES.BRIDE;
};

export const getRoleDisplayLabel = (role) => {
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
      return 'Gift Project Family';
  }
};
