import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface OffsetPaginationProps {
  offset: number;
  limit: number;
  total: number;
  onChange: (offset: number) => void;
}

export function OffsetPagination({ offset, limit, total, onChange }: OffsetPaginationProps) {
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);
  const canPrev = offset > 0;
  const canNext = offset + limit < total;

  return (
    <div className="flex items-center justify-between mt-4 text-xs text-[var(--color-fg-muted)]">
      <div>
        Showing <span className="text-[var(--color-fg)] font-medium">{start}</span>–
        <span className="text-[var(--color-fg)] font-medium">{end}</span> of{' '}
        <span className="text-[var(--color-fg)] font-medium">{total}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!canPrev}
          onClick={() => onChange(Math.max(0, offset - limit))}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!canNext}
          onClick={() => onChange(offset + limit)}
          rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
