import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Shield } from 'lucide-react';
import { adminOpsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';

export function UsersAccessPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [roles, setRoles] = useState<Record<string, unknown>[]>([]);
  const [permissions, setPermissions] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<Record<string, unknown> | null>(null);
  const [rolePerms, setRolePerms] = useState<string[]>([]);
  const [userForm, setUserForm] = useState({ name: '', email: '', phone: '', password: '', roleId: '', familySideScope: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rpRes] = await Promise.all([
        adminOpsApi.users({ limit: 50 }),
        adminOpsApi.rolesPermissions(),
      ]);
      setUsers(uRes.items || []);
      setRoles(rpRes.roles || []);
      setPermissions(rpRes.permissions || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminOpsApi.createUser({
        ...userForm,
        familySideScope: userForm.familySideScope || null,
      });
      notify('Admin user created', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleToggleUserStatus = async (u: Record<string, unknown>) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await adminOpsApi.updateUser(String(u._id), { status: nextStatus });
      notify(`User status updated to ${nextStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRole) return;
    try {
      await adminOpsApi.upsertRole(String(editRole._id), {
        name: String(editRole.name),
        description: String(editRole.description || ''),
        permissions: rolePerms,
      });
      notify('Role permissions updated', 'success');
      setEditRole(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const userCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'name', header: 'Admin User', render: (r) => <div><div className="font-semibold">{String(r.name)}</div><div className="text-xs text-slate-500">{String(r.email)}</div></div> },
    { key: 'role', header: 'Role', render: (r) => (r.roleId as { name?: string } | null)?.name || '-' },
    { key: 'familySideScope', header: 'Side Scope', render: (r) => (r.familySideScope ? <StatusBadge status={String(r.familySideScope)} /> : <span className="text-xs text-slate-400">Global</span>) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button type="button" onClick={() => handleToggleUserStatus(r)} className="px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50">
          {r.status === 'active' ? 'Suspend' : 'Activate'}
        </button>
      ),
    },
  ];

  const roleCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'name', header: 'Role Name', render: (r) => <div><div className="font-semibold">{String(r.name)}</div><div className="text-xs text-slate-500">{String(r.description || '')}</div></div> },
    { key: 'permissions', header: 'Permissions', render: (r) => <span className="text-xs font-medium">{((r.permissions as string[]) || []).length} permission(s)</span> },
    {
      key: 'actions',
      header: 'Configure',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setEditRole(r);
            setRolePerms((r.permissions as string[]) || []);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50"
        >
          <Shield className="h-3.5 w-3.5" /> Edit Permissions
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User & Access Management"
        subtitle="Manage Super Admin staff accounts, administrative roles, and granular backend-enforced permissions"
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
            <Plus className="h-4 w-4" /> Create Admin User
          </button>
        }
      />

      <div className="flex gap-2 mb-4">
        <button type="button" onClick={() => setTab('users')} className={`px-4 py-2 rounded-lg text-xs font-semibold ${tab === 'users' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Admin Users ({users.length})
        </button>
        <button type="button" onClick={() => setTab('roles')} className={`px-4 py-2 rounded-lg text-xs font-semibold ${tab === 'roles' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Roles & Permissions ({roles.length})
        </button>
      </div>

      <DataTable columns={tab === 'users' ? userCols : roleCols} data={tab === 'users' ? users : roles} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Admin User" maxWidthClass="max-w-lg">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <FormField label="Full Name" required><input required className={inputCls} value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} /></FormField>
          <FormField label="Email" required><input type="email" required className={inputCls} value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} /></FormField>
          <FormField label="Password (min 10 chars)" required><input type="password" required minLength={10} className={inputCls} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} /></FormField>
          <FormField label="Admin Role" required>
            <select required className={inputCls} value={userForm.roleId} onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })}>
              <option value="">Select Role...</option>
              {roles.map((r) => <option key={String(r._id)} value={String(r._id)}>{String(r.name)}</option>)}
            </select>
          </FormField>
          <FormField label="Optional Family-Side Scope (For Isolated Operators)">
            <select className={inputCls} value={userForm.familySideScope} onChange={(e) => setUserForm({ ...userForm, familySideScope: e.target.value })}>
              <option value="">Global (No Side Restriction)</option>
              <option value="bride">Bride Family Scope Only</option>
              <option value="groom">Groom Family Scope Only</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Create User</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editRole)} onClose={() => setEditRole(null)} title={`Edit Role Permissions: ${String(editRole?.name || '')}`} maxWidthClass="max-w-3xl">
        <form onSubmit={handleSaveRole} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-96 overflow-y-auto p-1">
            {permissions.map((perm) => {
              const key = String(perm.key);
              const checked = rolePerms.includes(key);
              return (
                <label key={key} className="flex items-start gap-2 p-2 rounded-lg border border-slate-200 text-xs hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      if (e.target.checked) setRolePerms((p) => [...p, key]);
                      else setRolePerms((p) => p.filter((x) => x !== key));
                    }}
                  />
                  <div>
                    <div className="font-semibold text-slate-900">{key}</div>
                    <div className="text-[11px] text-slate-500">{String(perm.description)}</div>
                  </div>
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditRole(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Save Role Permissions</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
