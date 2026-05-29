/**
 * Canonical candidate pipeline. These five values are the single source of
 * truth for candidate status across the admin panel. The backend must store
 * and accept exactly these strings (see PR notes / MIGRATIONS).
 *
 *   Applied → Testing → Interviewing → Hired → Rejected
 */
export const CANDIDATE_STATUSES = [
  'Applied',
  'Testing',
  'Interviewing',
  'Hired',
  'Rejected',
] as const;

export type CandidateStatus = (typeof CANDIDATE_STATUSES)[number];

/** Status given to an applicant the moment they apply. */
export const APPLIED_STATUS: CandidateStatus = 'Applied';

/** Status an applicant moves to once HR confirms them (test unlocked). */
export const CONFIRMED_STATUS: CandidateStatus = 'Testing';

/** Status set when HR rejects an applicant. */
export const REJECTED_STATUS: CandidateStatus = 'Rejected';

/**
 * Normalize legacy/inconsistent values seen in older data (e.g. "Interview",
 * "Reviewing", "Review") to the canonical set so the UI stays consistent.
 */
export function normalizeCandidateStatus(raw: string | undefined | null): string {
  if (!raw) return APPLIED_STATUS;
  const value = raw.trim();
  const lower = value.toLowerCase();
  const map: Record<string, CandidateStatus> = {
    applied: 'Applied',
    testing: 'Testing',
    test: 'Testing',
    reviewing: 'Testing',
    review: 'Testing',
    inreview: 'Testing',
    'in review': 'Testing',
    interviewing: 'Interviewing',
    interview: 'Interviewing',
    hired: 'Hired',
    rejected: 'Rejected',
  };
  return map[lower] ?? value;
}
