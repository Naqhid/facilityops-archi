import { Archive, Eye, Pencil, Plus, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { maintenanceRequestApi } from '../api/maintenanceRequests';
import { workOrderApi } from '../api/workOrders';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import FilterSelect from '../components/FilterSelect';
import { SelectField, TextAreaField, TextField } from '../components/FormFields';
import FormModal from '../components/FormModal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import { CreateWorkOrderForm } from '../components/WorkOrderForms';
import { useAuth } from '../hooks/useAuth';
import { useFormValues } from '../hooks/useFormValues';
import { useLoad } from '../hooks/useLoad';
import {
  useBuildingAssetOptions,
  useBuildingOptions,
  useEmployeeOptions,
  useRoomOptions,
} from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import { useToast } from '../hooks/useToast';
import type { FormTarget } from '../types/common';
import type { MaintenanceRequest, MaintenanceRequestRequest, Priority } from '../types/maintenance';
import { getErrorMessage, parseSubmitError } from '../utils/errors';
import { formatDateTime } from '../utils/format';
import {
  PRIORITIES,
  PRIORITY_TONE,
  REQUEST_STATUS_TONE,
  REQUEST_STATUSES,
  WORK_ORDER_STATUS_TONE,
  priorityLabel,
  requestStatusLabel,
  workOrderStatusLabel,
} from '../utils/options';
import { checkText, compactErrors } from '../utils/validation';

const locationOf = (r: MaintenanceRequest): string =>
  r.roomNumber ? `${r.buildingCode}, room ${r.roomNumber}` : `${r.buildingCode}, building level`;

export default function MaintenanceRequestsPage() {
  const { canWrite } = useAuth();
  const toast = useToast();
  const list = usePagedList<MaintenanceRequest>(maintenanceRequestApi.list, {
    defaultSort: { field: 'createdAt', direction: 'desc' },
    tieBreakers: ['requestId,desc'],
  });

  const buildings = useBuildingOptions();
  const buildingFilter = list.filters.buildingId ?? '';
  const rooms = useRoomOptions(buildingFilter);
  const assets = useBuildingAssetOptions(buildingFilter);

  const [formTarget, setFormTarget] = useState<FormTarget<MaintenanceRequest>>(null);
  const [viewItem, setViewItem] = useState<MaintenanceRequest | null>(null);
  const [workOrderFor, setWorkOrderFor] = useState<MaintenanceRequest | null>(null);
  const [closeItem, setCloseItem] = useState<MaintenanceRequest | null>(null);
  const [closing, setClosing] = useState(false);

  function handleSaved(message: string) {
    toast.success(message);
    setFormTarget(null);
    setWorkOrderFor(null);
    list.reload();
  }

  async function confirmClose() {
    if (!closeItem) return;
    setClosing(true);
    try {
      await maintenanceRequestApi.close(closeItem.requestId);
      toast.success(`Request ${closeItem.requestNo} closed`);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setClosing(false);
      setCloseItem(null);
    }
  }

  const columns: Column<MaintenanceRequest>[] = [
    {
      key: 'requestNo',
      header: 'Request',
      sortField: 'requestNo',
      render: (r) => <span className="font-medium text-slate-900">{r.requestNo}</span>,
    },
    {
      key: 'title',
      header: 'Title',
      sortField: 'title',
      render: (r) => <span className="line-clamp-2 max-w-xs">{r.title}</span>,
    },
    {
      key: 'location',
      header: 'Location',
      sortField: 'building.buildingCode',
      className: 'hidden lg:table-cell',
      render: (r) => locationOf(r),
    },
    {
      key: 'asset',
      header: 'Asset',
      sortField: 'asset.assetCode',
      className: 'hidden xl:table-cell',
      render: (r) => r.assetCode ?? '—',
    },
    {
      // Not sortable: the database sorts the words alphabetically (CRITICAL, HIGH, LOW, MEDIUM), not by severity.
      key: 'priority',
      header: 'Priority',
      render: (r) => <Badge tone={PRIORITY_TONE[r.priority]}>{priorityLabel(r.priority)}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      sortField: 'status',
      render: (r) => <Badge tone={REQUEST_STATUS_TONE[r.status]}>{requestStatusLabel(r.status)}</Badge>,
    },
    {
      key: 'createdAt',
      header: 'Reported',
      sortField: 'createdAt',
      className: 'hidden md:table-cell',
      render: (r) => formatDateTime(r.createdAt),
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Maintenance Requests"
        description="Problems reported for buildings, rooms and assets. Convert an open request into a work order."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={() => setFormTarget({ mode: 'create' })}>
              <Plus className="h-4 w-4" />
              New request
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by number, title or description" />
          <FilterSelect
            value={buildingFilter}
            onChange={(value) => list.updateFilters({ buildingId: value, roomId: '', assetId: '' })}
            options={buildings.options}
            placeholder="All buildings"
          />
          <FilterSelect
            value={list.filters.roomId ?? ''}
            onChange={(value) => list.updateFilters({ roomId: value })}
            options={rooms.options}
            placeholder="All rooms"
            disabled={!buildingFilter}
          />
          <FilterSelect
            value={list.filters.assetId ?? ''}
            onChange={(value) => list.updateFilters({ assetId: value })}
            options={assets.options}
            placeholder="All assets"
            disabled={!buildingFilter}
          />
          <FilterSelect
            value={list.filters.priority ?? ''}
            onChange={(value) => list.updateFilters({ priority: value })}
            options={PRIORITIES}
            placeholder="All priorities"
          />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={REQUEST_STATUSES}
            placeholder="All statuses"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(r) => r.requestId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No maintenance requests found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Create the first request to get started.'}
          actions={(r) => (
            <div className="flex items-center justify-end gap-1">
              <button type="button" className="btn-icon" onClick={() => setViewItem(r)} title="View" aria-label={`View request ${r.requestNo}`}>
                <Eye className="h-4 w-4" />
              </button>
              {canWrite && (r.status === 'OPEN' || r.status === 'IN_PROGRESS') && (
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => setFormTarget({ mode: 'edit', item: r })}
                  title="Edit"
                  aria-label={`Edit request ${r.requestNo}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canWrite && r.status === 'OPEN' && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  onClick={() => setWorkOrderFor(r)}
                  aria-label={`Create work order for ${r.requestNo}`}
                >
                  <Wrench className="h-4 w-4" />
                  Work order
                </button>
              )}
              {canWrite && (r.status === 'OPEN' || r.status === 'RESOLVED') && (
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => setCloseItem(r)}
                  title="Close request"
                  aria-label={`Close request ${r.requestNo}`}
                >
                  <Archive className="h-4 w-4" />
                </button>
              )}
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

      {formTarget && (
        <RequestForm
          item={formTarget.mode === 'edit' ? formTarget.item : undefined}
          onSaved={handleSaved}
          onClose={() => setFormTarget(null)}
        />
      )}

      {workOrderFor && (
        <CreateWorkOrderForm request={workOrderFor} onSaved={handleSaved} onClose={() => setWorkOrderFor(null)} />
      )}

      {viewItem && (
        <DetailModal
          title={`Request ${viewItem.requestNo}`}
          onClose={() => setViewItem(null)}
          items={[
            { label: 'Title', value: viewItem.title },
            {
              label: 'Status',
              value: <Badge tone={REQUEST_STATUS_TONE[viewItem.status]}>{requestStatusLabel(viewItem.status)}</Badge>,
            },
            {
              label: 'Priority',
              value: <Badge tone={PRIORITY_TONE[viewItem.priority]}>{priorityLabel(viewItem.priority)}</Badge>,
            },
            { label: 'Reported by', value: `${viewItem.requestedByCode} - ${viewItem.requestedByName}` },
            { label: 'Building', value: `${viewItem.buildingCode} - ${viewItem.buildingName}` },
            { label: 'Room', value: viewItem.roomNumber ? `${viewItem.roomNumber} (floor ${viewItem.floorNumber})` : null },
            { label: 'Asset', value: viewItem.assetCode ? `${viewItem.assetCode} - ${viewItem.assetName}` : null },
            { label: 'Description', value: viewItem.description },
            { label: 'Reported', value: formatDateTime(viewItem.createdAt) },
            { label: 'Resolved', value: formatDateTime(viewItem.resolvedAt) },
            { label: 'Work order', value: <RequestWorkOrder requestId={viewItem.requestId} /> },
          ]}
        />
      )}

      <ConfirmDialog
        open={closeItem !== null}
        title="Close request"
        confirmLabel="Close request"
        message={`Close request ${closeItem?.requestNo ?? ''} - ${closeItem?.title ?? ''}? A closed request can no longer be edited or converted into a work order.`}
        loading={closing}
        onConfirm={() => void confirmClose()}
        onCancel={() => setCloseItem(null)}
      />
    </>
  );
}

/** Shows the work order of a request, if one exists (looked up with GET /api/work-orders?requestId=). */
function RequestWorkOrder({ requestId }: { requestId: number }) {
  const { data, loading, error } = useLoad(
    () => workOrderApi.list({ page: 0, size: 1, requestId: String(requestId) }),
    [requestId],
  );
  if (loading) return <span className="text-slate-500">Loading...</span>;
  if (error) return <span className="text-rose-600">Could not load: {error}</span>;
  const workOrder = data?.content[0];
  if (!workOrder) return <span className="text-slate-500">No work order yet</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Link to={`/work-orders/${workOrder.workOrderId}`} className="font-medium text-indigo-700 hover:underline">
        {workOrder.woNumber}
      </Link>
      <Badge tone={WORK_ORDER_STATUS_TONE[workOrder.status]}>{workOrderStatusLabel(workOrder.status)}</Badge>
    </span>
  );
}

type RequestFormValues = {
  title: string;
  description: string;
  buildingId: string;
  roomId: string;
  assetId: string;
  requestedById: string;
  priority: string;
};

interface FormProps {
  item?: MaintenanceRequest;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function RequestForm({ item, onSaved, onClose }: FormProps) {
  const buildings = useBuildingOptions();
  const employees = useEmployeeOptions('ACTIVE');
  const { values, bind, setValue } = useFormValues<RequestFormValues>({
    title: item?.title ?? '',
    description: item?.description ?? '',
    buildingId: item ? String(item.buildingId) : '',
    roomId: item?.roomId != null ? String(item.roomId) : '',
    assetId: item?.assetId != null ? String(item.assetId) : '',
    requestedById: item ? String(item.requestedById) : '',
    priority: item?.priority ?? 'MEDIUM',
  });
  const rooms = useRoomOptions(values.buildingId);
  const assets = useBuildingAssetOptions(values.buildingId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Once a work order exists (IN_PROGRESS), the backend locks location, asset and requester.
  const locked = item?.status === 'IN_PROGRESS';

  // The original requester may have become inactive; keep them selectable so the form still shows them.
  const requesterOptions =
    item && !employees.options.some((o) => o.value === String(item.requestedById))
      ? [{ value: String(item.requestedById), label: `${item.requestedByCode} - ${item.requestedByName}` }, ...employees.options]
      : employees.options;

  async function submit() {
    const found = compactErrors({
      title: checkText(values.title, 'Title', { required: true, max: 200 }),
      description: checkText(values.description, 'Description', { max: 2000 }),
      buildingId: values.buildingId ? undefined : 'Building is required',
      requestedById: values.requestedById ? undefined : 'Requester is required',
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: MaintenanceRequestRequest = {
      title: values.title.trim(),
      description: values.description.trim() || undefined,
      buildingId: Number(values.buildingId),
      roomId: values.roomId ? Number(values.roomId) : undefined,
      assetId: values.assetId ? Number(values.assetId) : undefined,
      requestedById: Number(values.requestedById),
      priority: values.priority as Priority,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item
        ? await maintenanceRequestApi.update(item.requestId, body)
        : await maintenanceRequestApi.create(body);
      onSaved(`Request ${saved.requestNo} ${item ? 'updated' : 'created'}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  const buildingBinding = bind('buildingId');

  return (
    <FormModal
      title={item ? `Edit request ${item.requestNo}` : 'New maintenance request'}
      submitLabel={item ? 'Save changes' : 'Create request'}
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
      size="lg"
    >
      <TextField label="Title" required maxLength={200} error={errors.title} {...bind('title')} />
      <TextAreaField label="Description" maxLength={2000} error={errors.description} {...bind('description')} />

      {locked && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          A work order exists for this request, so the location, asset and requester are locked. You can still
          change the title, description and priority.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Building"
          required
          options={buildings.options}
          placeholder={buildings.loading ? 'Loading buildings...' : 'Select a building'}
          disabled={locked}
          error={errors.buildingId}
          value={buildingBinding.value}
          onChange={(event) => {
            buildingBinding.onChange(event);
            setValue('roomId', '');
            setValue('assetId', ''); // room and asset belong to the old building
          }}
        />
        <SelectField
          label="Room"
          options={rooms.options}
          placeholder={values.buildingId ? (rooms.loading ? 'Loading rooms...' : 'No specific room') : 'Select a building first'}
          disabled={locked || !values.buildingId}
          error={errors.roomId}
          {...bind('roomId')}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Asset"
          options={assets.options}
          placeholder={values.buildingId ? (assets.loading ? 'Loading assets...' : 'No specific asset') : 'Select a building first'}
          disabled={locked || !values.buildingId}
          hint="Optional. If the asset is kept in a room and no room is chosen, that room is used."
          error={errors.assetId}
          {...bind('assetId')}
        />
        <SelectField
          label="Reported by"
          required
          options={requesterOptions}
          placeholder={employees.loading ? 'Loading employees...' : 'Select an employee'}
          disabled={locked}
          error={errors.requestedById}
          {...bind('requestedById')}
        />
      </div>

      <SelectField label="Priority" options={PRIORITIES} allowEmpty={false} error={errors.priority} {...bind('priority')} />
    </FormModal>
  );
}
