import { AlertCircle } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import Modal from './Modal';
import { Spinner } from './States';

interface Props {
  title: string;
  submitLabel: string;
  submitting: boolean;
  /** General error from the server (for example a 409 conflict), shown above the fields. */
  error?: string | null;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

/** Modal wrapper for add / edit forms: error banner, Cancel and Save buttons, submit on Enter. */
export default function FormModal({ title, submitLabel, submitting, error, onSubmit, onClose, children, size }: Props) {
  const formId = useId();

  return (
    <Modal
      open
      title={title}
      onClose={submitting ? () => undefined : onClose}
      size={size}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={submitting}>
            {submitting && <Spinner />}
            {submitLabel}
          </button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {children}
      </form>
    </Modal>
  );
}
