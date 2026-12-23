import Badge from '../../components/Badge';
import type { Column } from '../../components/DataTable';
import FilterSelect from '../../components/FilterSelect';
import { DateFilter, FilterField, ReportPageLayout } from '../../components/report/ReportParts';
import { useBuildingOptions } from '../../hooks/useLookups';
import { useReport } from '../../hooks/useReport';
import type { Priority, RequestStatus } from '../../types/maintenance';
import type { MaintenanceRequestReportRow } from '../../types/report';
import { formatDateTime, formatNumber } from '../../utils/format';
import {
  ASSET_CATEGORIES,
  PRIORITIES,
  PRIORITY_TONE,
  REQUEST_STATUS_TONE,
  REQUEST_STATUSES,
  labelOf,
} from '../../utils/options';

const columns: Column<MaintenanceRequestReportRow>[] = [
  { key: 'requestNo', header: 'Request', render: (r) => <span className="font-medium text-slate-900">{r.requestNo}</span> },
  { key: 'title', header: 'Title', render: (r) => <span className="line-clamp-2 max-w-xs">{r.title}</span> },
  {
    key: 'location',
    header: 'Location',
    className: 'hidden lg:table-cell',
    render: (r) => (r.roomNumber ? `${r.buildingCode}, room ${r.roomNumber}` : r.buildingCode),
  },
  {
    key: 'asset',
    header: 'Asset',
    className: 'hidden xl:table-cell',
    render: (r) => (r.assetCode ? `${r.assetCode}${r.assetCategory ? ` (${labelOf(ASSET_CATEGORIES, r.assetCategory)})` : ''}` : '—'),
  },
  {
    key: 'priority',
    header: 'Priority',
    render: (r) => <Badge tone={PRIORITY_TONE[r.priority as Priority] ?? 'slate'}>{labelOf(PRIORITIES, r.priority)}</Badge>,
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge tone={REQUEST_STATUS_TONE[r.status as RequestStatus] ?? 'slate'}>{labelOf(REQUEST_STATUSES, r.status)}</Badge>
    ),
  },
  { key: 'by', header: 'Reported by', className: 'hidden xl:table-cell', render: (r) => r.requestedByName },
  { key: 'created', header: 'Reported', className: 'hidden md:table-cell', render: (r) => formatDateTime(r.createdAt) },
  { key: 'resolved', header: 'Resolved', className: 'hidden xl:table-cell', render: (r) => formatDateTime(r.resolvedAt) },
  { key: 'wo', header: 'Work order', className: 'hidden lg:table-cell', render: (r) => r.woNumber ?? '—' },
];

/**
 * Maintenance requests with their status and work order. Date range applies to the reported date.
 * Choosing an asset category leaves out requests that have no asset.
 */
export default function MaintenanceRequestReportPage() {
  const report = useReport<MaintenanceRequestReportRow>('maintenance-requests');
  const buildings = useBuildingOptions();
  const f = report.filters;
  const summary = report.data?.summary;

  return (
    <ReportPageLayout
      slug="maintenance-requests"
      title="Maintenance Request Report"
      description="Requests by building, priority and status, with the linked work order."
      report={report}
      columns={columns}
      rowKey={(r) => r.requestId}
      summary={
        summary
          ? [
              { label: 'Requests', value: formatNumber(summary.total) },
              { label: 'Open', value: formatNumber(summary.open) },
              { label: 'In progress', value: formatNumber(summary.inProgress) },
              { label: 'Resolved', value: formatNumber(summary.resolved) },
              { label: 'Closed', value: formatNumber(summary.closed) },
            ]
          : []
      }
      filters={
        <>
          <FilterField label="Building">
            <FilterSelect value={f.buildingId ?? ''} onChange={(v) => report.updateFilters({ buildingId: v })} options={buildings.options} placeholder="All buildings" />
          </FilterField>
          <FilterField label="Asset category">
            <FilterSelect value={f.category ?? ''} onChange={(v) => report.updateFilters({ category: v })} options={ASSET_CATEGORIES} placeholder="All categories" />
          </FilterField>
          <FilterField label="Priority">
            <FilterSelect value={f.priority ?? ''} onChange={(v) => report.updateFilters({ priority: v })} options={PRIORITIES} placeholder="All priorities" />
          </FilterField>
          <FilterField label="Status">
            <FilterSelect value={f.requestStatus ?? ''} onChange={(v) => report.updateFilters({ requestStatus: v })} options={REQUEST_STATUSES} placeholder="All statuses" />
          </FilterField>
          <DateFilter label="Reported from" value={f.from ?? ''} max={f.to} onChange={(v) => report.updateFilters({ from: v })} />
          <DateFilter label="Reported to" value={f.to ?? ''} min={f.from} onChange={(v) => report.updateFilters({ to: v })} />
        </>
      }
    />
  );
}
