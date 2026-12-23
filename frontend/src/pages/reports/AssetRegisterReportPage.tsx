import Badge from '../../components/Badge';
import type { Column } from '../../components/DataTable';
import FilterSelect from '../../components/FilterSelect';
import { DateFilter, FilterField, ReportPageLayout } from '../../components/report/ReportParts';
import { useBuildingOptions } from '../../hooks/useLookups';
import { useReport } from '../../hooks/useReport';
import type { AssetStatus } from '../../types/asset';
import type { AssetRegisterRow } from '../../types/report';
import { formatCurrency, formatDate, formatNumber } from '../../utils/format';
import {
  ASSET_CATEGORIES,
  ASSET_STATUS_TONE,
  ASSET_STATUSES,
  labelOf,
} from '../../utils/options';

const columns: Column<AssetRegisterRow>[] = [
  { key: 'assetCode', header: 'Asset code', render: (r) => <span className="font-medium text-slate-900">{r.assetCode}</span> },
  { key: 'name', header: 'Name', render: (r) => r.name },
  { key: 'category', header: 'Category', className: 'hidden md:table-cell', render: (r) => labelOf(ASSET_CATEGORIES, r.category) },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge tone={ASSET_STATUS_TONE[r.status as AssetStatus] ?? 'slate'}>{labelOf(ASSET_STATUSES, r.status)}</Badge>
    ),
  },
  {
    key: 'location',
    header: 'Location',
    className: 'hidden lg:table-cell',
    render: (r) => (r.roomNumber ? `${r.buildingCode}, room ${r.roomNumber}` : `${r.buildingCode}, building level`),
  },
  { key: 'purchaseDate', header: 'Purchased', className: 'hidden xl:table-cell', render: (r) => formatDate(r.purchaseDate) },
  { key: 'cost', header: 'Cost', className: 'text-right', render: (r) => formatCurrency(r.cost) },
];

/** Every asset with its location, status and cost. Date range applies to the purchase date. */
export default function AssetRegisterReportPage() {
  const report = useReport<AssetRegisterRow>('asset-register');
  const buildings = useBuildingOptions();
  const f = report.filters;
  const summary = report.data?.summary;

  return (
    <ReportPageLayout
      slug="asset-register"
      title="Asset Register"
      description="All assets with category, status, location and purchase cost."
      report={report}
      columns={columns}
      rowKey={(r) => r.assetId}
      summary={
        summary
          ? [
              { label: 'Assets', value: formatNumber(summary.total) },
              { label: 'Total cost', value: formatCurrency(summary.totalCost) },
            ]
          : []
      }
      filters={
        <>
          <FilterField label="Building">
            <FilterSelect value={f.buildingId ?? ''} onChange={(v) => report.updateFilters({ buildingId: v })} options={buildings.options} placeholder="All buildings" />
          </FilterField>
          <FilterField label="Category">
            <FilterSelect value={f.category ?? ''} onChange={(v) => report.updateFilters({ category: v })} options={ASSET_CATEGORIES} placeholder="All categories" />
          </FilterField>
          <FilterField label="Status">
            <FilterSelect value={f.assetStatus ?? ''} onChange={(v) => report.updateFilters({ assetStatus: v })} options={ASSET_STATUSES} placeholder="All statuses" />
          </FilterField>
          <DateFilter label="Purchased from" value={f.from ?? ''} max={f.to} onChange={(v) => report.updateFilters({ from: v })} />
          <DateFilter label="Purchased to" value={f.to ?? ''} min={f.from} onChange={(v) => report.updateFilters({ to: v })} />
        </>
      }
    />
  );
}
