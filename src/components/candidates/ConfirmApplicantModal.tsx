import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { useConfirmApplicant } from '../../hooks/useCandidates';
import { usePractices } from '../../hooks/usePractices';
import { useVacancy } from '../../hooks/useVacancies';
import { apiErrorMessage } from '../../lib/api';
import type { AdminCandidateOut } from '../../types/api';

interface ConfirmApplicantModalProps {
  open: boolean;
  candidate: AdminCandidateOut | null;
  /**
   * When provided, the linked practice (if any) is preselected so HR can
   * confirm in one click. Falls back to manual selection otherwise.
   */
  vacancyId?: string;
  onClose: () => void;
  onConfirmed?: () => void;
}

export function ConfirmApplicantModal({
  open,
  candidate,
  vacancyId,
  onClose,
  onConfirmed,
}: ConfirmApplicantModalProps) {
  const practices = usePractices({ limit: 100, is_valid: true });
  // Only fetch the vacancy while the modal is open and we want its linked practice.
  const vacancy = useVacancy(open && vacancyId ? vacancyId : undefined);
  const linkedPracticeId = vacancy.data?.practice_id ?? undefined;
  const confirm = useConfirmApplicant();

  const [practiceId, setPracticeId] = useState('');

  const practiceItems = useMemo(() => practices.data?.items ?? [], [practices.data]);

  // Default to the vacancy's linked practice once it loads.
  useEffect(() => {
    if (!open) return;
    if (linkedPracticeId) setPracticeId(linkedPracticeId);
  }, [open, linkedPracticeId]);

  // Reset selection when the modal closes.
  useEffect(() => {
    if (!open) setPracticeId('');
  }, [open]);

  const handleConfirm = async () => {
    if (!candidate || !practiceId) return;
    try {
      await confirm.mutateAsync({
        candidateId: candidate.id,
        userId: candidate.user_id,
        practiceId,
      });
      toast.success(`${candidate.full_name} confirmed — test unlocked.`);
      onConfirmed?.();
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not confirm applicant.'));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirm applicant"
      description={
        candidate
          ? `Move ${candidate.full_name} to "Testing" and grant access to a practice test.`
          : undefined
      }
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={confirm.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            loading={confirm.isPending}
            disabled={!practiceId}
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
          >
            Confirm &amp; unlock test
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {linkedPracticeId ? (
          <p className="text-sm text-[var(--color-fg-muted)]">
            This vacancy has a linked practice. You can confirm with it or pick another.
          </p>
        ) : (
          <p className="text-sm text-[var(--color-fg-muted)]">
            This vacancy has no linked practice — pick the test this candidate should take.
          </p>
        )}
        <Select
          label="Practice test"
          value={practiceId}
          onChange={(e) => setPracticeId(e.target.value)}
        >
          <option value="">
            {practices.isLoading ? 'Loading practices…' : 'Select a practice…'}
          </option>
          {practiceItems.map((p) => (
            <option key={p.practice_id} value={p.practice_id}>
              {p.title}
              {p.question_count != null ? ` · ${p.question_count} questions` : ''}
            </option>
          ))}
        </Select>
        {!practices.isLoading && practiceItems.length === 0 && (
          <p className="text-xs text-[var(--color-danger-fg)]">
            No valid practices exist yet. Create one before confirming applicants.
          </p>
        )}
      </div>
    </Modal>
  );
}
