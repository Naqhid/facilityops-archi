import { Plus } from 'lucide-react';
import { useState } from 'react';
import { departmentApi } from '../api/departments';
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
import type { Department, DepartmentRequest } from '../types/department';
import { parseSubmitError } from '../utils/errors';
import { formatDate, formatDateTime } from '../utils/format';
import { checkText, compactErrors } from '../utils/validation';

export default function DepartmentsPage() {
  const { canWrite } = useAuth();
  const list = usePagedList<Department>(departmentApi.list, {
    defaultSort: { field: 'name', direction: 'asc' },
    tieBreakers: ['departmentId,asc'],
  });
  const crud = useCrudActions<Department>({
    remove: (department) => departmentApi.remove(department.departmentId),
    describe: (department) => `Department ${department.name}`,
    onChanged: list.reload,
  });

  const columns: Column<Department>[] = [
    {
      key: 'deptCode',
      header: 'Code',
      sortField: 'deptCode',
      render: (d) => <span className="font-medium text-slate-900">{d.deptCode}</span>,
    },
    { key: 'name', header: 'Name', sortField: 'name', render: (d) => d.name },
    {
      key: 'description',
      header: 'Description',
      className: 'hidden md:table-cell',
      render: (d) => <span className="line-clamp-2 max-w-md">{d.description ?? '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortField: 'createdAt',
      className: 'hidden lg:table-cell',
      render: (d) => formatDate(d.createdAt),
    },
  ];

  return (
    <>
      <PageHeader
        title="Departments"
        description="Organizational units that employees belong to."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add department
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by code or name" />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(d) => d.departmentId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No departments found"
          emptyMessage={list.search ? 'Try a different search.' : 'Add the first department to get started.'}
          actions={(d) => (
            <RowActions
              label={`department ${d.name}`}
              onView={() => crud.openView(d)}
              onEdit={canWrite ? () => crud.openEdit(d) : undefined}
              onDelete={canWrite ? () => crud.askDelete(d) : undefined}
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
        <DepartmentForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`Department ${crud.viewItem.deptCode}`}
          onClose={crud.closeView}
          items={[
            { label: 'Code', value: crud.viewItem.deptCode },
            { label: 'Name', value: crud.viewItem.name },
            { label: 'Description', value: crud.viewItem.description },
            { label: 'Created', value: formatDateTime(crud.viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete department"
        message={`Delete department "${crud.deleteItem?.name ?? ''}"? This cannot be undone.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

interface FormProps {
  item?: Department;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function DepartmentForm({ item, onSaved, onClose }: FormProps) {
  const { values, bind } = useFormValues({
    deptCode: item?.deptCode ?? '',
    name: item?.name ?? '',
    description: item?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      deptCode: checkText(values.deptCode, 'Department code', { required: true, max: 20 }),
      name: checkText(values.name, 'Name', { required: true, max: 100 }),
      description: checkText(values.description, 'Description', { max: 500 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: DepartmentRequest = {
      deptCode: values.deptCode.trim(),
      name: values.name.trim(),
      description: values.description.trim() || undefined,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item ? await departmentApi.update(item.departmentId, body) : await departmentApi.create(body);
      onSaved(`Department ${saved.name} ${item ? 'updated' : 'created'}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={item ? 'Edit department' : 'Add department'}
      submitLabel={item ? 'Save changes' : 'Create department'}
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <TextField label="Department code" required maxLength={20} error={errors.deptCode} hint="Stored in upper case, for example FIN" {...bind('deptCode')} />
      <TextField label="Name" required maxLength={100} error={errors.name} {...bind('name')} />
      <TextAreaField label="Description" maxLength={500} error={errors.description} {...bind('description')} />
    </FormModal>
  );
}
