'use client';

import type { PropsWithChildren } from 'react';

import { ToastProvider } from '@/components/toast-context';

/**
 * Client-side providers tree. Keeps the root layout a Server Component
 * while still wrapping the app in Context providers.
 */
export function Providers({ children }: PropsWithChildren) {
  return <ToastProvider>{children}</ToastProvider>;
}
