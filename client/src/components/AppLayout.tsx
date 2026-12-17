import {
  BarChart3,
  Clock,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SweetyLogo } from './SweetyLogo';
import { ThemeToggle } from './ThemeToggle';

interface AppLayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/history', label: 'Reading history', icon: Clock, end: false },
  { to: '/reports', label: 'Reports', icon: BarChart3, end: false },
];

export function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8F6] dark:bg-[#0B1512] text-[#142D27] dark:text-[#EAF4F0] flex flex-col lg:flex-row overflow-x-clip">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#111E1A] border-r border-[#E2EAE6] dark:border-[#20342D] shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
        aria-label="Primary sidebar"
      >
        <div
          className={`flex items-center border-b border-[#EDF2EF] dark:border-[#1B2D27] h-16 px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <NavLink to="/" aria-label="Sweety home" className="min-w-0">
            <SweetyLogo compact={collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#162621] active:scale-[0.97]"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#142D27] dark:hover:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#162621] active:scale-[0.97]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                  collapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-[#D1FAE5]/70 dark:bg-[#059669]/20 text-[#047857] dark:text-[#6EE7B7]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F5F8F6] dark:hover:bg-[#162621] hover:text-[#142D27] dark:hover:text-[#EAF4F0]'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#EDF2EF] dark:border-[#1B2D27] p-3 space-y-3">
          <div className={collapsed ? 'flex justify-center' : ''}>
            <ThemeToggle variant="segmented" collapsed={collapsed} />
          </div>

          <div
            className={`flex items-center gap-2.5 px-2 py-1 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <div
              className="h-8 w-8 rounded-full bg-[#D1FAE5] dark:bg-[#059669]/25 text-[#047857] dark:text-[#6EE7B7] font-semibold text-xs flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                  {user?.email}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Sign out"
            title={collapsed ? 'Sign out' : undefined}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#DC2626]/15 hover:text-[#DC2626] dark:hover:text-[#FCA5A5] disabled:opacity-60 active:scale-[0.98] ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{isLoggingOut ? 'Signing out…' : 'Sign out'}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile compact header */}
      <header className="lg:hidden sticky top-0 z-30 h-12 bg-white/95 dark:bg-[#111E1A]/95 backdrop-blur border-b border-[#E2EAE6] dark:border-[#20342D] px-3 sm:px-4 flex items-center justify-between gap-2">
        <NavLink to="/" aria-label="Sweety home" className="shrink-0">
          <SweetyLogo />
        </NavLink>
        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden xs:inline text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate max-w-[100px]">
            {user?.name}
          </span>
          <ThemeToggle variant="compact" />
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Sign out"
            className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[#E2EAE6] dark:border-[#233831] px-2.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] hover:border-[#FECACA] dark:hover:border-[#DC2626]/40 whitespace-nowrap shrink-0 active:scale-[0.97]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main
          key={location.pathname}
          className="sweety-enter flex-1 w-full min-w-0 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 pb-20 lg:pb-8"
        >
          {children}
        </main>

        <footer className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-6">
          <div className="border-t border-[#E2EAE6] dark:border-[#20342D] pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <p>
              Sweety is designed for recording and reviewing personal blood glucose measurements and
              does not provide medical diagnosis or medical advice.
            </p>
            <span className="whitespace-nowrap shrink-0">Sweety · A little care, every day.</span>
          </div>
        </footer>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#111E1A]/95 backdrop-blur border-t border-[#E2EAE6] dark:border-[#20342D] grid grid-cols-3"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium px-2 ${
                isActive
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="whitespace-nowrap">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
