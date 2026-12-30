import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartHandshake,
  Briefcase,
  Users,
  UserCheck,
  CreditCard,
  IndianRupee,
  Gift,
  Plane,
  Mail,
  WalletCards,
  Landmark,
  BarChart3,
  Bell,
  LifeBuoy,
  ShieldCheck,
  Settings,
  FileSearch,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavGroup {
  title: string;
  items: { label: string; to: string; perm: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: '/', perm: 'dashboard:read', icon: LayoutDashboard }],
  },
  {
    title: 'Event Operations',
    items: [
      { label: 'Event Types', to: '/event-types', perm: 'event_types:read', icon: Settings },
      { label: 'Events & Weddings', to: '/weddings', perm: 'weddings:read', icon: HeartHandshake },
      { label: 'Organizers', to: '/organizers', perm: 'organizers:read', icon: Briefcase },
      { label: 'Bride Families', to: '/bride-families', perm: 'bride_families:read', icon: Users },
      { label: 'Groom Families', to: '/groom-families', perm: 'groom_families:read', icon: Users },
      { label: 'Guests / Legacy', to: '/guests', perm: 'guests:read', icon: UserCheck },
    ],
  },
  {
    title: 'Moi, Gifts & Events',
    items: [
      { label: 'Moi Cards', to: '/moi-cards', perm: 'moi_cards:read', icon: CreditCard },
      { label: 'Moi Transactions', to: '/moi-transactions', perm: 'moi_transactions:read', icon: IndianRupee },
      { label: 'Gift Registry', to: '/gifts', perm: 'gifts:read', icon: Gift },
      { label: 'Gold Rates & Gifts', to: '/gold-rates', perm: 'gold_gifts:read', icon: Gift },
      { label: 'Travel Sponsorship', to: '/travel', perm: 'travel:read', icon: Plane },
      { label: 'Invitations', to: '/invitations', perm: 'invitations:read', icon: Mail },
      { label: 'Collection Executives', to: '/collection-executives', perm: 'collection_executives:read', icon: WalletCards },
    ],
  },
  {
    title: 'Finance & Analytics',
    items: [
      { label: 'Finance & Settlements', to: '/finance', perm: 'finance:read', icon: Landmark },
      { label: 'Reports & Analytics', to: '/reports', perm: 'reports:read', icon: BarChart3 },
    ],
  },
  {
    title: 'System & Governance',
    items: [
      { label: 'Notifications', to: '/notifications', perm: 'notifications:read', icon: Bell },
      { label: 'Support Management', to: '/support', perm: 'support:read', icon: LifeBuoy },
      { label: 'Users & Access', to: '/users', perm: 'users:read', icon: ShieldCheck },
      { label: 'Platform Settings', to: '/settings', perm: 'settings:read', icon: Settings },
      { label: 'Audit Logs', to: '/audit-logs', perm: 'audit_logs:read', icon: FileSearch },
    ],
  },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { hasPermission } = useAuth();

  React.useEffect(() => {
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
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 h-full shrink-0 overflow-hidden bg-white border-r border-[#E8E7E4] text-[#17171C] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#E8E7E4] shrink-0 lg:hidden">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Gift Project" className="h-9 w-9 object-contain" />
            <div>
              <div className="text-sm font-bold tracking-tight text-[#17171C]">Gift Project</div>
              <div className="text-[11px] text-[#64748B]">Super Admin</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 rounded text-[#64748B] hover:text-[#17171C]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => hasPermission(i.perm));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-[#F6E4E8] text-[#780B2C] font-semibold'
                              : 'text-[#17171C]/80 hover:bg-[#FAF9F6] hover:text-[#17171C]'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
