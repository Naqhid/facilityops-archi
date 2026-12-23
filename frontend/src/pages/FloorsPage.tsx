import { Plus } from 'lucide-react';
import { useState } from 'react';
import { floorApi } from '../api/floors';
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
import { useBuildingOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import type { Floor, FloorRequest } from '../types/floor';
import { parseSubmitError } from '../utils/errors';
import { formatDate, formatDateTime } from '../utils/format';
import { checkNumber, checkText, compactErrors } from '../utils/validation';

const floorLabel = (floorNumber: number): string => (floorNumber === 0 ? 'Ground floor (0)' : `Floor ${floorNumber}`);

export default function FloorsPage() {
  const { canWrite } = useAuth();
  const buildings = useBuildingOptions();
  const list = usePagedList<Floor>(floorApi.list, {
    defaultSort: { field: 'building.buildingCode', direction: 'asc' },
    tieBreakers: ['floorNumber,asc', 'floorId,asc'],
  });
  const crud = useCrudActions<Floor>({
    remove: (floor) => floorApi.remove(floor.floorId),
    describe: (floor) => `${floorLabel(floor.floorNumber)} of ${floor.buildingCode}`,
    onChanged: list.reload,
  });

  const columns: Column<Floor>[] = [
    {
      key: 'building',
      header: 'Building',
      sortField: 'building.buildingCode',
      render: (f) => (
        <span>
          <span className="font-medium text-slate-900">{f.buildingCode}</span>
          <span className="text-slate-500"> - {f.buildingName}</span>
        </span>
      ),
    },
    { key: 'floorNumber', header: 'Floor', sortField: 'floorNumber', render: (f) => floorLabel(f.floorNumber) },
    {
      key: 'description',
      header: 'Description',
      sortField: 'description',
      className: 'hidden md:table-cell',
      render: (f) => <span className="line-clamp-2 max-w-md">{f.description ?? '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortField: 'createdAt',
      className: 'hidden lg:table-cell',
      render: (f) => formatDate(f.createdAt),
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Floors"
        description="Floors of each building. Floor numbers are unique within a building."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add floor
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search floors" />
          <FilterSelect
            value={list.filters.buildingId ?? ''}
            onChange={(value) => list.updateFilters({ buildingId: value })}
            options={buildings.options}
            placeholder="All buildings"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(f) => f.floorId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No floors found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Add the first floor to get started.'}
          actions={(f) => (
            <RowActions
              label={`${floorLabel(f.floorNumber)} of ${f.buildingCode}`}
              onView={() => crud.openView(f)}
              onEdit={canWrite ? () => crud.openEdit(f) : undefined}
              onDelete={canWrite ? () => crud.askDelete(f) : undefined}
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
        <FloorForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`${floorLabel(crud.viewItem.floorNumber)} - ${crud.viewItem.buildingCode}`}
          onClose={crud.closeView}
          items={[
            { label: 'Building', value: `${crud.viewItem.buildingCode} - ${crud.viewItem.buildingName}` },
            { label: 'Floor number', value: String(crud.viewItem.floorNumber) },
            { label: 'Description', value: crud.viewItem.description },
            { label: 'Created', value: formatDateTime(crud.viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete floor"
        message={`Delete ${crud.deleteItem ? floorLabel(crud.deleteItem.floorNumber) : ''} of building ${crud.deleteItem?.buildingCode ?? ''}? A floor that still has rooms cannot be deleted.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

interface FormProps {
  item?: Floor;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function FloorForm({ item, onSaved, onClose }: FormProps) {
  const buildings = useBuildingOptions();
  const { values, bind } = useFormValues({
    buildingId: item ? String(item.buildingId) : '',
    floorNumber: item ? String(item.floorNumber) : '',
    description: item?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      buildingId: values.buildingId ? undefined : 'Building is required',
      floorNumber: checkNumber(values.floorNumber, 'Floor number', { required: true, integer: true, min: -10, max: 200 }),
      description: checkText(values.description, 'Description', { max: 300 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: FloorRequest = {
      buildingId: Number(values.buildingId),
      floorNumber: Number(values.floorNumber),
      description: values.description.trim() || undefined,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item ? await floorApi.update(item.floorId, body) : await floorApi.create(body);
      onSaved(`${floorLabel(saved.floorNumber)} of ${saved.buildingCode} ${item ? 'updated' : 'created'}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={item ? 'Edit floor' : 'Add floor'}
      submitLabel={item ? 'Save changes' : 'Create floor'}
      submitting={submitting}
      error={formError ?? (buildings.error ? `Could not load buildings: ${buildings.error}` : null)}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <SelectField
        label="Building"
        required
        options={buildings.options}
        placeholder={buildings.loading ? 'Loading buildings...' : 'Select a building'}
        error={errors.buildingId}
        {...bind('buildingId')}
      />
      <TextField
        label="Floor number"
        required
        type="number"
        step={1}
        min={-10}
        max={200}
        hint="0 is the ground floor, negative numbers are basements"
        error={errors.floorNumber}
        {...bind('floorNumber')}
      />
      <TextAreaField label="Description" maxLength={300} error={errors.description} {...bind('description')} />
    </FormModal>
  );
}
