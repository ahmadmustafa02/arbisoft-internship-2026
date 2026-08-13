import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import type { ContactFormValues } from '@/lib/schemas/contact';

/** Matches the Route Handler success JSON. */
export interface ContactSuccessResponse {
  ok: true;
  message: string;
}

/** Matches the Route Handler error JSON. */
export interface ContactErrorResponse {
  error: string;
}

/**
 * Resolve origin at request time so SSR doesn't bake a wrong host,
 * and jsdom/Node get an absolute URL (relative Request URLs fail there).
 */
const dynamicBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'http://localhost:3000/';

  return fetchBaseQuery({ baseUrl })(args, api, extraOptions);
};

/**
 * RTK Query API slice for contact submission.
 * Replaces the hand-written fetch wrapper previously in lib/api/contact.ts.
 */
export const contactApi = createApi({
  reducerPath: 'contactApi',
  baseQuery: dynamicBaseQuery,
  endpoints: (builder) => ({
    submitContact: builder.mutation<ContactSuccessResponse, ContactFormValues>({
      query: (body) => ({
        url: 'api/contact',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useSubmitContactMutation } = contactApi;
