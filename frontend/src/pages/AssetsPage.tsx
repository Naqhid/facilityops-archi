import { Plus } from 'lucide-react';
import { useState } from 'react';
import { assetApi } from '../api/assets';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import FilterSelect from '../components/FilterSelect';
import { SelectField, TextAreaField, TextField } from '../components/FormFields';
import FormModal from '../components/FormModal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import RowActions from '../components/RowActions';
import SearchInput from '../components/SearchInput';
import { useAuth } from '../hooks/useAuth';
import { useCrudActions } from '../hooks/useCrudActions';
import { useFormValues } from '../hooks/useFormValues';
import { useBuildingOptions, useRoomOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import type { Asset, AssetCategory, AssetCreateRequest, AssetStatus, AssetUpdateRequest } from '../types/asset';
import type { Option } from '../types/common';
import { parseSubmitError } from '../utils/errors';
import { formatCurrency, formatDate, formatDateTime, todayIso } from '../utils/format';
import {
  ASSET_CATEGORIES,
  ASSET_STATUS_TONE,
  ASSET_STATUSES,
  assetCategoryLabel,
  assetStatusLabel,
} from '../utils/options';
import { checkNumber, checkText, compactErrors } from '../utils/validation';

/** Statuses a user may pick by hand. ASSIGNED and UNDER_MAINTENANCE are set by assignments and work orders. */
const MANUAL_STATUSES: Option[] = ASSET_STATUSES.filter((s) => s.value === 'AVAILABLE' || s.value === 'RETIRED');

function locationOf(asset: Asset): string {
  return asset.roomNumber ? `Room ${asset.roomNumber}, floor ${asset.floorNumber}` : 'Building level';
}

export default function AssetsPage() {
  const { canWrite } = useAuth();
  const list = usePagedList<Asset>(assetApi.list, {
    defaultSort: { field: 'assetCode', direction: 'asc' },
    tieBreakers: ['assetId,asc'],
  });
  const crud = useCrudActions<Asset>({
    remove: (asset) => assetApi.remove(asset.assetId),
    describe: (asset) => `Asset ${asset.assetCode}`,
    onChanged: list.reload,
  });

  const buildings = useBuildingOptions();
  const buildingFilter = list.filters.buildingId ?? '';
  const rooms = useRoomOptions(buildingFilter);

  const columns: Column<Asset>[] = [
    {
      key: 'assetCode',
      header: 'Code',
      sortField: 'assetCode',
      render: (a) => <span className="font-medium text-slate-900">{a.assetCode}</span>,
    },
    { key: 'name', header: 'Name', sortField: 'name', render: (a) => a.name },
    {
      key: 'category',
      header: 'Category',
      sortField: 'category',
      className: 'hidden md:table-cell',
      render: (a) => assetCategoryLabel(a.category),
    },
    {
      key: 'location',
      header: 'Location',
      sortField: 'building.buildingCode',
      className: 'hidden lg:table-cell',
      render: (a) => (
        <span>
          <span className="font-medium text-slate-900">{a.buildingCode}</span>
          <span className="block text-xs text-slate-500">{locationOf(a)}</span>
        </span>
      ),
    },
    {
      key: 'cost',
      header: 'Cost',
      sortField: 'cost',
      className: 'hidden xl:table-cell text-right',
      render: (a) => formatCurrency(a.cost),
    },
    {
      key: 'status',
      header: 'Status',
      sortField: 'status',
      render: (a) => <Badge tone={ASSET_STATUS_TONE[a.status]}>{assetStatusLabel(a.status)}</Badge>,
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Assets"
        description="The asset register: equipment and furniture with their location and status."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add asset
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by code, name or description" />
          <FilterSelect
            value={buildingFilter}
            onChange={(value) => list.updateFilters({ buildingId: value, roomId: '' })}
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
            value={list.filters.category ?? ''}
            onChange={(value) => list.updateFilters({ category: value })}
            options={ASSET_CATEGORIES}
            placeholder="All categories"
          />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={ASSET_STATUSES}
            placeholder="All statuses"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(a) => a.assetId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No assets found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Add the first asset to get started.'}
          actions={(a) => (
            <RowActions
              label={`asset ${a.assetCode}`}
              onView={() => crud.openView(a)}
              onEdit={canWrite ? () => crud.openEdit(a) : undefined}
              onDelete={canWrite ? () => crud.askDelete(a) : undefined}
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
        <AssetForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`Asset ${crud.viewItem.assetCode}`}
          onClose={crud.closeView}
          items={[
            { label: 'Asset code', value: crud.viewItem.assetCode },
            { label: 'Name', value: crud.viewItem.name },
            { label: 'Category', value: assetCategoryLabel(crud.viewItem.category) },
            {
              label: 'Status',
              value: <Badge tone={ASSET_STATUS_TONE[crud.viewItem.status]}>{assetStatusLabel(crud.viewItem.status)}</Badge>,
            },
            { label: 'Building', value: `${crud.viewItem.buildingCode} - ${crud.viewItem.buildingName}` },
            { label: 'Room', value: locationOf(crud.viewItem) },
            { label: 'Purchase date', value: formatDate(crud.viewItem.purchaseDate) },
            { label: 'Purchase cost', value: formatCurrency(crud.viewItem.cost) },
            { label: 'Description', value: crud.viewItem.description },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete asset"
        message={`Delete asset ${crud.deleteItem?.assetCode ?? ''} - ${crud.deleteItem?.name ?? ''}? An asset with assignment history or maintenance requests cannot be deleted.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

// Dropdown-backed fields are plain strings here and converted when the request body is built.
type AssetFormValues = {
  assetCode: string;
  name: string;
  category: string;
  description: string;
  purchaseDate: string;
  cost: string;
  buildingId: string;
  roomId: string;
  status: string;
};

interface FormProps {
  item?: Asset;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function AssetForm({ item, onSaved, onClose }: FormProps) {
  const buildings = useBuildingOptions();
  const { values, bind, setValue } = useFormValues<AssetFormValues>({
    assetCode: item?.assetCode ?? '',
    name: item?.name ?? '',
    category: item?.category ?? '',
    description: item?.description ?? '',
    purchaseDate: item?.purchaseDate ?? '',
    cost: item ? String(item.cost) : '',
    buildingId: item ? String(item.buildingId) : '',
    roomId: item?.roomId != null ? String(item.roomId) : '',
    status: item?.status ?? '',
  });
  const rooms = useRoomOptions(values.buildingId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Status can be changed by hand only between AVAILABLE and RETIRED (backend rule).
  const statusEditable = item !== undefined && (item.status === 'AVAILABLE' || item.status === 'RETIRED');

  async function submit() {
    const found = compactErrors({
      assetCode: checkText(values.assetCode, 'Asset code', { required: true, max: 30 }),
      name: checkText(values.name, 'Name', { required: true, max: 150 }),
      category: values.category ? undefined : 'Category is required',
      description: checkText(values.description, 'Description', { max: 1000 }),
      purchaseDate: values.purchaseDate > todayIso() ? 'Purchase date cannot be in the future' : undefined,
      cost: checkNumber(values.cost, 'Cost', { required: true, min: 0, max: 9999999999.99, decimals: 2 }),
      buildingId: values.buildingId ? undefined : 'Building is required',
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const createBody: AssetCreateRequest = {
      assetCode: values.assetCode.trim(),
      name: values.name.trim(),
      category: values.category as AssetCategory,
      description: values.description.trim() || undefined,
      purchaseDate: values.purchaseDate || undefined,
      cost: Number(values.cost),
      buildingId: Number(values.buildingId),
      roomId: values.roomId ? Number(values.roomId) : undefined,
    };

    setSubmitting(true);
    setFormError(null);
    try {
      let saved: Asset;
      if (item) {
        const updateBody: AssetUpdateRequest = {
          ...createBody,
          status: statusEditable ? (values.status as AssetStatus) : undefined,
        };
        saved = await assetApi.update(item.assetId, updateBody);
      } else {
        saved = await assetApi.create(createBody);
      }
      onSaved(`Asset ${saved.assetCode} ${item ? 'updated' : 'created'}`);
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
      title={item ? 'Edit asset' : 'Add asset'}
      submitLabel={item ? 'Save changes' : 'Create asset'}
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
      size="lg"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Asset code" required maxLength={30} error={errors.assetCode} hint="Unique, stored in upper case" {...bind('assetCode')} />
        <TextField label="Name" required maxLength={150} error={errors.name} {...bind('name')} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField label="Category" required options={ASSET_CATEGORIES} error={errors.category} {...bind('category')} />
        <TextField
          label="Purchase cost"
          required
          type="number"
          min={0}
          step="0.01"
          error={errors.cost}
          {...bind('cost')}
        />
      </div>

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
            setValue('roomId', ''); // the old room belongs to another building
          }}
        />
        <SelectField
          label="Room"
          options={rooms.options}
          placeholder={values.buildingId ? (rooms.loading ? 'Loading rooms...' : 'No room (building level)') : 'Select a building first'}
          disabled={!values.buildingId}
          hint="Optional. The room must belong to the selected building."
          error={errors.roomId}
          {...bind('roomId')}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Purchase date" type="date" max={todayIso()} error={errors.purchaseDate} {...bind('purchaseDate')} />
        {item &&
          (statusEditable ? (
            <SelectField
              label="Status"
              options={MANUAL_STATUSES}
              allowEmpty={false}
              hint="Assigned and under-maintenance statuses are set automatically."
              error={errors.status}
              {...bind('status')}
            />
          ) : (
            <div>
              <span className="label">Status</span>
              <div className="pt-1">
                <Badge tone={ASSET_STATUS_TONE[item.status]}>{assetStatusLabel(item.status)}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Set automatically by assignments and work orders; it cannot be changed here.
              </p>
            </div>
          ))}
      </div>

      <TextAreaField label="Description" maxLength={1000} error={errors.description} {...bind('description')} />
    </FormModal>
  );
}
