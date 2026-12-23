import Badge from '../../components/Badge';
import type { Column } from '../../components/DataTable';
import FilterSelect from '../../components/FilterSelect';
import { DateFilter, FilterField, ReportPageLayout } from '../../components/report/ReportParts';
import { useBuildingOptions } from '../../hooks/useLookups';
import { useReport } from '../../hooks/useReport';
import type { AssignmentStatus } from '../../types/assignment';
import type { AssetAssignmentRow } from '../../types/report';
import { formatDate, formatNumber } from '../../utils/format';
import { ASSET_CATEGORIES, ASSIGNMENT_STATUS_TONE, ASSIGNMENT_STATUSES, labelOf } from '../../utils/options';

const columns: Column<AssetAssignmentRow>[] = [
  {
    key: 'asset',
    header: 'Asset',
    render: (r) => (
      <span>
        <span className="font-medium text-slate-900">{r.assetCode}</span>
        <span className="block text-xs text-slate-500">{r.assetName}</span>
      </span>
    ),
  },
  { key: 'category', header: 'Category', className: 'hidden lg:table-cell', render: (r) => labelOf(ASSET_CATEGORIES, r.category) },
  {
    key: 'employee',
    header: 'Employee',
    render: (r) => (
      <span>
        <span className="font-medium text-slate-900">{r.employeeName}</span>
        <span className="block text-xs text-slate-500">{r.employeeCode}</span>
      </span>
    ),
  },
  { key: 'department', header: 'Department', className: 'hidden xl:table-cell', render: (r) => r.departmentName },
  { key: 'building', header: 'Building', className: 'hidden lg:table-cell', render: (r) => r.buildingCode },
  { key: 'assigned', header: 'Assigned', render: (r) => formatDate(r.assignedDate) },
  { key: 'returned', header: 'Returned', className: 'hidden md:table-cell', render: (r) => formatDate(r.returnDate) },
  { key: 'days', header: 'Days held', className: 'hidden md:table-cell text-right', render: (r) => formatNumber(r.daysHeld) },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge tone={ASSIGNMENT_STATUS_TONE[r.status as AssignmentStatus] ?? 'slate'}>
        {labelOf(ASSIGNMENT_STATUSES, r.status)}
      </Badge>
    ),
  },
];

/** Who holds which asset, and for how long. Building and category refer to the asset; dates to the assignment date. */
export default function AssetAssignmentReportPage() {
  const report = useReport<AssetAssignmentRow>('asset-assignments');
  const buildings = useBuildingOptions();
  const f = report.filters;
  const summary = report.data?.summary;

  return (
    <ReportPageLayout
      slug="asset-assignments"
      title="Asset Assignment Report"
      description="Assignment history with the employee, department and number of days each asset was held."
      report={report}
      columns={columns}
      rowKey={(r) => r.assignmentId}
      summary={
        summary
          ? [
              { label: 'Assignments', value: formatNumber(summary.total) },
              { label: 'Active', value: formatNumber(summary.active) },
              { label: 'Returned', value: formatNumber(summary.returned) },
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
          <FilterField label="Status">
            <FilterSelect value={f.assignmentStatus ?? ''} onChange={(v) => report.updateFilters({ assignmentStatus: v })} options={ASSIGNMENT_STATUSES} placeholder="All statuses" />
          </FilterField>
          <DateFilter label="Assigned from" value={f.from ?? ''} max={f.to} onChange={(v) => report.updateFilters({ from: v })} />
          <DateFilter label="Assigned to" value={f.to ?? ''} min={f.from} onChange={(v) => report.updateFilters({ to: v })} />
        </>
      }
    />
  );
}
