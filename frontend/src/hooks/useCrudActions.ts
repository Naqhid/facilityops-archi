import { useCallback, useState } from 'react';
import type { FormTarget } from '../types/common';
import { getErrorMessage } from '../utils/errors';
import { useToast } from './useToast';

interface Options<T> {
  /** Calls the DELETE endpoint for the item. */
  remove: (item: T) => Promise<void>;
  /** Human-readable name used in the success toast, for example "Department Finance". */
  describe: (item: T) => string;
  /** Refreshes the list after a change. */
  onChanged: () => void;
}

/** State for the add / edit modal, the view modal and the delete confirmation of a master page. */
export function useCrudActions<T>({ remove, describe, onChanged }: Options<T>) {
  const toast = useToast();
  const [formTarget, setFormTarget] = useState<FormTarget<T>>(null);
  const [viewItem, setViewItem] = useState<T | null>(null);
  const [deleteItem, setDeleteItem] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const closeForm = useCallback(() => setFormTarget(null), []);

  /** Called by a form after a successful save. */
  const handleSaved = useCallback(
    (message: string) => {
      toast.success(message);
      setFormTarget(null);
      onChanged();
    },
    [toast, onChanged],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await remove(deleteItem);
      toast.success(`${describe(deleteItem)} deleted`);
      onChanged();
    } catch (error) {
      // Conflicts (409) explain what still depends on the record.
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
      setDeleteItem(null);
    }
  }, [deleteItem, remove, describe, onChanged, toast]);

  return {
    formTarget,
    openCreate: () => setFormTarget({ mode: 'create' }),
    openEdit: (item: T) => setFormTarget({ mode: 'edit', item }),
    closeForm,
    handleSaved,
    viewItem,
    openView: (item: T) => setViewItem(item),
    closeView: () => setViewItem(null),
    deleteItem,
    askDelete: (item: T) => setDeleteItem(item),
    cancelDelete: () => setDeleteItem(null),
    confirmDelete,
    deleting,
  };
}
