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
          <label htmlFor={selectId} className="text-xs font-medium text-[#9ca3af]">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'w-full h-10 appearance-none bg-[#111318] border rounded-lg pl-3 pr-9 text-sm text-white transition-colors',
              'focus:outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/30',
              error
                ? 'border-[#f43f5e]'
                : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.16)]',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b7280] pointer-events-none" />
        </div>
        {error && <p className="text-xs text-[#f43f5e]">{error}</p>}
      </div>
    );
  },
);
Select.displayName = 'Select';
