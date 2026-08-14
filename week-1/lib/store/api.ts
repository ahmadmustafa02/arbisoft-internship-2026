import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import type { ContactFormValues } from '@/lib/schemas/contact';
import type { CreateTodoBody, Todo } from '@/types/todo';

/** Matches the contact Route Handler success JSON. */
export interface ContactSuccessResponse {
  ok: true;
  message: string;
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
 * Shared RTK Query API slice (contact + todos).
 * Todo mutations use onQueryStarted + updateQueryData for optimistic UI.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: dynamicBaseQuery,
  tagTypes: ['Todos'],
  endpoints: (builder) => ({
    submitContact: builder.mutation<ContactSuccessResponse, ContactFormValues>({
      query: (body) => ({
        url: 'api/contact',
        method: 'POST',
        body,
      }),
    }),

    getTodos: builder.query<Todo[], void>({
      query: () => 'api/todos',
      providesTags: ['Todos'],
    }),

    addTodo: builder.mutation<Todo, CreateTodoBody>({
      query: (body) => ({
        url: 'api/todos',
        method: 'POST',
        body,
      }),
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
          // Replace the temp row with the real server todo (real id).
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
  useGetTodosQuery,
  useAddTodoMutation,
  useToggleTodoMutation,
  useDeleteTodoMutation,
} = api;
