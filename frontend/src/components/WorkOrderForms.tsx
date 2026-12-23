import { useState } from 'react';
import { workOrderApi } from '../api/workOrders';
import { SelectField, TextAreaField, TextField } from './FormFields';
import FormModal from './FormModal';
import { useFormValues } from '../hooks/useFormValues';
import { useEmployeeOptions, useOpenRequestOptions } from '../hooks/useLookups';
import type { MaintenanceRequest } from '../types/maintenance';
import type { WorkOrder } from '../types/workOrder';
import { parseSubmitError } from '../utils/errors';
import { formatCurrency, formatDate } from '../utils/format';
import { checkNumber, checkText, compactErrors } from '../utils/validation';

/**
 * The three work order dialogs, shared by the Maintenance Requests page, the Work Orders list and the
 * Work Order details page. Each calls onSaved(message) after the server accepted the change.
 */

interface BaseProps {
  onSaved: (message: string) => void;
  onClose: () => void;
}

// ----- Create (convert a request into a work order) -------------------------------------------------

type CreateValues = { requestId: string; assignedToId: string; workDescription: string; scheduledDate: string };

/**
 * Converts an OPEN request into a work order (CREATE_WORK_ORDER on the server).
 * Pass `request` to fix the request (from the Maintenance Requests page); otherwise the user picks one.
 */
export function CreateWorkOrderForm({ request, onSaved, onClose }: BaseProps & { request?: MaintenanceRequest }) {
  const openRequests = useOpenRequestOptions();
  const technicians = useEmployeeOptions('ACTIVE');
  const { values, bind } = useFormValues<CreateValues>({
    requestId: request ? String(request.requestId) : '',
    assignedToId: '',
    workDescription: request?.title ?? '',
    scheduledDate: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      requestId: values.requestId ? undefined : 'Select a maintenance request',
      assignedToId: values.assignedToId ? undefined : 'Select a technician',
      workDescription: checkText(values.workDescription, 'Work description', { required: true, max: 2000 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const saved = await workOrderApi.create({
        requestId: Number(values.requestId),
        assignedToId: Number(values.assignedToId),
        workDescription: values.workDescription.trim(),
        scheduledDate: values.scheduledDate || undefined,
      });
      onSaved(`Work order ${saved.woNumber} created for request ${saved.requestNo}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  const loadError = openRequests.error ?? technicians.error;

  return (
    <FormModal
      title="Create work order"
      submitLabel="Create work order"
      submitting={submitting}
      error={formError ?? (loadError ? `Could not load the lists: ${loadError}` : null)}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      {request ? (
        <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          <span className="font-medium text-slate-900">{request.requestNo}</span> - {request.title}
          <span className="block text-xs text-slate-500">
            {request.buildingCode}
            {request.roomNumber ? `, room ${request.roomNumber}` : ''}
            {request.assetCode ? `, asset ${request.assetCode}` : ''}
          </span>
        </div>
      ) : (
        <SelectField
          label="Maintenance request"
          required
          options={openRequests.options}
          placeholder={
            openRequests.loading
              ? 'Loading requests...'
              : openRequests.options.length === 0
                ? 'No open requests'
                : 'Select an open request'
          }
          hint="Only OPEN requests without a work order can be converted."
          error={errors.requestId}
          {...bind('requestId')}
        />
      )}
      <SelectField
        label="Technician"
        required
        options={technicians.options}
        placeholder={technicians.loading ? 'Loading employees...' : 'Select an active employee'}
        error={errors.assignedToId}
        {...bind('assignedToId')}
      />
      <TextAreaField
        label="Work description"
        required
        rows={4}
        maxLength={2000}
        error={errors.workDescription}
        {...bind('workDescription')}
      />
      <TextField label="Scheduled date" type="date" error={errors.scheduledDate} {...bind('scheduledDate')} />
    </FormModal>
  );
}

// ----- Edit ------------------------------------------------------------------------------------------

type EditValues = { assignedToId: string; workDescription: string; scheduledDate: string };

/** Changes the technician, description or planned date of a PENDING or IN_PROGRESS work order. */
export function EditWorkOrderForm({ item, onSaved, onClose }: BaseProps & { item: WorkOrder }) {
  const technicians = useEmployeeOptions('ACTIVE');
  const { values, bind } = useFormValues<EditValues>({
    assignedToId: String(item.assignedToId),
    workDescription: item.workDescription,
    scheduledDate: item.scheduledDate ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // The current technician may have become inactive; keep them selectable so the form still shows them.
  const options = technicians.options.some((o) => o.value === String(item.assignedToId))
    ? technicians.options
    : [{ value: String(item.assignedToId), label: `${item.technicianCode} - ${item.technicianName}` }, ...technicians.options];

  async function submit() {
    const found = compactErrors({
      assignedToId: values.assignedToId ? undefined : 'Select a technician',
      workDescription: checkText(values.workDescription, 'Work description', { required: true, max: 2000 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await workOrderApi.update(item.workOrderId, {
        assignedToId: Number(values.assignedToId),
        workDescription: values.workDescription.trim(),
        scheduledDate: values.scheduledDate || undefined,
      });
      onSaved(`Work order ${item.woNumber} updated`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={`Edit work order ${item.woNumber}`}
      submitLabel="Save changes"
      submitting={submitting}
      error={formError ?? (technicians.error ? `Could not load employees: ${technicians.error}` : null)}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <SelectField
        label="Technician"
        required
        options={options}
        allowEmpty={false}
        error={errors.assignedToId}
        {...bind('assignedToId')}
      />
      <TextAreaField
        label="Work description"
        required
        rows={4}
        maxLength={2000}
        error={errors.workDescription}
        {...bind('workDescription')}
      />
      <TextField label="Scheduled date" type="date" error={errors.scheduledDate} {...bind('scheduledDate')} />
    </FormModal>
  );
}

// ----- Complete --------------------------------------------------------------------------------------

type CompleteValues = { cost: string };

/** Completes a work order with its actual cost (COMPLETE_WORK_ORDER on the server). */
export function CompleteWorkOrderForm({ item, onSaved, onClose }: BaseProps & { item: WorkOrder }) {
  const { values, bind } = useFormValues<CompleteValues>({ cost: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = compactErrors({
      cost: checkNumber(values.cost, 'Actual cost', { required: true, min: 0, max: 9999999999.99, decimals: 2 }),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await workOrderApi.complete(item.workOrderId, { cost: Number(values.cost) });
      onSaved(`Work order ${item.woNumber} completed at a cost of ${formatCurrency(Number(values.cost))}`);
    } catch (error) {
      const parsed = parseSubmitError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      title={`Complete work order ${item.woNumber}`}
      submitLabel="Complete work order"
      submitting={submitting}
      error={formError}
      onSubmit={() => void submit()}
      onClose={onClose}
      size="sm"
    >
      <p className="text-sm text-slate-600">
        This marks the work order completed today, resolves request{' '}
        <strong className="font-medium text-slate-900">{item.requestNo}</strong>
        {item.assetCode ? (
          <>
            {' '}
            and makes asset <strong className="font-medium text-slate-900">{item.assetCode}</strong> available again
          </>
        ) : null}
        . Scheduled: {formatDate(item.scheduledDate)}.
      </p>
      <TextField
        label="Actual cost"
        required
        type="number"
        min={0}
        step="0.01"
        error={errors.cost}
        {...bind('cost')}
      />
    </FormModal>
  );
}
