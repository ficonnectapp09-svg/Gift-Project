import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, KeyRound, LogOut, Menu, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminOpsApi, authApi } from '../../api/modules';
import { extractErrorMessage } from '../../api/client';
import { Modal } from '../common/Modal';
import { FormField, inputCls } from '../common/FormField';

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout, hasPermission } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [notifications, setNotifications] = useState<Record<string, unknown>[]>([]);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingPw, setSavingPw] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (hasPermission('notifications:read')) {
      adminOpsApi
        .notifications({ limit: 5, isRead: 'false' })
        .then((res) => setNotifications(res.items || []))
        .catch(() => {});
    }
  }, [hasPermission]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await authApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
      notify('Password updated successfully. Please log in again if prompted.', 'success');
      setPwOpen(false);
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <header className="h-[72px] shrink-0 bg-white border-b border-[#E8E7E4] px-4 lg:px-6 flex items-center justify-between gap-2 z-30 no-print">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-[#17171C] hover:bg-[#FAF9F6] shrink-0"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <img src="/logo.png" alt="Gift Project" className="h-9 w-9 object-contain shrink-0" />
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#17171C] truncate">Gift Project</span>
          </div>
          {user?.familySideScope ? (
            <span className="hidden sm:inline-flex shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF1DC] text-[#780B2C] border border-[#E8E7E4] capitalize">
              Side: {user.familySideScope}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {hasPermission('notifications:read') ? (
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {notifications.length > 0 ? (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-600" />
                ) : null}
              </button>
              {notifOpen ? (
                <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[76px] sm:top-auto sm:mt-2 sm:w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-800">Unread Notifications</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-xs text-brand-600 font-medium hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No unread notifications</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={String(n._id)} className="p-2 rounded-lg bg-slate-50 text-xs">
                          <div className="font-semibold text-slate-900">{String(n.title)}</div>
                          <div className="text-slate-600 line-clamp-2 mt-0.5">{String(n.message)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full border border-[#E8E7E4] hover:bg-[#FAF9F6]"
            >
              <div className="h-7 w-7 rounded-full bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'S'}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-[#17171C] leading-none">{user?.role?.name || user?.name || 'Super Admin'}</div>
              </div>
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            </button>

            {profileOpen ? (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-50">
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <User className="h-3.5 w-3.5" />
                    <span className="font-semibold">{user?.role?.name}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setPwOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Change Password
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change Password" maxWidthClass="max-w-md">
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <FormField label="Current Password" required>
            <input
              type="password"
              required
              className={inputCls}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </FormField>
          <FormField label="New Password (min 10 chars)" required>
            <input
              type="password"
              required
              minLength={10}
              className={inputCls}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPw}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
            >
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
