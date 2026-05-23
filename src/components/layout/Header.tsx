import { useLocation } from 'react-router-dom';
import { Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { initials } from '../../lib/utils';
import { Button } from '../ui/Button';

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
    <header className="sticky top-0 z-40 h-16 bg-[#0a0b0f]/80 backdrop-blur-md border-b border-[rgba(255,255,255,0.06)] flex items-center justify-between px-6">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-[#6b7280]">Admin</span>
        <span className="text-[#374151]">/</span>
        <span className="text-white font-medium">{pageTitle}</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="h-9 w-9 rounded-lg grid place-items-center text-[#9ca3af] hover:text-white hover:bg-[rgba(255,255,255,0.04)] relative"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        {user && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm text-white leading-tight">
                {user.name} {user.surname}
              </div>
              <div className="text-[11px] text-[#6b7280] leading-tight">{user.role}</div>
            </div>
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white text-xs font-semibold">
              {initials(`${user.name} ${user.surname}` || user.username)}
            </div>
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
