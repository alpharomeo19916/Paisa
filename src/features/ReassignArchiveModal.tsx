import { useState, useEffect } from 'react';
import { SheetModal } from '../components/SheetModal';
import { Button } from '../components/Button';
import { Select } from '../components/Input';

interface OptionItem {
  id: string;
  label: string;
}

interface ReassignArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: 'account' | 'category';
  entityName: string;
  usageCount: number;
  replacementOptions: OptionItem[];
  onArchive: () => Promise<void>;
  onReassignAndDelete: (targetId: string) => Promise<void>;
}

export function ReassignArchiveModal({
  isOpen,
  onClose,
  entityType,
  entityName,
  usageCount,
  replacementOptions,
  onArchive,
  onReassignAndDelete,
}: ReassignArchiveModalProps) {
  const [targetId, setTargetId] = useState(replacementOptions[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTargetId(replacementOptions[0]?.id ?? '');
  }, [replacementOptions, isOpen]);

  const handleArchive = async () => {
    setBusy(true);
    await onArchive();
    setBusy(false);
    onClose();
  };

  const handleReassign = async () => {
    if (!targetId) return;
    setBusy(true);
    await onReassignAndDelete(targetId);
    setBusy(false);
    onClose();
  };

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={`${entityName} is currently in use`}
      subtitle={`Used in ${usageCount} ${usageCount === 1 ? 'record' : 'records'}`}
    >
      <div className="space-y-5">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          Because past transactions reference this {entityType}, you can either archive it (keeps
          all historical totals accurate while hiding it from new entries) or reassign its records
          before deleting.
        </p>

        <div className="rounded-xl border border-stone-200 p-4 space-y-3 dark:border-stone-800">
          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Option 1: Archive {entityType}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Recommended if you no longer use this {entityType} but want past reports unchanged.
          </p>
          <Button variant="secondary" fullWidth onClick={() => void handleArchive()} disabled={busy}>
            Archive {entityName}
          </Button>
        </div>

        {replacementOptions.length > 0 ? (
          <div className="rounded-xl border border-stone-200 p-4 space-y-3 dark:border-stone-800">
            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Option 2: Reassign and delete
            </p>
            <Select
              label={`Move all records to another ${entityType}`}
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            >
              {replacementOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Button
              variant="danger"
              fullWidth
              disabled={!targetId || busy}
              onClick={() => void handleReassign()}
            >
              Reassign & Delete
            </Button>
          </div>
        ) : null}

        <Button variant="ghost" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </div>
    </SheetModal>
  );
}
