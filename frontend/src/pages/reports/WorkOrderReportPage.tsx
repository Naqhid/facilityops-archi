import Badge from '../../components/Badge';
import type { Column } from '../../components/DataTable';
import FilterSelect from '../../components/FilterSelect';
import { DateFilter, FilterField, ReportPageLayout } from '../../components/report/ReportParts';
import { useBuildingOptions } from '../../hooks/useLookups';
import { useReport } from '../../hooks/useReport';
import type { Priority } from '../../types/maintenance';
import type { WorkOrderReportRow } from '../../types/report';
import type { WorkOrderStatus } from '../../types/workOrder';
import { formatCurrency, formatDate, formatNumber } from '../../utils/format';
import {
  ASSET_CATEGORIES,
  PRIORITIES,
  PRIORITY_TONE,
  WORK_ORDER_STATUS_TONE,
  WORK_ORDER_STATUSES,
  labelOf,
} from '../../utils/options';

const columns: Column<WorkOrderReportRow>[] = [
  { key: 'woNumber', header: 'Work order', render: (r) => <span className="font-medium text-slate-900">{r.woNumber}</span> },
  {
    key: 'request',
    header: 'Request',
    render: (r) => (
      <span>
        <span className="font-medium text-slate-900">{r.requestNo}</span>
        <span className="line-clamp-1 block max-w-xs text-xs text-slate-500">{r.requestTitle}</span>
      </span>
    ),
  },
  { key: 'building', header: 'Building', className: 'hidden lg:table-cell', render: (r) => r.buildingCode },
  { key: 'asset', header: 'Asset', className: 'hidden xl:table-cell', render: (r) => r.assetCode ?? '—' },
  { key: 'technician', header: 'Technician', className: 'hidden md:table-cell', render: (r) => r.technicianName },
  {
    key: 'priority',
    header: 'Priority',
    className: 'hidden lg:table-cell',
    render: (r) => <Badge tone={PRIORITY_TONE[r.priority as Priority] ?? 'slate'}>{labelOf(PRIORITIES, r.priority)}</Badge>,
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge tone={WORK_ORDER_STATUS_TONE[r.status as WorkOrderStatus] ?? 'slate'}>
        {labelOf(WORK_ORDER_STATUSES, r.status)}
      </Badge>
    ),
  },
  { key: 'scheduled', header: 'Scheduled', className: 'hidden xl:table-cell', render: (r) => formatDate(r.scheduledDate) },
  { key: 'completed', header: 'Completed', className: 'hidden md:table-cell', render: (r) => formatDate(r.completionDate) },
  {
    key: 'cost',
    header: 'Actual cost',
    className: 'text-right',
    render: (r) => (r.cost === null ? '—' : formatCurrency(r.cost)),
  },
];

/**
 * Work orders with technician, status and actual cost. Date range applies to the creation date.
 * Building, category and priority refer to the maintenance request behind the work order.
 */
export default function WorkOrderReportPage() {
  const report = useReport<WorkOrderReportRow>('work-orders');
  const buildings = useBuildingOptions();
  const f = report.filters;
  const summary = report.data?.summary;

  return (
    <ReportPageLayout
      slug="work-orders"
      title="Work Order Report"
      description="Work orders with the technician, schedule, completion date and actual cost."
      report={report}
      columns={columns}
      rowKey={(r) => r.workOrderId}
      summary={
        summary
          ? [
              { label: 'Work orders', value: formatNumber(summary.total) },
              { label: 'Completed', value: formatNumber(summary.completed) },
              { label: 'Total actual cost', value: formatCurrency(summary.totalCost) },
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
            <FilterSelect value={f.workOrderStatus ?? ''} onChange={(v) => report.updateFilters({ workOrderStatus: v })} options={WORK_ORDER_STATUSES} placeholder="All statuses" />
          </FilterField>
          <DateFilter label="Created from" value={f.from ?? ''} max={f.to} onChange={(v) => report.updateFilters({ from: v })} />
          <DateFilter label="Created to" value={f.to ?? ''} min={f.from} onChange={(v) => report.updateFilters({ to: v })} />
        </>
      }
    />
  );
}
