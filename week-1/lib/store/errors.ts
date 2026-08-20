import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

const FALLBACK_ERROR = 'Something went wrong. Please try again.';

/**
 * Pulls a user-facing message from an RTK Query / unwrap() error.
 */
export function getApiErrorMessage(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return FALLBACK_ERROR;
  }

  if ('data' in error) {
    const data = (error as FetchBaseQueryError).data;

    if (typeof data === 'object' && data !== null && 'error' in data) {
      const { error: message } = data;
      if (typeof message === 'string' && message.length > 0) {
        return message;
      }
    }
  }

  if ('message' in error) {
    const { message } = error;
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }

  return FALLBACK_ERROR;
}

/** Alias used by contact form tests / components. */
export const getContactErrorMessage = getApiErrorMessage;
