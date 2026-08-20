'use client';

import type { PropsWithChildren } from 'react';
import { Provider } from 'react-redux';

import { AuthHydrator } from '@/components/auth-hydrator';
import { ToastProvider } from '@/components/toast-context';
import { store } from '@/lib/store/store';

/**
 * Client-side providers tree. Keeps the root layout a Server Component
 * while wrapping the app in Redux + auth hydrate + Toast context.
 */
export function Providers({ children }: PropsWithChildren) {
  return (
    <Provider store={store}>
      <AuthHydrator>
        <ToastProvider>{children}</ToastProvider>
      </AuthHydrator>
    </Provider>
  );
}
