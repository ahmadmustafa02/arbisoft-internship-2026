'use client';

import type { PropsWithChildren } from 'react';
import { Provider } from 'react-redux';

import { ToastProvider } from '@/components/toast-context';
import { store } from '@/lib/store/store';

/**
 * Client-side providers tree. Keeps the root layout a Server Component
 * while wrapping the app in Redux + Toast context.
 */
export function Providers({ children }: PropsWithChildren) {
  return (
    <Provider store={store}>
      <ToastProvider>{children}</ToastProvider>
    </Provider>
  );
}
