import { Plus } from 'lucide-react';
import { useState } from 'react';
import { buildingApi } from '../api/buildings';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import { TextAreaField, TextField } from '../components/FormFields';
import FormModal from '../components/FormModal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import RowActions from '../components/RowActions';
import SearchInput from '../components/SearchInput';
import { useAuth } from '../hooks/useAuth';
import { useCrudActions } from '../hooks/useCrudActions';
import { useFormValues } from '../hooks/useFormValues';
import { usePagedList } from '../hooks/usePagedList';
import type { Building, BuildingRequest } from '../types/building';
import { parseSubmitError } from '../utils/errors';
import { formatDate, formatDateTime } from '../utils/format';
import { checkText, compactErrors } from '../utils/validation';

export default function BuildingsPage() {
  const { canWrite } = useAuth();
  const list = usePagedList<Building>(buildingApi.list, {
    defaultSort: { field: 'name', direction: 'asc' },
    tieBreakers: ['buildingId,asc'],
  });
  const crud = useCrudActions<Building>({
    remove: (building) => buildingApi.remove(building.buildingId),
    describe: (building) => `Building ${building.buildingCode}`,
    onChanged: list.reload,
  });

  const columns: Column<Building>[] = [
    {
      key: 'buildingCode',
      header: 'Code',
      sortField: 'buildingCode',
      render: (b) => <span className="font-medium text-slate-900">{b.buildingCode}</span>,
    },
    { key: 'name', header: 'Name', sortField: 'name', render: (b) => b.name },
    {
      key: 'address',
      header: 'Address',
      sortField: 'address',
      className: 'hidden md:table-cell',
      render: (b) => <span className="line-clamp-2 max-w-sm">{b.address}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortField: 'createdAt',
      className: 'hidden lg:table-cell',
      render: (b) => formatDate(b.createdAt),
    },
  ];

  return (
    <>
      <PageHeader
        title="Buildings"
        description="Sites and buildings that contain floors, rooms and assets."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add building
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by code, name or address" />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(b) => b.buildingId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No buildings found"
          emptyMessage={list.search ? 'Try a different search.' : 'Add the first building to get started.'}
          actions={(b) => (
            <RowActions
              label={`building ${b.buildingCode}`}
              onView={() => crud.openView(b)}
              onEdit={canWrite ? () => crud.openEdit(b) : undefined}
              onDelete={canWrite ? () => crud.askDelete(b) : undefined}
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
        <BuildingForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`Building ${crud.viewItem.buildingCode}`}
          onClose={crud.closeView}
          items={[
            { label: 'Code', value: crud.viewItem.buildingCode },
            { label: 'Name', value: crud.viewItem.name },
            { label: 'Address', value: crud.viewItem.address },
            { label: 'Description', value: crud.viewItem.description },
            { label: 'Created', value: formatDateTime(crud.viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete building"
        message={`Delete building "${crud.deleteItem?.buildingCode ?? ''} - ${crud.deleteItem?.name ?? ''}"? A building that still has floors, assets or maintenance requests cannot be deleted.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

interface FormProps {
  item?: Building;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function BuildingForm({ item, onSaved, onClose }: FormProps) {
  const { values, bind } = useFormValues({
    buildingCode: item?.buildingCode ?? '',
    name: item?.name ?? '',
    address: item?.address ?? '',
    description: item?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      buildingCode: checkText(values.buildingCode, 'Building code', { required: true, max: 20 }),
      name: checkText(values.name, 'Name', { required: true, max: 150 }),
      address: checkText(values.address, 'Address', { required: true, max: 300 }),
      description: checkText(values.description, 'Description', { max: 1000 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: BuildingRequest = {
      buildingCode: values.buildingCode.trim(),
      name: values.name.trim(),
      address: values.address.trim(),
      description: values.description.trim() || undefined,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item ? await buildingApi.update(item.buildingId, body) : await buildingApi.create(body);
      onSaved(`Building ${saved.buildingCode} ${item ? 'updated' : 'created'}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={item ? 'Edit building' : 'Add building'}
      submitLabel={item ? 'Save changes' : 'Create building'}
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Building code" required maxLength={20} error={errors.buildingCode} hint="Stored in upper case, for example HQ" {...bind('buildingCode')} />
        <TextField label="Name" required maxLength={150} error={errors.name} {...bind('name')} />
      </div>
      <TextAreaField label="Address" required maxLength={300} error={errors.address} {...bind('address')} />
      <TextAreaField label="Description" maxLength={1000} error={errors.description} {...bind('description')} />
    </FormModal>
  );
}
