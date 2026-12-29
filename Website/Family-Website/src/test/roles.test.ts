import { describe, expect, it } from 'vitest';
import {
  USER_ROLES,
  getFamilySideFromRole,
  getRoleDefaultDashboard,
  isCollectorRole,
  isFamilyRole,
  resolveUserRole,
} from '../constants/roles';

describe('Family Website RBAC & Role Resolution', () => {
  it('resolves all 4 authorized backend roles', () => {
    expect(resolveUserRole({ userType: 'bride_family' })).toBe(USER_ROLES.BRIDE_FAMILY);
    expect(resolveUserRole({ userType: 'groom_family' })).toBe(USER_ROLES.GROOM_FAMILY);
    expect(resolveUserRole({ userType: 'collection_executive', familySideScope: 'bride' })).toBe(
      USER_ROLES.BRIDE_COLLECTOR
    );
    expect(resolveUserRole({ userType: 'collection_executive', familySideScope: 'groom' })).toBe(
      USER_ROLES.GROOM_COLLECTOR
    );
  });

  it('rejects admin/unauthorized user types', () => {
    expect(resolveUserRole({ userType: 'admin' })).toBeNull();
    expect(resolveUserRole(null)).toBeNull();
  });

  it('maps dashboards, family sides, and role guards accurately', () => {
    expect(isFamilyRole(USER_ROLES.BRIDE_FAMILY)).toBe(true);
    expect(isCollectorRole(USER_ROLES.GROOM_COLLECTOR)).toBe(true);
    expect(getFamilySideFromRole(USER_ROLES.GROOM_FAMILY)).toBe('groom');
    expect(getRoleDefaultDashboard(USER_ROLES.BRIDE_FAMILY)).toBe('/family/dashboard');
    expect(getRoleDefaultDashboard(USER_ROLES.BRIDE_COLLECTOR)).toBe('/collector/dashboard');
  });
});
