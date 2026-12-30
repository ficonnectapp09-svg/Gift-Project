import { Menu, Bell, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function Header({ onMenuClick, title }: { onMenuClick: () => void; title: string }) {
  const { organizer, user } = useAuth();

  return (
    <header className="h-[72px] shrink-0 bg-white border-b border-[#E8E7E4] px-4 sm:px-6 flex items-center justify-between gap-2 z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-[#17171C] hover:bg-[#FAF9F6] shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <img src="/logo.png" alt="Gift Project" className="w-9 h-9 object-contain shrink-0" />
          <span className="text-base sm:text-lg font-bold tracking-tight text-[#17171C] truncate">Gift Project</span>
        </Link>
        {title ? (
          <span className="hidden md:inline-block text-xs font-medium text-[#64748B] pl-3 border-l border-[#E8E7E4] truncate">
            {title}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {organizer?.kycVerified && (
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#E2F3EB] text-[#075A46] border border-[#E8E7E4]">
            <ShieldCheck className="w-3.5 h-3.5" />
            KYC Verified
          </span>
        )}
        <Link
          to="/notifications"
          className="p-2 rounded-xl text-[#17171C] hover:bg-[#FAF9F6] transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
        </Link>
        <Link to="/profile" className="flex items-center gap-2.5 pl-3 border-l border-[#E8E7E4]">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border border-[#E8E7E4]" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center text-xs font-bold">
              {(organizer?.fullName || user?.name || 'EO').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-[#17171C] leading-tight">{organizer?.fullName || user?.name || 'Event Organizer'}</p>
            <p className="text-[11px] text-[#64748B]">{organizer?.organizerCode || 'Event Organizer'}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
