import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Globe, LogOut, Menu, Moon, Sun, User, UserPlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';

export function Layout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, logout } = useAuth();
  const { isDark, toggleDark, language, setLanguage, t } = useTheme();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    userApi
      .getNotifications()
      .then((items: Array<{ isRead?: boolean }>) => {
        setUnreadCount((items || []).filter((n) => !n.isRead).length);
      })
      .catch(() => {});
  }, [isAuthenticated, location.pathname]);

  const navItems = isAuthenticated
    ? [
        { to: '/', label: t('home') },
        { to: '/events', label: t('events') || 'Events' },
        { to: '/gifts', label: 'Gifts' },
        { to: '/history', label: t('history') || 'History' },
        { to: '/profile', label: t('profile') },
      ]
    : [
        { to: '/', label: t('home') },
        { to: '/scan', label: t('scanQr') },
        { to: '/help', label: t('help') },
      ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF4EC] dark:bg-slate-950 text-[#17171C] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-[#E8DFD3] dark:border-slate-800 bg-[#FFFDF9] dark:bg-slate-900">
        <div className="w-full max-w-none min-w-0 px-3 sm:px-6 lg:px-10 2xl:px-14 h-[64px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-4 lg:gap-6 flex-1 lg:flex-none min-w-0">
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <img src="/logo.png" alt="Gift Project" className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0" />
              <span className="font-serif-display text-base sm:text-xl font-bold tracking-tight text-[#2A0510] dark:text-white truncate">{t('brand')}</span>
            </Link>
            <span className="hidden lg:block h-6 w-px bg-[#E8DFD3] dark:bg-slate-700" />
            <nav className="hidden lg:flex items-center gap-6 h-[72px]">
              {navItems.map((item) => {
                const active =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`h-full inline-flex items-center px-1 text-sm font-semibold border-b-2 transition ${
                      active
                        ? 'text-[#6E0A26] border-[#6E0A26] dark:text-rose-400 dark:border-rose-400'
                        : 'text-[#3D2E33] border-transparent hover:text-[#6E0A26] dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAuthenticated && (
              <Link
                to="/notifications"
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                title={t('notifications')}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-700 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="hidden min-[400px]:flex px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold items-center gap-1 sm:gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              {language === 'en' ? 'தமிழ்' : 'EN'}
            </button>

            <button
              type="button"
              onClick={toggleDark}
              className="hidden min-[400px]:flex p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6E0A26] hover:bg-[#58081E] text-white text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                {user?.name?.split(' ')[0] || t('logout')}
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6E0A26] hover:bg-[#58081E] text-white text-xs font-semibold shadow-sm"
                >
                  <User className="w-3.5 h-3.5" />
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D9CFC3] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#FAF4EC] dark:hover:bg-slate-700 text-[#2A0510] dark:text-slate-100 text-xs font-semibold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {t('register')}
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
              aria-label="Toggle menu"
            >
              {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-3 space-y-1 bg-white dark:bg-slate-900 max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain">
            <div className="flex min-[400px]:hidden items-center gap-2 pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                {language === 'en' ? 'தமிழ்' : 'English'}
              </button>
              <button
                type="button"
                onClick={toggleDark}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {isDark ? 'Light' : 'Dark'}
              </button>
            </div>
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800"
              >
                {t('logout')}
              </button>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-semibold bg-rose-700 text-white"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#4A0619] text-white">
        <div className="w-full max-w-none min-w-0 px-4 sm:px-6 lg:px-10 2xl:px-14 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 lg:gap-6">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.png" alt="Gift Project" className="w-8 h-8 object-contain" />
              <span className="font-serif-display text-lg font-bold tracking-tight text-white">{t('brand')}</span>
            </Link>
            <span className="hidden sm:block h-5 w-px bg-white/20" />
            <nav className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium">
              {navItems.map((item) => {
                const active =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={`footer-${item.to}`}
                    to={item.to}
                    className={`transition ${active ? 'text-[#E3B456] font-semibold' : 'text-white/85 hover:text-white'}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="px-2.5 py-1.5 rounded-lg border border-white/25 text-xs font-semibold flex items-center gap-1.5 hover:bg-white/10"
            >
              <Globe className="w-3.5 h-3.5" />
              {language === 'en' ? 'தமிழ்' : 'EN'}
            </button>
            <button
              type="button"
              onClick={toggleDark}
              className="p-2 rounded-lg border border-white/25 hover:bg-white/10"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            {!isAuthenticated && (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/30 hover:bg-white/10 text-xs font-semibold"
                >
                  <User className="w-3.5 h-3.5" />
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/30 hover:bg-white/10 text-xs font-semibold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {t('register')}
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="border-t border-white/15 py-4 text-center text-xs text-white/75 px-4">
          <p>Gift Project — Digital Invitations, Event QR Scanning, Money Moi &amp; Lifetime Gift History</p>
        </div>
      </footer>
    </div>
  );
}
