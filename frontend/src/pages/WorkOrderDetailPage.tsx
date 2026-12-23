import { ArrowLeft, CheckCircle2, Pencil, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { workOrderApi } from '../api/workOrders';
import Badge from '../components/Badge';
import { ErrorState, LoadingBlock, Spinner } from '../components/States';
import { CompleteWorkOrderForm, EditWorkOrderForm } from '../components/WorkOrderForms';
import { useAuth } from '../hooks/useAuth';
import { useLoad } from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import type { WorkOrder } from '../types/workOrder';
import { cn } from '../utils/cn';
import { getErrorMessage } from '../utils/errors';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';
import {
  PRIORITY_TONE,
  REQUEST_STATUS_TONE,
  WORK_ORDER_STATUS_TONE,
  priorityLabel,
  requestStatusLabel,
  workOrderStatusLabel,
} from '../utils/options';

/** Everything about one work order: progress, work details, cost, and the maintenance request behind it. */
export default function WorkOrderDetailPage() {
  const { id } = useParams();
  const workOrderId = Number(id);
  const { canWrite, canWork } = useAuth();
  const toast = useToast();
  const [attempt, setAttempt] = useState(0);
  const { data, loading, error } = useLoad(
    () => (Number.isInteger(workOrderId) ? workOrderApi.get(workOrderId) : Promise.reject(new Error('Invalid work order'))),
    [workOrderId, attempt],
  );

  const [editOpen, setEditOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  const reload = () => setAttempt((n) => n + 1);

  function handleSaved(message: string) {
    toast.success(message);
    setEditOpen(false);
    setCompleteOpen(false);
    reload();
  }

  async function start(workOrder: WorkOrder) {
    setStarting(true);
    try {
      await workOrderApi.start(workOrder.workOrderId);
      toast.success(`Work order ${workOrder.woNumber} started`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  if (!Number.isInteger(workOrderId)) {
    return (
      <div className="card">
        <ErrorState message="This work order address is not valid." />
      </div>
    );
  }
  if (loading && !data) return <div className="card"><LoadingBlock /></div>;
  if (error) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }
  if (!data) return null;

  const open = data.status === 'PENDING' || data.status === 'IN_PROGRESS';

  return (
    <>
      <div className="mb-6">
        <Link to="/work-orders" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          All work orders
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{data.woNumber}</h1>
            <Badge tone={WORK_ORDER_STATUS_TONE[data.status]}>{workOrderStatusLabel(data.status)}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canWrite && open && (
              <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" />
                Edit
              </button>
            )}
            {canWork && data.status === 'PENDING' && (
              <button type="button" className="btn btn-secondary" onClick={() => void start(data)} disabled={starting}>
                {starting ? <Spinner /> : <Play className="h-4 w-4" />}
                Start work
              </button>
            )}
            {canWork && open && (
              <button type="button" className="btn btn-primary" onClick={() => setCompleteOpen(true)}>
                <CheckCircle2 className="h-4 w-4" />
                Complete
              </button>
            )}
          </div>
        </div>
      </div>

      <Progress status={data.status} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Work">
          <Field label="Description" wide>
            <span className="whitespace-pre-line">{data.workDescription}</span>
          </Field>
          <Field label="Technician">
            {data.technicianName} <span className="text-slate-500">({data.technicianCode})</span>
          </Field>
          <Field label="Scheduled for">{formatDate(data.scheduledDate)}</Field>
          <Field label="Completed on">{formatDate(data.completionDate)}</Field>
          <Field label="Actual cost">{data.cost === null ? '—' : formatCurrency(data.cost)}</Field>
          <Field label="Created">{formatDateTime(data.createdAt)}</Field>
          <Field label="Last updated">{formatDateTime(data.updatedAt)}</Field>
        </Section>

        <Section title="Maintenance request">
          <Field label="Request" wide>
            <span className="font-medium text-slate-900">{data.requestNo}</span> - {data.requestTitle}
          </Field>
          <Field label="Priority">
            <Badge tone={PRIORITY_TONE[data.requestPriority]}>{priorityLabel(data.requestPriority)}</Badge>
          </Field>
          <Field label="Request status">
            <Badge tone={REQUEST_STATUS_TONE[data.requestStatus]}>{requestStatusLabel(data.requestStatus)}</Badge>
          </Field>
          <Field label="Building">
            {data.buildingCode} - {data.buildingName}
          </Field>
          <Field label="Room">{data.roomNumber ?? '—'}</Field>
          <Field label="Asset" wide>
            {data.assetCode ? `${data.assetCode} - ${data.assetName}` : '—'}
          </Field>
        </Section>
      </div>

      {editOpen && <EditWorkOrderForm item={data} onSaved={handleSaved} onClose={() => setEditOpen(false)} />}
      {completeOpen && <CompleteWorkOrderForm item={data} onSaved={handleSaved} onClose={() => setCompleteOpen(false)} />}
    </>
  );
}

const STEPS = [
  { key: 'PENDING', label: 'Created' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
] as const;

/** Three-step progress bar. A cancelled work order shows a single red notice instead. */
function Progress({ status }: { status: WorkOrder['status'] }) {
  if (status === 'CANCELLED') {
    return <div className="card p-4 text-sm text-rose-700">This work order was cancelled.</div>;
  }
  const current = STEPS.findIndex((step) => step.key === status);
  return (
    <ol className="card flex items-center gap-2 p-4 sm:gap-4" aria-label="Work order progress">
      {STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step.key} className="flex flex-1 items-center gap-2 sm:gap-3">
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                done ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400',
              )}
              aria-current={index === current ? 'step' : undefined}
            >
              {index + 1}
            </span>
            <span className={cn('text-sm', done ? 'font-medium text-slate-900' : 'text-slate-400')}>{step.label}</span>
            {index < STEPS.length - 1 && (
              <span className={cn('hidden h-0.5 flex-1 rounded sm:block', index < current ? 'bg-indigo-600' : 'bg-slate-200')} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900">{children}</dd>
    </div>
  );
}
