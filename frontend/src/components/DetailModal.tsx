import type { ReactNode } from 'react';
import Modal from './Modal';

export interface DetailItem {
  label: string;
  value: ReactNode;
}

/** Read-only view of one record as label / value rows. */
export default function DetailModal({
  title,
  items,
  onClose,
  footer,
}: {
  title: string;
  items: DetailItem[];
  onClose: () => void;
  footer?: ReactNode;
}) {
  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      footer={
        footer ?? (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{item.label}</dt>
            <dd className="mt-1 break-words text-sm text-slate-900">{item.value || '—'}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
