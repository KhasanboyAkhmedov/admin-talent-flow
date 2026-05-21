import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface Tab {
  key: string;
  label: ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ tabs, active, onChange, className }: TabsProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1 border-b border-[rgba(255,255,255,0.06)]',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={cn(
              'relative px-4 py-3 text-sm font-medium transition-colors',
              isActive
                ? 'text-white'
                : 'text-[#9ca3af] hover:text-white',
            )}
          >
            <span className="inline-flex items-center gap-2">
              {tab.label}
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-semibold',
                    isActive
                      ? 'bg-[var(--color-accent-soft)] text-[#a5b4fc]'
                      : 'bg-[rgba(255,255,255,0.06)] text-[#9ca3af]',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
            {isActive && (
              <span className="absolute left-3 right-3 bottom-0 h-[2px] bg-[#6366f1] rounded-full" />
            )}
          </button>
        );
      })}
    </div>
  );
}
