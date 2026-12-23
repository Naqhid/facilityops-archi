import type { Column } from '../../components/DataTable';
import FilterSelect from '../../components/FilterSelect';
import { FilterField, ReportPageLayout } from '../../components/report/ReportParts';
import { useBuildingOptions } from '../../hooks/useLookups';
import { useReport } from '../../hooks/useReport';
import type { BuildingSummaryRow } from '../../types/report';
import { formatCurrency, formatNumber } from '../../utils/format';

const number = (pick: (r: BuildingSummaryRow) => number) => (r: BuildingSummaryRow) => formatNumber(pick(r));

const columns: Column<BuildingSummaryRow>[] = [
  {
    key: 'building',
    header: 'Building',
    render: (r) => (
      <span>
        <span className="font-medium text-slate-900">{r.buildingCode}</span>
        <span className="block text-xs text-slate-500">{r.buildingName}</span>
      </span>
    ),
  },
  { key: 'floors', header: 'Floors', className: 'text-right', render: number((r) => r.floors) },
  { key: 'rooms', header: 'Rooms', className: 'text-right', render: number((r) => r.rooms) },
  { key: 'capacity', header: 'Capacity', className: 'hidden md:table-cell text-right', render: number((r) => r.capacity) },
  { key: 'assets', header: 'Assets', className: 'text-right', render: number((r) => r.assets) },
  { key: 'available', header: 'Available', className: 'hidden lg:table-cell text-right', render: number((r) => r.availableAssets) },
  { key: 'assigned', header: 'Assigned', className: 'hidden lg:table-cell text-right', render: number((r) => r.assignedAssets) },
  {
    key: 'maintenance',
    header: 'In maintenance',
    className: 'hidden lg:table-cell text-right',
    render: number((r) => r.assetsUnderMaintenance),
  },
  { key: 'value', header: 'Asset value', className: 'hidden md:table-cell text-right', render: (r) => formatCurrency(r.assetValue) },
  { key: 'requests', header: 'Open requests', className: 'hidden xl:table-cell text-right', render: number((r) => r.openRequests) },
  { key: 'workOrders', header: 'Active work orders', className: 'hidden xl:table-cell text-right', render: number((r) => r.activeWorkOrders) },
];

/** One row per building: floors, rooms, capacity, asset counts by status, asset value and open maintenance. */
export default function BuildingSummaryReportPage() {
  const report = useReport<BuildingSummaryRow>('building-summary');
  const buildings = useBuildingOptions();
  const f = report.filters;
  const summary = report.data?.summary;

  return (
    <ReportPageLayout
      slug="building-summary"
      title="Building and Room Summary"
      description="Floors, rooms and assets of each building, with open maintenance work."
      report={report}
      columns={columns}
      rowKey={(r) => r.buildingId}
      summary={
        summary
          ? [
              { label: 'Buildings', value: formatNumber(summary.total) },
              { label: 'Rooms', value: formatNumber(summary.totalRooms) },
              { label: 'Assets', value: formatNumber(summary.totalAssets) },
              { label: 'Asset value', value: formatCurrency(summary.totalAssetValue) },
            ]
          : []
      }
      filters={
        <FilterField label="Building">
          <FilterSelect value={f.buildingId ?? ''} onChange={(v) => report.updateFilters({ buildingId: v })} options={buildings.options} placeholder="All buildings" />
        </FilterField>
      }
    />
  );
}
