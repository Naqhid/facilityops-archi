import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SortState } from '../types/common';
import { cn } from '../utils/cn';
import { EmptyState, ErrorState, LoadingBlock, Spinner } from './States';

export interface Column<T> {
  key: string;
  header: string;
  /** Backend sort property. Leave out when the backend cannot sort by this column. */
  sortField?: string;
  render: (row: T) => ReactNode;
  /** Applied to both header and cells, for example "hidden lg:table-cell" or "text-right". */
  className?: string;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  sort: SortState;
  onSort: (field: string) => void;
  /** Row action buttons, rendered in the last column. Leave out for read-only tables such as reports. */
  actions?: (row: T) => ReactNode;
  emptyTitle: string;
  emptyMessage: string;
  emptyAction?: ReactNode;
}

/** Responsive table with sortable headers and loading, error and empty states. */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  onRetry,
  sort,
  onSort,
  actions,
  emptyTitle,
  emptyMessage,
  emptyAction,
}: Props<T>) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading && rows.length === 0) return <LoadingBlock />;
  if (rows.length === 0) return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />;

  return (
    <div className="relative">
      {loading && (
        <div className="absolute right-3 top-2 z-10 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs text-slate-500 shadow-sm">
          <Spinner className="h-3.5 w-3.5 text-indigo-600" />
          Updating...
        </div>
      )}
      <div className="overflow-x-auto">
        <table className={cn('min-w-full divide-y divide-slate-200 text-sm', loading && 'opacity-60')}>
          <thead className="bg-slate-50">
            <tr>
              {columns.map((column) => {
                const active = column.sortField !== undefined && sort.field === column.sortField;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500',
                      column.className,
                    )}
                  >
                    {column.sortField ? (
                      <button
                        type="button"
                        onClick={() => onSort(column.sortField as string)}
                        className={cn(
                          'inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-900',
                          active && 'text-indigo-700',
                        )}
                      >
                        {column.header}
                        {active ? (
                          sort.direction === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {actions && (
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-slate-50">
                {columns.map((column) => (
                  <td key={column.key} className={cn('px-4 py-3 text-slate-700', column.className)}>
                    {column.render(row)}
                  </td>
                ))}
                {actions && <td className="whitespace-nowrap px-4 py-3">{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
