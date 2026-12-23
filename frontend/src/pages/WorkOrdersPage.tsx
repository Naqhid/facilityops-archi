import { CheckCircle2, Eye, Pencil, Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { workOrderApi } from '../api/workOrders';
import Badge from '../components/Badge';
import DataTable, { type Column } from '../components/DataTable';
import FilterSelect from '../components/FilterSelect';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import { CompleteWorkOrderForm, CreateWorkOrderForm, EditWorkOrderForm } from '../components/WorkOrderForms';
import { useAuth } from '../hooks/useAuth';
import { useEmployeeOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import { useToast } from '../hooks/useToast';
import type { WorkOrder } from '../types/workOrder';
import { getErrorMessage } from '../utils/errors';
import { formatCurrency, formatDate } from '../utils/format';
import {
  PRIORITY_TONE,
  WORK_ORDER_STATUS_TONE,
  WORK_ORDER_STATUSES,
  priorityLabel,
  workOrderStatusLabel,
} from '../utils/options';

/** Work order history and day-to-day handling. Work orders are never deleted. */
export default function WorkOrdersPage() {
  const { canWrite, canWork } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const technicians = useEmployeeOptions();
  const list = usePagedList<WorkOrder>(workOrderApi.list, {
    defaultSort: { field: 'createdAt', direction: 'desc' },
    tieBreakers: ['workOrderId,desc'],
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<WorkOrder | null>(null);
  const [completeItem, setCompleteItem] = useState<WorkOrder | null>(null);
  const [startingId, setStartingId] = useState<number | null>(null);

  function handleSaved(message: string) {
    toast.success(message);
    setCreateOpen(false);
    setEditItem(null);
    setCompleteItem(null);
    list.reload();
  }

  async function start(workOrder: WorkOrder) {
    setStartingId(workOrder.workOrderId);
    try {
      await workOrderApi.start(workOrder.workOrderId);
      toast.success(`Work order ${workOrder.woNumber} started`);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setStartingId(null);
    }
  }

  const columns: Column<WorkOrder>[] = [
    {
      key: 'woNumber',
      header: 'Work order',
      sortField: 'woNumber',
      render: (w) => (
        <Link to={`/work-orders/${w.workOrderId}`} className="font-medium text-indigo-700 hover:underline">
          {w.woNumber}
        </Link>
      ),
    },
    {
      key: 'request',
      header: 'Request',
      sortField: 'request.requestNo',
      render: (w) => (
        <span>
          <span className="font-medium text-slate-900">{w.requestNo}</span>
          <span className="line-clamp-1 block max-w-xs text-xs text-slate-500">{w.requestTitle}</span>
        </span>
      ),
    },
    {
      key: 'technician',
      header: 'Technician',
      sortField: 'assignedTo.fullName',
      className: 'hidden md:table-cell',
      render: (w) => w.technicianName,
    },
    {
      key: 'priority',
      header: 'Priority',
      className: 'hidden lg:table-cell',
      render: (w) => <Badge tone={PRIORITY_TONE[w.requestPriority]}>{priorityLabel(w.requestPriority)}</Badge>,
    },
    {
      key: 'scheduled',
      header: 'Scheduled',
      sortField: 'scheduledDate',
      className: 'hidden lg:table-cell',
      render: (w) => formatDate(w.scheduledDate),
    },
    {
      key: 'status',
      header: 'Status',
      sortField: 'status',
      render: (w) => <Badge tone={WORK_ORDER_STATUS_TONE[w.status]}>{workOrderStatusLabel(w.status)}</Badge>,
    },
    {
      key: 'cost',
      header: 'Actual cost',
      sortField: 'cost',
      className: 'hidden xl:table-cell text-right',
      render: (w) => (w.cost === null ? '—' : formatCurrency(w.cost)),
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Work Orders"
        description="Work done for maintenance requests, with the technician, status and actual cost."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create work order
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by number, request or technician" />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={WORK_ORDER_STATUSES}
            placeholder="All statuses"
          />
          <FilterSelect
            value={list.filters.technicianId ?? ''}
            onChange={(value) => list.updateFilters({ technicianId: value })}
            options={technicians.options}
            placeholder="All technicians"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(w) => w.workOrderId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No work orders found"
          emptyMessage={
            filtered ? 'Try different search or filter values.' : 'Convert an open maintenance request into a work order.'
          }
          actions={(w) => {
            const open = w.status === 'PENDING' || w.status === 'IN_PROGRESS';
            return (
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => navigate(`/work-orders/${w.workOrderId}`)}
                  title="View details"
                  aria-label={`View work order ${w.woNumber}`}
                >
                  <Eye className="h-4 w-4" />
                </button>
                {canWrite && open && (
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => setEditItem(w)}
                    title="Edit"
                    aria-label={`Edit work order ${w.woNumber}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {canWork && w.status === 'PENDING' && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                    onClick={() => void start(w)}
                    disabled={startingId === w.workOrderId}
                    aria-label={`Start work order ${w.woNumber}`}
                  >
                    <Play className="h-4 w-4" />
                    Start
                  </button>
                )}
                {canWork && open && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    onClick={() => setCompleteItem(w)}
                    aria-label={`Complete work order ${w.woNumber}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Complete
                  </button>
                )}
              </div>
            );
          }}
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

      {createOpen && <CreateWorkOrderForm onSaved={handleSaved} onClose={() => setCreateOpen(false)} />}
      {editItem && <EditWorkOrderForm item={editItem} onSaved={handleSaved} onClose={() => setEditItem(null)} />}
      {completeItem && (
        <CompleteWorkOrderForm item={completeItem} onSaved={handleSaved} onClose={() => setCompleteItem(null)} />
      )}
    </>
  );
}
