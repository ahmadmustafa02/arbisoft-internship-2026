import { ApplicationStatus } from '@prisma/client';

/**
 * Allowed status transitions for job applications.
 * REJECTED is reachable from any non-terminal status.
 * APPLIED → OFFER is intentionally blocked (must pass INTERVIEWING).
 */
const ALLOWED_TRANSITIONS: Record<
  ApplicationStatus,
  readonly ApplicationStatus[]
> = {
  APPLIED: [ApplicationStatus.INTERVIEWING, ApplicationStatus.REJECTED],
  INTERVIEWING: [ApplicationStatus.OFFER, ApplicationStatus.REJECTED],
  OFFER: [ApplicationStatus.REJECTED],
  REJECTED: [],
};

export function canTransition(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  if (from === to) {
    return true;
  }

  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function getAllowedTransitions(
  from: ApplicationStatus,
): readonly ApplicationStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

/**
 * Throws a descriptive Error if the transition is invalid.
 * Callers map this to a 400 AppError.
 */
export function assertStatusTransition(
  from: ApplicationStatus,
  to: ApplicationStatus,
): void {
  if (canTransition(from, to)) {
    return;
  }

  const allowed = ALLOWED_TRANSITIONS[from];
  const allowedLabel =
    allowed.length > 0 ? allowed.join(', ') : 'none (terminal status)';

  throw new Error(
    `Invalid status transition from ${from} to ${to}. Allowed next statuses: ${allowedLabel}.`,
  );
}
