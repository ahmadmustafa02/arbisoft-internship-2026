'use client';

import { useEffect, type PropsWithChildren } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';

import {
  selectAuthHydrated,
  selectAuthToken,
} from '@/lib/store/auth-slice';
import type { RootState } from '@/lib/store/store';

/**
 * Client-side gate for protected pages.
 * API still enforces auth; this only improves UX.
 */
export function AuthGuard({ children }: PropsWithChildren) {
  const router = useRouter();
  const hydrated = useSelector((state: RootState) => selectAuthHydrated(state));
  const token = useSelector((state: RootState) => selectAuthToken(state));

  useEffect(() => {
    if (hydrated && !token) {
      router.replace('/login');
    }
  }, [hydrated, token, router]);

  if (!hydrated) {
    return (
      <p className="text-sm text-foreground/60" role="status">
        Checking session…
      </p>
    );
  }

  if (!token) {
    return null;
  }

  return children;
}
