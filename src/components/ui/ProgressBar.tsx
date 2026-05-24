import { cn } from '../../lib/utils';

export function ProgressBar({
  value,
  max = 100,
  tone = 'accent',
  showLabel = true,
  className,
}: {
  value: number;
  max?: number;
  tone?: 'accent' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const colors = {
    accent: 'bg-[#6366f1]',
    success: 'bg-[#10b981]',
    warning: 'bg-[#f59e0b]',
    danger: 'bg-[#f43f5e]',
  } as const;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex-1 h-1.5 rounded-full bg-[var(--color-surface-3)] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', colors[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-[11px] tabular-nums text-[var(--color-fg-muted)] min-w-[36px] text-right">
          {Math.round(pct)}%
        </span>
      )}
    </div>
  );
}
