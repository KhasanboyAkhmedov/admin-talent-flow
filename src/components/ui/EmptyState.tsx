import type { ComponentType, ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../lib/utils';

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-4',
        className,
      )}
    >
      <div className="h-14 w-14 rounded-2xl bg-[var(--color-surface-2)] border border-[var(--color-border)] grid place-items-center mb-4">
        <Icon className="h-6 w-6 text-[var(--color-fg-subtle)]" />
      </div>
      <p className="font-display text-base text-[var(--color-fg)]">{title}</p>
      {description && (
        <p className="text-sm text-[var(--color-fg-muted)] mt-1 max-w-md">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
