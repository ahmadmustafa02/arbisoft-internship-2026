import { describe, expect, it } from 'vitest';

import {
  createInterviewSchema,
  updateInterviewSchema,
} from '@/lib/applications/interview-schema';

describe('createInterviewSchema', () => {
  it('accepts a valid interview payload', () => {
    const result = createInterviewSchema.safeParse({
      round: 'Technical',
      scheduledDate: '2026-08-20T10:00:00.000Z',
      notes: 'Bring laptop',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.round).toBe('Technical');
      expect(result.data.scheduledDate).toBeInstanceOf(Date);
    }
  });

  it('rejects a missing round', () => {
    const result = createInterviewSchema.safeParse({
      scheduledDate: '2026-08-20T10:00:00.000Z',
    });

    expect(result.success).toBe(false);
  });

  it('rejects whitespace-only round', () => {
    const result = createInterviewSchema.safeParse({
      round: '   ',
      scheduledDate: '2026-08-20T10:00:00.000Z',
    });

    expect(result.success).toBe(false);
  });

  it('rejects an invalid scheduledDate', () => {
    const result = createInterviewSchema.safeParse({
      round: 'Phone Screen',
      scheduledDate: 'not-a-date',
    });

    expect(result.success).toBe(false);
  });
});

describe('updateInterviewSchema', () => {
  it('accepts a partial update', () => {
    const result = updateInterviewSchema.safeParse({ notes: 'Updated' });

    expect(result.success).toBe(true);
  });

  it('rejects an empty update object', () => {
    const result = updateInterviewSchema.safeParse({});

    expect(result.success).toBe(false);
  });
});
