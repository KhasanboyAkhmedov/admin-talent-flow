import type { ComponentType, ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Card } from './Card';
import { Skeleton } from './Skeleton';

interface StatsCardProps {
  icon?: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  trend?: { value: number; direction?: 'up' | 'down' };
  loading?: boolean;
  accent?: 'accent' | 'success' | 'warning' | 'danger' | 'info';
}

const accentBgs = {
  accent: 'from-[rgba(99,102,241,0.18)] to-transparent text-[var(--color-accent-fg)]',
  success: 'from-[rgba(16,185,129,0.18)] to-transparent text-[var(--color-success-fg)]',
  warning: 'from-[rgba(245,158,11,0.18)] to-transparent text-[var(--color-warning-fg)]',
  danger: 'from-[rgba(244,63,94,0.18)] to-transparent text-[var(--color-danger-fg)]',
  info: 'from-[rgba(56,189,248,0.18)] to-transparent text-[var(--color-info-fg)]',
};

export function StatsCard({
  icon: Icon,
  label,
  value,
  hint,
  trend,
  loading,
  accent = 'accent',
}: StatsCardProps) {
  return (
    <Card hover className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] font-medium">
            {label}
          </p>
          {loading ? (
            <Skeleton className="h-8 mt-2" width={80} />
          ) : (
            <p className="mt-2 font-display text-3xl text-[var(--color-fg)] tracking-tight">
              {value}
            </p>
          )}
          {hint && !loading && (
            <p className="mt-1 text-xs text-[var(--color-fg-muted)]">{hint}</p>
          )}
          {trend && !loading && (
            <p
              className={cn(
                'mt-1 text-xs',
                trend.direction === 'down' ? 'text-[var(--color-danger-fg)]' : 'text-[var(--color-success-fg)]',
              )}
            >
              {trend.direction === 'down' ? '▼' : '▲'} {Math.abs(trend.value)}%
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'h-10 w-10 rounded-xl grid place-items-center bg-gradient-to-br',
              accentBgs[accent],
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
