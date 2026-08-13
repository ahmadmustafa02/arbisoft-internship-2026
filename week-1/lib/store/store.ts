import { configureStore } from '@reduxjs/toolkit';

import { contactApi } from '@/lib/store/api';

/**
 * Factory so tests can create an isolated store per render
 * without leaking mutation state across cases.
 */
export function makeStore() {
  return configureStore({
    reducer: {
      [contactApi.reducerPath]: contactApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(contactApi.middleware),
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
