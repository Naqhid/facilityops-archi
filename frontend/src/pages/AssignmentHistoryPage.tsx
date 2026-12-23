import { Eye } from 'lucide-react';
import { useState } from 'react';
import { assignmentApi } from '../api/assignments';
import Badge from '../components/Badge';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import FilterSelect from '../components/FilterSelect';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import { useAssetOptions, useEmployeeOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import type { Assignment } from '../types/assignment';
import { formatDate, formatDateTime } from '../utils/format';
import { ASSIGNMENT_STATUS_TONE, ASSIGNMENT_STATUSES, assignmentStatusLabel } from '../utils/options';

/**
 * Every assignment ever made, active and returned. History is preserved by the backend, so this
 * page is read-only: there is no edit or delete.
 */
export default function AssignmentHistoryPage() {
  const employees = useEmployeeOptions();
  const assets = useAssetOptions();
  const list = usePagedList<Assignment>(assignmentApi.list, {
    defaultSort: { field: 'assignedDate', direction: 'desc' },
    tieBreakers: ['assignmentId,desc'],
  });
  const [viewItem, setViewItem] = useState<Assignment | null>(null);

  const columns: Column<Assignment>[] = [
    {
      key: 'asset',
      header: 'Asset',
      sortField: 'asset.assetCode',
      render: (a) => (
        <span>
          <span className="font-medium text-slate-900">{a.assetCode}</span>
          <span className="block text-xs text-slate-500">{a.assetName}</span>
        </span>
      ),
    },
    {
      key: 'employee',
      header: 'Employee',
      sortField: 'employee.fullName',
      render: (a) => (
        <span>
          <span className="font-medium text-slate-900">{a.employeeName}</span>
          <span className="block text-xs text-slate-500">{a.employeeCode}</span>
        </span>
      ),
    },
    { key: 'assignedDate', header: 'Assigned', sortField: 'assignedDate', render: (a) => formatDate(a.assignedDate) },
    {
      key: 'returnDate',
      header: 'Returned',
      sortField: 'returnDate',
      className: 'hidden md:table-cell',
      render: (a) => formatDate(a.returnDate),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <Badge tone={ASSIGNMENT_STATUS_TONE[a.status]}>{assignmentStatusLabel(a.status)}</Badge>,
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Assignment History"
        description="Every assignment, including returned assets. Records are kept permanently."
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by asset or employee" />
          <FilterSelect
            value={list.filters.employeeId ?? ''}
            onChange={(value) => list.updateFilters({ employeeId: value })}
            options={employees.options}
            placeholder="All employees"
          />
          <FilterSelect
            value={list.filters.assetId ?? ''}
            onChange={(value) => list.updateFilters({ assetId: value })}
            options={assets.options}
            placeholder="All assets"
          />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={ASSIGNMENT_STATUSES}
            placeholder="All statuses"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(a) => a.assignmentId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No assignments found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'No asset has been assigned yet.'}
          actions={(a) => (
            <div className="flex items-center justify-end">
              <button
                type="button"
                className="btn-icon"
                onClick={() => setViewItem(a)}
                title="View"
                aria-label={`View assignment of ${a.assetCode}`}
              >
                <Eye className="h-4 w-4" />
              </button>
            </div>
          )}
        />

        <Pagination
          page={list.page}
          size={list.size}
          totalElements={list.data?.totalElements ?? 0}
          totalPages={list.data?.totalPages ?? 0}
          onPageChange={list.setPage}
          onSizeChange={list.setSize}
        />
      </div>

      {viewItem && (
        <DetailModal
          title={`Assignment of ${viewItem.assetCode}`}
          onClose={() => setViewItem(null)}
          items={[
            { label: 'Asset', value: `${viewItem.assetCode} - ${viewItem.assetName}` },
            { label: 'Employee', value: `${viewItem.employeeCode} - ${viewItem.employeeName}` },
            { label: 'Assigned on', value: formatDate(viewItem.assignedDate) },
            { label: 'Returned on', value: formatDate(viewItem.returnDate) },
            {
              label: 'Status',
              value: <Badge tone={ASSIGNMENT_STATUS_TONE[viewItem.status]}>{assignmentStatusLabel(viewItem.status)}</Badge>,
            },
            { label: 'Notes', value: viewItem.notes },
            { label: 'Recorded', value: formatDateTime(viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(viewItem.updatedAt) },
          ]}
        />
      )}
    </>
  );
}
