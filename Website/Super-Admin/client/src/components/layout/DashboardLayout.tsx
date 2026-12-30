import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen h-[100dvh] flex flex-col overflow-hidden bg-[#FAF9F6] text-[#17171C]">
      <Header onMenuClick={() => setSidebarOpen(true)} />
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">
            <div className="w-full min-w-0 max-w-none px-4 sm:px-5 lg:px-6 2xl:px-8 py-4 lg:py-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
