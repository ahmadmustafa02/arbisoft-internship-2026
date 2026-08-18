import { ApplicationStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import {
  assertStatusTransition,
  canTransition,
  getAllowedTransitions,
} from '@/lib/applications/status';

const ALL_STATUSES = Object.values(ApplicationStatus);

const VALID_NEXT: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  APPLIED: [ApplicationStatus.INTERVIEWING, ApplicationStatus.REJECTED],
  INTERVIEWING: [ApplicationStatus.OFFER, ApplicationStatus.REJECTED],
  OFFER: [ApplicationStatus.REJECTED],
  REJECTED: [],
};

describe('application status transitions', () => {
  describe('canTransition', () => {
    it.each(ALL_STATUSES)(
      'allows no-op transition from %s to itself',
      (status) => {
        expect(canTransition(status, status)).toBe(true);
      },
    );

    it.each(
      ALL_STATUSES.flatMap((from) =>
        VALID_NEXT[from].map((to) => ({ from, to })),
      ),
    )('allows $from → $to', ({ from, to }) => {
      expect(canTransition(from, to)).toBe(true);
    });

    it.each(
      ALL_STATUSES.flatMap((from) =>
        ALL_STATUSES.filter(
          (to) => to !== from && !VALID_NEXT[from].includes(to),
        ).map((to) => ({ from, to })),
      ),
    )('rejects $from → $to', ({ from, to }) => {
      expect(canTransition(from, to)).toBe(false);
    });
  });

  describe('getAllowedTransitions', () => {
    it.each(ALL_STATUSES)('returns the allowed next set for %s', (from) => {
      expect(getAllowedTransitions(from)).toEqual(VALID_NEXT[from]);
    });
  });

  describe('assertStatusTransition', () => {
    it('does not throw for valid transitions', () => {
      expect(() =>
        assertStatusTransition(
          ApplicationStatus.APPLIED,
          ApplicationStatus.INTERVIEWING,
        ),
      ).not.toThrow();
      expect(() =>
        assertStatusTransition(
          ApplicationStatus.APPLIED,
          ApplicationStatus.APPLIED,
        ),
      ).not.toThrow();
    });

    it.each(
      ALL_STATUSES.flatMap((from) =>
        ALL_STATUSES.filter(
          (to) => to !== from && !VALID_NEXT[from].includes(to),
        ).map((to) => ({ from, to })),
      ),
    )('throws for invalid $from → $to with a clear message', ({ from, to }) => {
      expect(() => assertStatusTransition(from, to)).toThrow(
        new RegExp(`Invalid status transition from ${from} to ${to}`),
      );
    });

    it('mentions terminal status when leaving REJECTED', () => {
      expect(() =>
        assertStatusTransition(
          ApplicationStatus.REJECTED,
          ApplicationStatus.APPLIED,
        ),
      ).toThrow(/none \(terminal status\)/);
    });
  });
});
