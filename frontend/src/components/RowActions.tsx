import { Eye, Pencil, Trash2 } from 'lucide-react';

interface Props {
  onView: () => void;
  /** Omit onEdit / onDelete (for read-only users) to hide those buttons. */
  onEdit?: () => void;
  onDelete?: () => void;
  label: string;
}

export default function RowActions({ onView, onEdit, onDelete, label }: Props) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button type="button" className="btn-icon" onClick={onView} title="View" aria-label={`View ${label}`}>
        <Eye className="h-4 w-4" />
      </button>
      {onEdit && (
        <button type="button" className="btn-icon" onClick={onEdit} title="Edit" aria-label={`Edit ${label}`}>
          <Pencil className="h-4 w-4" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          className="btn-icon hover:bg-rose-50 hover:text-rose-600"
          onClick={onDelete}
          title="Delete"
          aria-label={`Delete ${label}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
