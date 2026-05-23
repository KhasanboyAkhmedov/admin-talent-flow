import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

type Tone =
  | 'neutral'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'accent'
  | 'muted';

const toneClasses: Record<Tone, string> = {
  neutral:
    'bg-[rgba(255,255,255,0.06)] text-[#e5e7eb] border-[rgba(255,255,255,0.08)]',
  success:
    'bg-[var(--color-success-soft)] text-[#34d399] border-[rgba(16,185,129,0.25)]',
  danger:
    'bg-[var(--color-danger-soft)] text-[#fb7185] border-[rgba(244,63,94,0.25)]',
  warning:
    'bg-[var(--color-warning-soft)] text-[#fbbf24] border-[rgba(245,158,11,0.25)]',
  info: 'bg-[var(--color-info-soft)] text-[#38bdf8] border-[rgba(56,189,248,0.25)]',
  accent:
    'bg-[var(--color-accent-soft)] text-[#a5b4fc] border-[rgba(99,102,241,0.25)]',
  muted:
    'bg-transparent text-[#9ca3af] border-[rgba(255,255,255,0.08)]',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_MAP: Record<string, Tone> = {
  Open: 'success',
  Active: 'success',
  Hired: 'success',
  Approved: 'success',
  Upcoming: 'info',
  Pending: 'info',
  Applied: 'info',
  InReview: 'info',
  'In Review': 'info',
  Reviewing: 'info',
  Interviewing: 'warning',
  Expired: 'warning',
  Closed: 'danger',
  Rejected: 'danger',
  Failed: 'danger',
  ADMIN: 'accent',
  SUPERADMIN: 'accent',
  USER: 'neutral',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_MAP[status] ?? 'neutral';
  return (
    <Badge tone={tone} className={className}>
      {status}
    </Badge>
  );
}
