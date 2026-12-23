import { Eye, Plus, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { assignmentApi } from '../api/assignments';
import Badge from '../components/Badge';
import DataTable, { type Column } from '../components/DataTable';
import DetailModal from '../components/DetailModal';
import FilterSelect from '../components/FilterSelect';
import { SelectField, TextAreaField, TextField } from '../components/FormFields';
import FormModal from '../components/FormModal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import { useAuth } from '../hooks/useAuth';
import { useFormValues } from '../hooks/useFormValues';
import { useAssetOptions, useEmployeeOptions } from '../hooks/useLookups';
import { usePagedList } from '../hooks/usePagedList';
import { useToast } from '../hooks/useToast';
import type { Assignment, AssignAssetRequest, ReturnAssetRequest } from '../types/assignment';
import type { ListQuery } from '../types/common';
import { parseSubmitError } from '../utils/errors';
import { formatDate, formatDateTime, todayIso } from '../utils/format';
import { ASSIGNMENT_STATUS_TONE, assignmentStatusLabel } from '../utils/options';
import { checkText, compactErrors } from '../utils/validation';

/** This page lists only assignments that are still active, i.e. the assets currently in use. */
const fetchActiveAssignments = (query: ListQuery) => assignmentApi.list({ ...query, status: 'ACTIVE' });

export default function AssetAssignmentsPage() {
  const { canWrite } = useAuth();
  const toast = useToast();
  const employees = useEmployeeOptions();
  const list = usePagedList<Assignment>(fetchActiveAssignments, {
    defaultSort: { field: 'assignedDate', direction: 'desc' },
    tieBreakers: ['assignmentId,desc'],
  });

  const [assignOpen, setAssignOpen] = useState(false);
  const [returnItem, setReturnItem] = useState<Assignment | null>(null);
  const [viewItem, setViewItem] = useState<Assignment | null>(null);

  function handleSaved(message: string) {
    toast.success(message);
    setAssignOpen(false);
    setReturnItem(null);
    list.reload();
  }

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
      header: 'Assigned to',
      sortField: 'employee.fullName',
      render: (a) => (
        <span>
          <span className="font-medium text-slate-900">{a.employeeName}</span>
          <span className="block text-xs text-slate-500">{a.employeeCode}</span>
        </span>
      ),
    },
    { key: 'assignedDate', header: 'Since', sortField: 'assignedDate', render: (a) => formatDate(a.assignedDate) },
    {
      key: 'notes',
      header: 'Notes',
      className: 'hidden lg:table-cell',
      render: (a) => <span className="line-clamp-2 max-w-xs">{a.notes ?? '—'}</span>,
    },
  ];

  const filtered = Object.keys(list.filters).length > 0 || list.search !== '';

  return (
    <>
      <PageHeader
        title="Asset Assignment"
        description="Assets that are currently assigned to employees. Returned assets move to Assignment History."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={() => setAssignOpen(true)}>
              <Plus className="h-4 w-4" />
              Assign asset
            </button>
          )
        }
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
          emptyTitle="No assets are currently assigned"
          emptyMessage={filtered ? 'Try different search or filter values.' : 'Assign an available asset to an employee to get started.'}
          actions={(a) => (
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                className="btn-icon"
                onClick={() => setViewItem(a)}
                title="View"
                aria-label={`View assignment of ${a.assetCode}`}
              >
                <Eye className="h-4 w-4" />
              </button>
              {canWrite && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  onClick={() => setReturnItem(a)}
                  aria-label={`Return asset ${a.assetCode}`}
                >
                  <Undo2 className="h-4 w-4" />
                  Return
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

      {assignOpen && <AssignForm onSaved={handleSaved} onClose={() => setAssignOpen(false)} />}
      {returnItem && <ReturnForm item={returnItem} onSaved={handleSaved} onClose={() => setReturnItem(null)} />}

      {viewItem && (
        <DetailModal
          title={`Assignment of ${viewItem.assetCode}`}
          onClose={() => setViewItem(null)}
          items={[
            { label: 'Asset', value: `${viewItem.assetCode} - ${viewItem.assetName}` },
            { label: 'Assigned to', value: `${viewItem.employeeCode} - ${viewItem.employeeName}` },
            { label: 'Assigned on', value: formatDate(viewItem.assignedDate) },
            {
              label: 'Status',
              value: <Badge tone={ASSIGNMENT_STATUS_TONE[viewItem.status]}>{assignmentStatusLabel(viewItem.status)}</Badge>,
            },
            { label: 'Notes', value: viewItem.notes },
            { label: 'Recorded', value: formatDateTime(viewItem.createdAt) },
          ]}
        />
      )}
    </>
  );
}

type AssignFormValues = { assetId: string; employeeId: string; assignedDate: string; notes: string };

/** Assign dialog. Only AVAILABLE assets and ACTIVE employees are offered; the server checks both again. */
function AssignForm({ onSaved, onClose }: { onSaved: (message: string) => void; onClose: () => void }) {
  const assets = useAssetOptions('AVAILABLE');
  const employees = useEmployeeOptions('ACTIVE');
  const { values, bind } = useFormValues<AssignFormValues>({
    assetId: '',
    employeeId: '',
    assignedDate: todayIso(),
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      assetId: values.assetId ? undefined : 'Select an asset',
      employeeId: values.employeeId ? undefined : 'Select an employee',
      assignedDate: values.assignedDate > todayIso() ? 'Assignment date cannot be in the future' : undefined,
      notes: checkText(values.notes, 'Notes', { max: 500 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: AssignAssetRequest = {
      assetId: Number(values.assetId),
      employeeId: Number(values.employeeId),
      assignedDate: values.assignedDate || undefined,
      notes: values.notes.trim() || undefined,
    };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = await assignmentApi.assign(body);
      onSaved(`Asset ${saved.assetCode} assigned to ${saved.employeeName}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  const loadError = assets.error ?? employees.error;

  return (
    <FormModal
      title="Assign asset"
      submitLabel="Assign asset"
      submitting={submitting}
      error={formError ?? (loadError ? `Could not load the lists: ${loadError}` : null)}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <SelectField
        label="Asset"
        required
        options={assets.options}
        placeholder={assets.loading ? 'Loading assets...' : assets.options.length === 0 ? 'No available assets' : 'Select an available asset'}
        hint="Only assets with status Available can be assigned."
        error={errors.assetId}
        {...bind('assetId')}
      />
      <SelectField
        label="Employee"
        required
        options={employees.options}
        placeholder={employees.loading ? 'Loading employees...' : 'Select an active employee'}
        error={errors.employeeId}
        {...bind('employeeId')}
      />
      <TextField label="Assignment date" type="date" max={todayIso()} error={errors.assignedDate} {...bind('assignedDate')} />
      <TextAreaField label="Notes" maxLength={500} error={errors.notes} {...bind('notes')} />
    </FormModal>
  );
}

type ReturnFormValues = { returnDate: string };

/** Return dialog. The asset becomes Available again and the assignment moves to history. */
function ReturnForm({
  item,
  onSaved,
  onClose,
}: {
  item: Assignment;
  onSaved: (message: string) => void;
  onClose: () => void;
}) {
  const { values, bind } = useFormValues<ReturnFormValues>({ returnDate: todayIso() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      returnDate:
        values.returnDate && values.returnDate < item.assignedDate
          ? `Return date cannot be before the assignment date (${formatDate(item.assignedDate)})`
          : values.returnDate > todayIso()
            ? 'Return date cannot be in the future'
            : undefined,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body: ReturnAssetRequest = { returnDate: values.returnDate || undefined };
    setSubmitting(true);
    setFormError(null);
    try {
      await assignmentApi.returnAsset(item.assignmentId, body);
      onSaved(`Asset ${item.assetCode} returned by ${item.employeeName}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title="Return asset"
      submitLabel="Return asset"
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
      size="sm"
    >
      <p className="text-sm text-slate-600">
        <strong className="font-medium text-slate-900">{item.assetCode}</strong> ({item.assetName}) is assigned to{' '}
        <strong className="font-medium text-slate-900">{item.employeeName}</strong> since {formatDate(item.assignedDate)}.
        It will become Available again.
      </p>
      <TextField
        label="Return date"
        type="date"
        min={item.assignedDate}
        max={todayIso()}
        error={errors.returnDate}
        {...bind('returnDate')}
      />
    </FormModal>
  );
}
