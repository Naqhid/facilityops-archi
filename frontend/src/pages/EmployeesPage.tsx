import { Plus } from 'lucide-react';
import { useState } from 'react';
import { employeeApi } from '../api/employees';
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
import { useDepartmentOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import type { Employee, EmployeeRequest, EmployeeStatus } from '../types/employee';
import { parseSubmitError } from '../utils/errors';
import { formatDateTime } from '../utils/format';
import { EMPLOYEE_STATUS_TONE, EMPLOYEE_STATUSES, employeeStatusLabel } from '../utils/options';
import { checkText, compactErrors } from '../utils/validation';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmployeesPage() {
  const { canWrite } = useAuth();
  const departments = useDepartmentOptions();
  const list = usePagedList<Employee>(employeeApi.list, {
    defaultSort: { field: 'fullName', direction: 'asc' },
    tieBreakers: ['employeeId,asc'],
  });
  const crud = useCrudActions<Employee>({
    remove: (employee) => employeeApi.remove(employee.employeeId),
    describe: (employee) => `Employee ${employee.employeeCode}`,
    onChanged: list.reload,
  });

  const columns: Column<Employee>[] = [
    {
      key: 'employeeCode',
      header: 'Code',
      sortField: 'employeeCode',
      render: (e) => <span className="font-medium text-slate-900">{e.employeeCode}</span>,
    },
    { key: 'fullName', header: 'Name', sortField: 'fullName', render: (e) => e.fullName },
    {
      key: 'email',
      header: 'Email',
      sortField: 'email',
      className: 'hidden lg:table-cell',
      render: (e) => e.email,
    },
    {
      key: 'department',
      header: 'Department',
      sortField: 'department.name',
      className: 'hidden md:table-cell',
      render: (e) => e.departmentName,
    },
    {
      key: 'designation',
      header: 'Designation',
      sortField: 'designation',
      className: 'hidden xl:table-cell',
      render: (e) => e.designation,
    },
    {
      key: 'status',
      header: 'Status',
      sortField: 'status',
      render: (e) => <Badge tone={EMPLOYEE_STATUS_TONE[e.status]}>{employeeStatusLabel(e.status)}</Badge>,
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Employees"
        description="People who hold assets and take part in maintenance work."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={crud.openCreate}>
              <Plus className="h-4 w-4" />
              Add employee
            </button>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, code, email or designation" />
          <FilterSelect
            value={list.filters.departmentId ?? ''}
            onChange={(value) => list.updateFilters({ departmentId: value })}
            options={departments.options}
            placeholder="All departments"
          />
          <FilterSelect
            value={list.filters.status ?? ''}
            onChange={(value) => list.updateFilters({ status: value })}
            options={EMPLOYEE_STATUSES}
            placeholder="All statuses"
          />
        </div>

        <DataTable
          columns={columns}
          rows={list.data?.content ?? []}
          rowKey={(e) => e.employeeId}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          sort={list.sort}
          onSort={list.toggleSort}
          emptyTitle="No employees found"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Add the first employee to get started.'}
          actions={(e) => (
            <RowActions
              label={`employee ${e.employeeCode}`}
              onView={() => crud.openView(e)}
              onEdit={canWrite ? () => crud.openEdit(e) : undefined}
              onDelete={canWrite ? () => crud.askDelete(e) : undefined}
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
        <EmployeeForm
          item={crud.formTarget.mode === 'edit' ? crud.formTarget.item : undefined}
          onSaved={crud.handleSaved}
          onClose={crud.closeForm}
        />
      )}

      {crud.viewItem && (
        <DetailModal
          title={`Employee ${crud.viewItem.employeeCode}`}
          onClose={crud.closeView}
          items={[
            { label: 'Employee ID', value: String(crud.viewItem.employeeId) },
            { label: 'Employee code', value: crud.viewItem.employeeCode },
            { label: 'Full name', value: crud.viewItem.fullName },
            { label: 'Email', value: crud.viewItem.email },
            { label: 'Phone', value: crud.viewItem.phone },
            { label: 'Department', value: `${crud.viewItem.departmentCode} - ${crud.viewItem.departmentName}` },
            { label: 'Designation', value: crud.viewItem.designation },
            {
              label: 'Status',
              value: (
                <Badge tone={EMPLOYEE_STATUS_TONE[crud.viewItem.status]}>{employeeStatusLabel(crud.viewItem.status)}</Badge>
              ),
            },
            { label: 'Created', value: formatDateTime(crud.viewItem.createdAt) },
            { label: 'Last updated', value: formatDateTime(crud.viewItem.updatedAt) },
          ]}
        />
      )}

      <ConfirmDialog
        open={crud.deleteItem !== null}
        title="Delete employee"
        message={`Delete employee ${crud.deleteItem?.employeeCode ?? ''} - ${crud.deleteItem?.fullName ?? ''}? An employee with assignment history, maintenance requests or work orders cannot be deleted; mark them Inactive instead.`}
        loading={crud.deleting}
        onConfirm={() => void crud.confirmDelete()}
        onCancel={crud.cancelDelete}
      />
    </>
  );
}

type EmployeeFormValues = {
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: string;
  designation: string;
  status: string;
};

interface FormProps {
  item?: Employee;
  onSaved: (message: string) => void;
  onClose: () => void;
}

function EmployeeForm({ item, onSaved, onClose }: FormProps) {
  const departments = useDepartmentOptions();
  const { values, bind } = useFormValues<EmployeeFormValues>({
    employeeCode: item?.employeeCode ?? '',
    fullName: item?.fullName ?? '',
    email: item?.email ?? '',
    phone: item?.phone ?? '',
    departmentId: item ? String(item.departmentId) : '',
    designation: item?.designation ?? '',
    status: item?.status ?? 'ACTIVE',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const email = values.email.trim();
    const found = compactErrors({
      employeeCode: checkText(values.employeeCode, 'Employee code', { required: true, max: 20 }),
      fullName: checkText(values.fullName, 'Full name', { required: true, max: 150 }),
      email:
        checkText(values.email, 'Email', { required: true, max: 150 }) ??
        (EMAIL_PATTERN.test(email) ? undefined : 'Email must be a valid address'),
      phone: checkText(values.phone, 'Phone', { max: 30 }),
      departmentId: values.departmentId ? undefined : 'Department is required',
      designation: checkText(values.designation, 'Designation', { required: true, max: 100 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: EmployeeRequest = {
      employeeCode: values.employeeCode.trim(),
      fullName: values.fullName.trim(),
      email,
      phone: values.phone.trim() || undefined,
      departmentId: Number(values.departmentId),
      designation: values.designation.trim(),
      status: values.status as EmployeeStatus,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item ? await employeeApi.update(item.employeeId, body) : await employeeApi.create(body);
      onSaved(`Employee ${saved.employeeCode} ${item ? 'updated' : 'created'}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={item ? 'Edit employee' : 'Add employee'}
      submitLabel={item ? 'Save changes' : 'Create employee'}
      submitting={submitting}
      error={formError ?? (departments.error ? `Could not load departments: ${departments.error}` : null)}
      onSubmit={() => void submit()}
      onClose={onClose}
      size="lg"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Employee code" required maxLength={20} error={errors.employeeCode} hint="Unique, stored in upper case" {...bind('employeeCode')} />
        <TextField label="Full name" required maxLength={150} error={errors.fullName} {...bind('fullName')} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Email" required type="email" maxLength={150} error={errors.email} hint="Unique, stored in lower case" {...bind('email')} />
        <TextField label="Phone" type="tel" maxLength={30} error={errors.phone} {...bind('phone')} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Department"
          required
          options={departments.options}
          placeholder={departments.loading ? 'Loading departments...' : 'Select a department'}
          error={errors.departmentId}
          {...bind('departmentId')}
        />
        <TextField label="Designation" required maxLength={100} error={errors.designation} {...bind('designation')} />
      </div>
      <SelectField
        label="Status"
        options={EMPLOYEE_STATUSES}
        allowEmpty={false}
        hint="An employee who still holds assets cannot be made inactive."
        error={errors.status}
        {...bind('status')}
      />
    </FormModal>
  );
}
