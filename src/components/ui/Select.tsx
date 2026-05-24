import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className, id, children, ...props }, ref) => {
    const selectId = id || `select-${Math.random().toString(36).slice(2, 9)}`;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={selectId} className="text-xs font-medium text-[var(--color-fg-muted)]">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'w-full h-10 appearance-none bg-[var(--color-surface-1)] border rounded-lg pl-3 pr-9 text-sm text-[var(--color-fg)] transition-colors',
              'focus:outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/30',
              error
                ? 'border-[#f43f5e]'
                : 'border-[var(--color-border-strong)] hover:border-[var(--color-border-strong)]',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-fg-subtle)] pointer-events-none" />
        </div>
        {error && <p className="text-xs text-[#f43f5e]">{error}</p>}
      </div>
    );
  },
);
Select.displayName = 'Select';
