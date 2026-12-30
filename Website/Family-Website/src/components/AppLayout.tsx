import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Calendar,
  Clock,
  Gift,
  HeartHandshake,
  HelpCircle,
  Home,
  LogOut,
  Mail,
  Menu,
  Moon,
  QrCode,
  Settings,
  Sun,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getRoleDisplayLabel, isCollectorRole } from '../constants/roles';
import { FamilyLogo } from './FamilyLogo';

const GIFT_SECTION_PATHS = [
  '/family/gift',
  '/family/moi-cards',
  '/family/collections',
  '/family/gifts',
  '/family/gold-gifts',
  '/family/honeymoon',
];

const FAMILY_NAV = [
  { to: '/family/dashboard', label: 'Dashboard', icon: Home },
  { to: '/family/guests', label: 'Guests', icon: Users },
  { to: '/family/gift', label: 'Gift', icon: Gift },
  { to: '/family/collectors', label: 'Collectors', icon: UserCheck },
  { to: '/family/events', label: 'Events', icon: Calendar },
  { to: '/family/invitations', label: 'Invitations & RSVP', icon: Mail },
  { to: '/family/reports', label: 'Reports', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
];

const COLLECTOR_NAV = [
  { to: '/collector/dashboard', label: 'Dashboard', icon: Home },
  { to: '/collector/scan', label: 'QR Scanner & Add Moi', icon: QrCode },
  { to: '/collector/history', label: 'Collection History', icon: Clock },
  { to: '/collector/reports', label: 'Daily Reports', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const { isDark, toggleDark } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = isCollectorRole(role) ? COLLECTOR_NAV : FAMILY_NAV;
  const isGiftPath = GIFT_SECTION_PATHS.some((p) => location.pathname.startsWith(p));
  const currentItem =
    navItems.find((n) => (n.to === '/family/gift' ? isGiftPath : location.pathname.startsWith(n.to))) ||
    undefined;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  React.useEffect(() => {
    if (!sidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [sidebarOpen]);

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#FAF9F6] dark:bg-slate-950 text-[#17171C] dark:text-ivory-100">
      {/* Top Bar (72px pure white matching reference) */}
      <header className="shrink-0 z-30 bg-white dark:bg-slate-900 border-b border-[#E8E7E4] dark:border-slate-800 px-4 lg:px-6 h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E8E7E4] dark:border-slate-700 hover:bg-[#FAF9F6] dark:hover:bg-slate-800 shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <FamilyLogo />
          <span className="hidden md:inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF1DC] text-[#780B2C] text-xs font-semibold border border-[#E8E7E4]">
            <HeartHandshake className="w-3.5 h-3.5" />
            {getRoleDisplayLabel(role)}
          </span>
          {currentItem ? (
            <span className="hidden xl:inline-block text-xs text-[#64748B] dark:text-slate-400 pl-2 border-l border-[#E8E7E4] dark:border-slate-700 truncate">
              {currentItem.label}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            onClick={toggleDark}
            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E8E7E4] dark:border-slate-700 hover:bg-[#FAF9F6] dark:hover:bg-slate-800 transition"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-gold-400" /> : <Moon className="w-4 h-4 text-[#64748B]" />}
          </button>

          <Link
            to="/notifications"
            className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E8E7E4] dark:border-slate-700 hover:bg-[#FAF9F6] dark:hover:bg-slate-800 transition"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 text-[#17171C] dark:text-white" />
          </Link>

          <Link
            to="/profile"
            className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-[#E8E7E4] dark:border-slate-700 hover:bg-[#FAF9F6] dark:hover:bg-slate-800 transition"
          >
            <div className="w-7 h-7 rounded-full bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center text-xs font-bold">
              {(user?.name || user?.fullName || 'F').slice(0, 2).toUpperCase()}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold truncate max-w-[130px]">
                {getRoleDisplayLabel(role)}
              </div>
              <div className="text-[10px] text-[#64748B] truncate max-w-[130px]">
                {user?.name || user?.fullName || 'Account'}
              </div>
            </div>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* White Neutral Sidebar (Never colored by Bride/Groom side) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 h-full w-60 shrink-0 overflow-hidden bg-white dark:bg-slate-900 border-r border-[#E8E7E4] dark:border-slate-800 flex flex-col transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-4 shrink-0 flex items-center justify-between border-b border-[#E8E7E4] dark:border-slate-800 lg:hidden">
            <FamilyLogo />
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-lg hover:bg-[#FAF9F6] dark:hover:bg-slate-800"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar p-3 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => {
                    const active = item.to === '/family/gift' ? isActive || isGiftPath : isActive;
                    return `min-h-[48px] flex items-center gap-3 px-3 py-3 rounded-[12px] text-sm font-medium transition ${
                      active
                        ? 'bg-[#F6E4E8] dark:bg-rose-950/60 text-[#780B2C] dark:text-rose-200 font-semibold'
                        : 'text-[#17171C]/80 dark:text-slate-300 hover:bg-[#FAF9F6] dark:hover:bg-slate-800'
                    }`;
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-3 shrink-0 border-t border-[#E8E7E4] dark:border-slate-800">
            <button
              onClick={handleLogout}
              className="w-full min-h-[48px] flex items-center gap-3 px-3 py-3 rounded-[12px] text-sm font-medium text-[#780B2C] hover:bg-[#F6E4E8]/60 transition"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <main className={`flex-1 min-w-0 min-h-0 ${sidebarOpen ? 'overflow-hidden lg:overflow-y-auto' : 'overflow-y-auto'} overflow-x-hidden overscroll-contain no-scrollbar`}>
          <div className="w-full min-w-0 max-w-none px-4 sm:px-5 lg:px-6 2xl:px-8 py-4 lg:py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
