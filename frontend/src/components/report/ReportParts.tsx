import { FileDown, FileSpreadsheet, FileText, RotateCcw, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { reportApi } from '../../api/reports';
import { useToast } from '../../hooks/useToast';
import type { ReportState } from '../../hooks/useReport';
import type { SortState } from '../../types/common';
import type { ExportFormat, ReportSlug } from '../../types/report';
import { getErrorMessage } from '../../utils/errors';
import DataTable, { type Column } from '../DataTable';
import PageHeader from '../PageHeader';
import Pagination from '../Pagination';
import { Spinner } from '../States';

// ----- filters ---------------------------------------------------------------------------------------

/** A filter control with a visible label above it. */
export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="w-full sm:w-auto">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      {children}
    </div>
  );
}

/** One date input. `min` and `max` stop the date picker from choosing an impossible range. */
export function DateFilter({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
}) {
  return (
    <FilterField label={label}>
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        className="input w-full sm:w-auto"
        aria-label={label}
      />
    </FilterField>
  );
}

// ----- export ----------------------------------------------------------------------------------------

const FORMATS: { format: ExportFormat; label: string; icon: LucideIcon }[] = [
  { format: 'csv', label: 'CSV', icon: FileText },
  { format: 'xlsx', label: 'Excel', icon: FileSpreadsheet },
  { format: 'pdf', label: 'PDF', icon: FileDown },
];

/** Downloads the report with the filters currently applied (up to 5000 rows, see the backend). */
export function ExportButtons({
  slug,
  filters,
  disabled,
}: {
  slug: ReportSlug;
  filters: Record<string, string>;
  disabled?: boolean;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<ExportFormat | null>(null);

  async function download(format: ExportFormat, label: string) {
    setBusy(format);
    try {
      await reportApi.download(slug, format, filters);
      toast.success(`${label} file downloaded`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Export report">
      {FORMATS.map(({ format, label, icon: Icon }) => (
        <button
          key={format}
          type="button"
          className="btn btn-secondary"
          onClick={() => void download(format, label)}
          disabled={disabled || busy !== null}
        >
          {busy === format ? <Spinner /> : <Icon className="h-4 w-4" />}
          {label}
        </button>
      ))}
    </div>
  );
}

// ----- layout ----------------------------------------------------------------------------------------

export interface SummaryItem {
  label: string;
  value: string;
}

/** Totals for the whole filtered result (not only the visible page). */
function SummaryStrip({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{item.label}</dt>
          <dd className="text-lg font-semibold text-slate-900">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Reports use a fixed order chosen by the backend, so the table has no sortable columns.
const NO_SORT: SortState = { field: '', direction: 'asc' };
const noop = () => undefined;

interface LayoutProps<T> {
  slug: ReportSlug;
  title: string;
  description: string;
  report: ReportState<T>;
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  /** Totals shown above the table. Built from `report.data.summary` by the page. */
  summary: SummaryItem[];
  /** The page's filter controls. */
  filters: ReactNode;
}

/** Page frame shared by all reports: header with export buttons, filters, totals, table and paging. */
export function ReportPageLayout<T>({
  slug,
  title,
  description,
  report,
  columns,
  rowKey,
  summary,
  filters,
}: LayoutProps<T>) {
  const hasFilters = Object.keys(report.filters).length > 0;
  const noRows = !report.data || report.data.totalElements === 0;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={<ExportButtons slug={slug} filters={report.filters} disabled={noRows} />}
      />

      <div className="card">
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4">
          {filters}
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={report.resetFilters}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          )}
        </div>

        {report.data && summary.length > 0 && <SummaryStrip items={summary} />}

        <DataTable
          columns={columns}
          rows={report.data?.content ?? []}
          rowKey={rowKey}
          loading={report.loading}
          error={report.error}
          onRetry={report.reload}
          sort={NO_SORT}
          onSort={noop}
          emptyTitle="No rows match"
          emptyMessage={hasFilters ? 'Try different filter values.' : 'There is no data for this report yet.'}
        />

        <Pagination
          page={report.page}
          size={report.size}
          totalElements={report.data?.totalElements ?? 0}
          totalPages={report.data?.totalPages ?? 0}
          onPageChange={report.setPage}
          onSizeChange={report.setSize}
        />
      </div>
    </>
  );
}
