import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Building2,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  Users,
  UserSquare,
  Users2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
  { to: '/admin/vacancies', label: 'Vacancies', icon: Briefcase },
  { to: '/admin/candidates', label: 'Candidates', icon: UserSquare },
  { to: '/admin/practices', label: 'Practices', icon: ClipboardList },
  { to: '/admin/questions', label: 'Questions', icon: ListChecks },
  { to: '/admin/test-sessions', label: 'Test Sessions', icon: GraduationCap },
  { to: '/admin/groups', label: 'Groups', icon: Users2 },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'sticky top-0 h-screen shrink-0 border-r border-[var(--color-border)] bg-[var(--color-bg)] backdrop-blur-md transition-[width] duration-200 flex flex-col',
        collapsed ? 'w-[68px]' : 'w-[240px]',
      )}
    >
      <div className="h-16 flex items-center justify-between px-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2.5 px-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center shadow-[0_8px_24px_-8px_rgba(99,102,241,0.6)]">
            <span className="font-display font-bold text-white text-sm">TF</span>
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="font-display font-semibold text-[var(--color-fg)] text-sm">TalentFlow</div>
              <div className="text-[10px] text-[var(--color-fg-subtle)] uppercase tracking-wider">Admin</div>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="h-7 w-7 rounded-md grid place-items-center text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface-2)]"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 p-2 flex flex-col gap-0.5 overflow-y-auto">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-fg)]'
                    : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface-2)]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#6366f1] rounded-r-full" />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
