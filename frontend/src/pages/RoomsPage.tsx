import { Plus } from 'lucide-react';
import { useState } from 'react';
import { roomApi } from '../api/rooms';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import FilterSelect from '../components/FilterSelect';
import { SelectField, TextField } from '../components/FormFields';
import FormModal from '../components/FormModal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import RowActions from '../components/RowActions';
import SearchInput from '../components/SearchInput';
import { useAuth } from '../hooks/useAuth';
import { useCrudActions } from '../hooks/useCrudActions';
import { useFormValues } from '../hooks/useFormValues';
import { useBuildingOptions, useFloorOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import type { Room, RoomRequest, RoomStatus, RoomType } from '../types/room';
import { parseSubmitError } from '../utils/errors';
import { formatDate, formatDateTime } from '../utils/format';
import { ROOM_STATUS_TONE, ROOM_STATUSES, ROOM_TYPES, roomStatusLabel, roomTypeLabel } from '../utils/options';
import { checkNumber, checkText, compactErrors } from '../utils/validation';

export default function RoomsPage() {
  const { canWrite } = useAuth();
  const list = usePagedList<Room>(roomApi.list, {
    defaultSort: { field: 'floor.building.buildingCode', direction: 'asc' },
    tieBreakers: ['floor.floorNumber,asc', 'roomNumber,asc', 'roomId,asc'],
  });
  const crud = useCrudActions<Room>({
    remove: (room) => roomApi.remove(room.roomId),
    describe: (room) => `Room ${room.roomNumber} of ${room.buildingCode}`,
    onChanged: list.reload,
  });

  const buildings = useBuildingOptions();
  const buildingFilter = list.filters.buildingId ?? '';
  const floors = useFloorOptions(buildingFilter);

  const columns: Column<Room>[] = [
    {
      key: 'roomNumber',
      header: 'Room',
      sortField: 'roomNumber',
      render: (r) => <span className="font-medium text-slate-900">{r.roomNumber}</span>,
    },
    {
      key: 'building',
      header: 'Building',
      sortField: 'floor.building.buildingCode',
      render: (r) => (
        <span>
          <span className="font-medium text-slate-900">{r.buildingCode}</span>
          <span className="hidden text-slate-500 xl:inline"> - {r.buildingName}</span>
        </span>
      ),
    },
    { key: 'floor', header: 'Floor', sortField: 'floor.floorNumber', render: (r) => r.floorNumber },
    {
      key: 'roomType',
      header: 'Type',
      sortField: 'roomType',
      className: 'hidden md:table-cell',
      render: (r) => roomTypeLabel(r.roomType),
    },
    {
      key: 'capacity',
      header: 'Capacity',
      sortField: 'capacity',
      className: 'hidden lg:table-cell',
      render: (r) => r.capacity,
    },
    {
      key: 'status',
      header: 'Status',
      sortField: 'status',
      render: (r) => <Badge tone={ROOM_STATUS_TONE[r.status]}>{roomStatusLabel(r.status)}</Badge>,
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Rooms"
        description="Rooms on each floor. Room numbers are unique within a floor."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add room
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search rooms" />
          <FilterSelect
            value={buildingFilter}
            onChange={(value) => list.updateFilters({ buildingId: value, floorId: '' })}
            options={buildings.options}
            placeholder="All buildings"
          />
          <FilterSelect
            value={list.filters.floorId ?? ''}
            onChange={(value) => list.updateFilters({ floorId: value })}
            options={floors.options}
            placeholder="All floors"
            disabled={!buildingFilter}
          />
          <FilterSelect
            value={list.filters.roomType ?? ''}
            onChange={(value) => list.updateFilters({ roomType: value })}
            options={ROOM_TYPES}
            placeholder="All types"
          />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={ROOM_STATUSES}
            placeholder="All statuses"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(r) => r.roomId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No rooms found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Add the first room to get started.'}
          actions={(r) => (
            <RowActions
              label={`room ${r.roomNumber} of ${r.buildingCode}`}
              onView={() => crud.openView(r)}
              onEdit={canWrite ? () => crud.openEdit(r) : undefined}
              onDelete={canWrite ? () => crud.askDelete(r) : undefined}
            />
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

      {crud.formTarget && (
        <RoomForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`Room ${crud.viewItem.roomNumber}`}
          onClose={crud.closeView}
          items={[
            { label: 'Room number', value: crud.viewItem.roomNumber },
            { label: 'Building', value: `${crud.viewItem.buildingCode} - ${crud.viewItem.buildingName}` },
            { label: 'Floor', value: String(crud.viewItem.floorNumber) },
            { label: 'Type', value: roomTypeLabel(crud.viewItem.roomType) },
            { label: 'Capacity', value: String(crud.viewItem.capacity) },
            {
              label: 'Status',
              value: <Badge tone={ROOM_STATUS_TONE[crud.viewItem.status]}>{roomStatusLabel(crud.viewItem.status)}</Badge>,
            },
            { label: 'Created', value: formatDate(crud.viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete room"
        message={`Delete room ${crud.deleteItem?.roomNumber ?? ''} of building ${crud.deleteItem?.buildingCode ?? ''}? A room that is used by assets or maintenance requests cannot be deleted.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

interface FormProps {
  item?: Room;
  onSaved: (message: string) => void;
  onClose: () => void;
}

type RoomFormValues = {
  buildingId: string; // only narrows the floor list, not sent to the API
  floorId: string;
  roomNumber: string;
  roomType: string;
  capacity: string;
  status: string;
};

function RoomForm({ item, onSaved, onClose }: FormProps) {
  const buildings = useBuildingOptions();
  const { values, bind, setValue } = useFormValues<RoomFormValues>({
    buildingId: item ? String(item.buildingId) : '',
    floorId: item ? String(item.floorId) : '',
    roomNumber: item?.roomNumber ?? '',
    roomType: item?.roomType ?? '',
    capacity: item ? String(item.capacity) : '',
    status: item?.status ?? 'AVAILABLE',
  });
  const floors = useFloorOptions(values.buildingId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      buildingId: values.buildingId ? undefined : 'Building is required',
      floorId: values.floorId ? undefined : 'Floor is required',
      roomNumber: checkText(values.roomNumber, 'Room number', { required: true, max: 20 }),
      roomType: values.roomType ? undefined : 'Room type is required',
      capacity: checkNumber(values.capacity, 'Capacity', { required: true, integer: true, min: 0, max: 9999 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: RoomRequest = {
      floorId: Number(values.floorId),
      roomNumber: values.roomNumber.trim(),
      roomType: values.roomType as RoomType,
      capacity: Number(values.capacity),
      status: values.status as RoomStatus,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item ? await roomApi.update(item.roomId, body) : await roomApi.create(body);
      onSaved(`Room ${saved.roomNumber} of ${saved.buildingCode} ${item ? 'updated' : 'created'}`);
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
      title={item ? 'Edit room' : 'Add room'}
      submitLabel={item ? 'Save changes' : 'Create room'}
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Building"
          required
          options={buildings.options}
          placeholder={buildings.loading ? 'Loading buildings...' : 'Select a building'}
          error={errors.buildingId}
          value={buildingBinding.value}
          onChange={(event) => {
            buildingBinding.onChange(event);
            setValue('floorId', ''); // the old floor belongs to another building
          }}
        />
        <SelectField
          label="Floor"
          required
          options={floors.options}
          placeholder={values.buildingId ? (floors.loading ? 'Loading floors...' : 'Select a floor') : 'Select a building first'}
          disabled={!values.buildingId}
          error={errors.floorId}
          {...bind('floorId')}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Room number" required maxLength={20} error={errors.roomNumber} {...bind('roomNumber')} />
        <SelectField label="Room type" required options={ROOM_TYPES} error={errors.roomType} {...bind('roomType')} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Capacity"
          required
          type="number"
          min={0}
          max={9999}
          step={1}
          error={errors.capacity}
          {...bind('capacity')}
        />
        <SelectField label="Status" options={ROOM_STATUSES} allowEmpty={false} error={errors.status} {...bind('status')} />
      </div>
    </FormModal>
  );
}
