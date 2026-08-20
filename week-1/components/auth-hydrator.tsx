'use client';

import { useEffect, type PropsWithChildren } from 'react';
import { useDispatch } from 'react-redux';

import {
  loadAuthFromSession,
  setCredentials,
  setHydrated,
} from '@/lib/store/auth-slice';
import type { AppDispatch } from '@/lib/store/store';

/**
 * Restores JWT + user from sessionStorage once on the client,
 * then marks auth as hydrated so route guards can run.
 */
export function AuthHydrator({ children }: PropsWithChildren) {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    const stored = loadAuthFromSession();
    if (stored) {
      dispatch(setCredentials(stored));
    }
    dispatch(setHydrated(true));
  }, [dispatch]);

  return children;
}
