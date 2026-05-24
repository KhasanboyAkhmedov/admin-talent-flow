import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#6366f1] font-semibold mb-2">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl text-[var(--color-fg)] tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1.5 text-sm text-[var(--color-fg-muted)] max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
