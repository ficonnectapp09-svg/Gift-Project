import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Organizer Dashboard',
  '/profile': 'My Profile',
  '/referral-code': 'My Referral Code',
  '/referrals': 'Family Referrals',
  '/weddings': 'Wedding Management',
  '/onboarding': 'Onboarding Tracking',
  '/earnings': 'My Earnings',
  '/commissions': 'Commission History',
  '/settlements': 'Settlement Requests',
  '/payments': 'Payment History',
  '/notifications': 'Notifications',
  '/support': 'Support Management',
  '/settings': 'Account Settings',
};

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = ROUTE_TITLES[pathname] || 'Event Organizer Portal';

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#FAF9F6] text-[#17171C]">
      <Header onMenuClick={() => setSidebarOpen(true)} title={title} />
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">
            <div className="w-full min-w-0 max-w-none px-4 sm:px-5 lg:px-6 2xl:px-8 py-4 sm:py-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
