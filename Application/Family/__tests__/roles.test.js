import {
  FAMILY_SIDES,
  USER_ROLES,
  getFamilySideFromRole,
  isCollectorRole,
  isFamilyRole,
  resolveUserRole,
} from '../src/constants/roles';

describe('Role resolution & RBAC helpers', () => {
  test('resolves explicit bride_family and groom_family roles', () => {
    expect(resolveUserRole({ userType: 'bride_family' })).toBe(USER_ROLES.BRIDE_FAMILY);
    expect(resolveUserRole({ userType: 'groom_family' })).toBe(USER_ROLES.GROOM_FAMILY);
  });

  test('resolves collection_executive with familySideScope', () => {
    expect(
      resolveUserRole({ userType: 'collection_executive', familySideScope: 'bride' }),
    ).toBe(USER_ROLES.BRIDE_COLLECTOR);
    expect(
      resolveUserRole({ userType: 'collection_executive', familySideScope: 'groom' }),
    ).toBe(USER_ROLES.GROOM_COLLECTOR);
  });

  test('returns null for unauthorized or admin-only roles', () => {
    expect(resolveUserRole({ userType: 'admin' })).toBeNull();
    expect(resolveUserRole(null)).toBeNull();
  });

  test('identifies family vs collector roles and side', () => {
    expect(isFamilyRole(USER_ROLES.BRIDE_FAMILY)).toBe(true);
    expect(isFamilyRole(USER_ROLES.BRIDE_COLLECTOR)).toBe(false);
    expect(isCollectorRole(USER_ROLES.GROOM_COLLECTOR)).toBe(true);
    expect(getFamilySideFromRole(USER_ROLES.GROOM_FAMILY)).toBe(FAMILY_SIDES.GROOM);
  });
});
