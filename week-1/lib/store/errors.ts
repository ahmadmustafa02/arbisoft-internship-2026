import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

const FALLBACK_ERROR = 'Something went wrong. Please try again.';

/**
 * Pulls a user-facing message from an RTK Query / unwrap() error.
 */
export function getContactErrorMessage(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return FALLBACK_ERROR;
  }

  if ('data' in error) {
    const data = (error as FetchBaseQueryError).data;

    if (
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string' &&
      (data as { error: string }).error.length > 0
    ) {
      return (data as { error: string }).error;
    }
  }

  if (
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string' &&
    (error as { message: string }).message.length > 0
  ) {
    return (error as { message: string }).message;
  }

  return FALLBACK_ERROR;
}
