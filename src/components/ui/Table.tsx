import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  width?: string;
}

interface TableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: ReactNode;
  loading?: boolean;
  loadingRows?: number;
  className?: string;
}

export function Table<T>({
  data,
  columns,
  rowKey,
  onRowClick,
  emptyState,
  loading,
  loadingRows = 6,
  className,
}: TableProps<T>) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-xl glass', className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] border-b border-[var(--color-border)]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn('px-4 py-3 font-medium', col.headerClassName)}
                style={col.width ? { width: col.width } : undefined}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: loadingRows }).map((_, i) => (
                <tr key={i} className="border-b border-[var(--color-border)]">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-4">
                      <div className="skeleton h-3 w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            : data.length === 0
              ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-12 text-center text-[var(--color-fg-subtle)]"
                  >
                    {emptyState ?? 'No data'}
                  </td>
                </tr>
              )
              : data.map((row, i) => (
                  <tr
                    key={rowKey(row)}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      'border-b border-[var(--color-border)] last:border-0 transition-colors',
                      i % 2 === 0 ? 'bg-transparent' : 'bg-[var(--color-surface-2)]',
                      onRowClick &&
                        'cursor-pointer hover:bg-[rgba(99,102,241,0.06)]',
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn('px-4 py-3.5 align-middle text-[var(--color-fg)]', col.className)}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
        </tbody>
      </table>
    </div>
  );
}
