import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  QrCode,
  Users,
  HeartHandshake,
  GitMerge,
  Wallet,
  History,
  Landmark,
  Receipt,
  Bell,
  LifeBuoy,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
  { to: '/referral-code', label: 'My Referral Code', icon: QrCode },
  { to: '/referrals', label: 'Family Referrals', icon: Users },
  { to: '/weddings', label: 'Wedding Management', icon: HeartHandshake },
  { to: '/onboarding', label: 'Onboarding Tracking', icon: GitMerge },
  { to: '/earnings', label: 'My Earnings', icon: Wallet },
  { to: '/commissions', label: 'Commission History', icon: History },
  { to: '/settlements', label: 'Settlement Requests', icon: Landmark },
  { to: '/payments', label: 'Payment History', icon: Receipt },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/support', label: 'Support', icon: LifeBuoy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { organizer, logout } = useAuth();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 h-full shrink-0 overflow-hidden bg-white border-r border-[#E8E7E4] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[72px] shrink-0 px-5 flex items-center justify-between border-b border-[#E8E7E4] lg:hidden">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Gift Project" className="w-9 h-9 object-contain" />
            <div>
              <p className="text-sm font-bold text-[#17171C] leading-tight">Gift Project</p>
              <p className="text-[11px] font-medium text-[#780B2C]">Event Organizer</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-lg text-[#64748B] hover:bg-[#FAF9F6]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {organizer && (
          <div className="mx-3 mt-2.5 shrink-0 p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4]">
            <p className="text-xs font-semibold text-[#17171C] truncate">{organizer.fullName}</p>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Code: <span className="font-mono font-semibold text-[#780B2C]">{organizer.referralCode}</span>
            </p>
          </div>
        )}

        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-3 py-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-1.5 xl:py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F6E4E8] text-[#780B2C] font-semibold'
                      : 'text-[#17171C]/80 hover:bg-[#FAF9F6] hover:text-[#17171C]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-2.5 shrink-0 border-t border-slate-200">
          <button
            onClick={() => void logout(false)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
