import { Link, useLocation } from 'react-router-dom';
import { Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { initials } from '../../lib/utils';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';

const TITLE_MAP: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/users': 'Users',
  '/admin/companies': 'Companies',
  '/admin/vacancies': 'Vacancies',
  '/admin/candidates': 'Candidates',
  '/admin/practices': 'Practices',
  '/admin/questions': 'Questions',
  '/admin/test-sessions': 'Test Sessions',
  '/admin/groups': 'Groups',
  '/admin/profile': 'Profile',
};

const titleFor = (pathname: string) => {
  if (TITLE_MAP[pathname]) return TITLE_MAP[pathname];
  const match = Object.keys(TITLE_MAP).find((p) => pathname.startsWith(p));
  if (match) return TITLE_MAP[match];
  return 'Admin';
};

export function Header() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const pageTitle = titleFor(location.pathname);

  return (
    <header className="sticky top-0 z-40 h-16 bg-[var(--color-bg)] backdrop-blur-md border-b border-[var(--color-border)] flex items-center justify-between px-6">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-[var(--color-fg-subtle)]">Admin</span>
        <span className="text-[var(--color-fg-subtle)]">/</span>
        <span className="text-[var(--color-fg)] font-medium">{pageTitle}</span>
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <button
          className="h-9 w-9 rounded-lg grid place-items-center text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface-2)] relative"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        {user && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm text-[var(--color-fg)] leading-tight">
                {user.name} {user.surname}
              </div>
              <div className="text-[11px] text-[var(--color-fg-subtle)] leading-tight">{user.role}</div>
            </div>
            <Link
              to="/admin/profile"
              aria-label="My profile"
              title="My profile"
              className="h-9 w-9 rounded-full bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366f1] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] transition-shadow hover:shadow-[0_8px_24px_-8px_rgba(99,102,241,0.6)]"
            >
              {initials(`${user.name} ${user.surname}` || user.username)}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
