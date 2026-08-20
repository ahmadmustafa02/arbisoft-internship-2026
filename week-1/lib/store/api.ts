import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import {
  clearAuthSession,
  clearCredentials,
  selectAuthToken,
} from '@/lib/store/auth-slice';
import type { ContactFormValues } from '@/lib/schemas/contact';
import type { LoginInput, SignupInput } from '@/lib/schemas/auth';
import type {
  Application,
  ApplicationsListResponse,
  AuthResponse,
  CreateApplicationBody,
  UpdateApplicationBody,
} from '@/types/auth';
import type { CreateTodoBody, Todo } from '@/types/todo';

/** Matches the contact Route Handler success JSON. */
export interface ContactSuccessResponse {
  ok: true;
  message: string;
}

function isAuthCredentialRequest(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return (
    url.startsWith('api/auth/login') || url.startsWith('api/auth/signup')
  );
}

/**
 * Resolve origin at request time so SSR doesn't bake a wrong host,
 * and jsdom/Node get an absolute URL (relative Request URLs fail there).
 * Attaches Bearer JWT from Redux when present.
 */
const rawBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'http://localhost:3000/';

  return fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = selectAuthToken(
        getState() as { auth: { token: string | null } },
      );
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  })(args, api, extraOptions);
};

/**
 * On 401 from protected endpoints: clear session and send the user to login.
 * Login/signup 401s (bad password) must not trigger this.
 */
const dynamicBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (
    result.error &&
    result.error.status === 401 &&
    !isAuthCredentialRequest(args)
  ) {
    api.dispatch(clearCredentials());
    clearAuthSession();
    // AuthGuard (and navbar) react to cleared Redux state; avoid
    // window.location so Next.js eslint stays clean outside components.
  }

  return result;
};

/**
 * Shared RTK Query API slice (contact, todos, auth, applications).
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: dynamicBaseQuery,
  tagTypes: ['Todo', 'Application'],
  endpoints: (builder) => ({
    submitContact: builder.mutation<ContactSuccessResponse, ContactFormValues>({
      query: (body) => ({
        url: 'api/contact',
        method: 'POST',
        body,
      }),
    }),

    login: builder.mutation<AuthResponse, LoginInput>({
      query: (body) => ({
        url: 'api/auth/login',
        method: 'POST',
        body,
      }),
    }),

    signup: builder.mutation<AuthResponse, SignupInput>({
      query: (body) => ({
        url: 'api/auth/signup',
        method: 'POST',
        body,
      }),
    }),

    getApplications: builder.query<ApplicationsListResponse, void>({
      query: () => 'api/applications',
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Application' as const,
                id,
              })),
              { type: 'Application', id: 'LIST' },
            ]
          : [{ type: 'Application', id: 'LIST' }],
    }),

    createApplication: builder.mutation<Application, CreateApplicationBody>({
      query: (body) => ({
        url: 'api/applications',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Application', id: 'LIST' }],
    }),

    updateApplication: builder.mutation<
      Application,
      { id: string; body: UpdateApplicationBody }
    >({
      query: ({ id, body }) => ({
        url: `api/applications/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Application', id },
        { type: 'Application', id: 'LIST' },
      ],
    }),

    deleteApplication: builder.mutation<{ ok: true }, string>({
      query: (id) => ({
        url: `api/applications/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Application', id: 'LIST' }],
    }),

    getTodos: builder.query<Todo[], void>({
      query: () => 'api/todos',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Todo' as const, id })),
              { type: 'Todo', id: 'LIST' },
            ]
          : [{ type: 'Todo', id: 'LIST' }],
    }),

    addTodo: builder.mutation<Todo, CreateTodoBody>({
      query: (body) => ({
        url: 'api/todos',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Todo', id: 'LIST' }],
      async onQueryStarted({ text }, { dispatch, queryFulfilled }) {
        const tempId = `temp-${Date.now()}`;
        const patchResult = dispatch(
          api.util.updateQueryData('getTodos', undefined, (draft) => {
            draft.push({
              id: tempId,
              text: text.trim(),
              completed: false,
            });
          }),
        );

        try {
          const { data: created } = await queryFulfilled;
          dispatch(
            api.util.updateQueryData('getTodos', undefined, (draft) => {
              const index = draft.findIndex((todo) => todo.id === tempId);
              if (index !== -1) {
                draft[index] = created;
              }
            }),
          );
        } catch {
          patchResult.undo();
        }
      },
    }),

    toggleTodo: builder.mutation<Todo, { id: string; completed: boolean }>({
      query: ({ id, completed }) => ({
        url: `api/todos/${id}`,
        method: 'PATCH',
        body: { completed },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Todo', id },
        { type: 'Todo', id: 'LIST' },
      ],
      async onQueryStarted({ id, completed }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getTodos', undefined, (draft) => {
            const todo = draft.find((item) => item.id === id);
            if (todo) {
              todo.completed = completed;
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),

    deleteTodo: builder.mutation<{ ok: true }, string>({
      query: (id) => ({
        url: `api/todos/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Todo', id: 'LIST' }],
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getTodos', undefined, (draft) => {
            const index = draft.findIndex((todo) => todo.id === id);
            if (index !== -1) {
              draft.splice(index, 1);
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),
  }),
});

export const {
  useSubmitContactMutation,
  useLoginMutation,
  useSignupMutation,
  useGetApplicationsQuery,
  useCreateApplicationMutation,
  useUpdateApplicationMutation,
  useDeleteApplicationMutation,
  useGetTodosQuery,
  useAddTodoMutation,
  useToggleTodoMutation,
  useDeleteTodoMutation,
} = api;
