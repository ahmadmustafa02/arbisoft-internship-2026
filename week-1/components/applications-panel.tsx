'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useToast } from '@/components/toast-context';
import {
  useCreateApplicationMutation,
  useDeleteApplicationMutation,
  useGetApplicationsQuery,
  useUpdateApplicationMutation,
} from '@/lib/store/api';
import { getApiErrorMessage } from '@/lib/store/errors';
import type { ApplicationStatus } from '@/types/auth';

const createApplicationFormSchema = z.object({
  companyName: z.string().trim().min(1, 'Company is required').max(200),
  role: z.string().trim().min(1, 'Role is required').max(200),
  appliedDate: z.string().min(1, 'Applied date is required'),
});

type CreateApplicationFormValues = z.infer<typeof createApplicationFormSchema>;

const STATUS_OPTIONS: ApplicationStatus[] = [
  'APPLIED',
  'INTERVIEWING',
  'OFFER',
  'REJECTED',
];

function formatAppliedDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString();
}

export function ApplicationsPanel() {
  const { showToast } = useToast();
  const { data, isLoading, isError, error, refetch, isFetching } =
    useGetApplicationsQuery();
  const [createApplication, { isLoading: isCreating }] =
    useCreateApplicationMutation();
  const [updateApplication] = useUpdateApplicationMutation();
  const [deleteApplication] = useDeleteApplicationMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<CreateApplicationFormValues>({
    resolver: zodResolver(createApplicationFormSchema),
    mode: 'onChange',
    defaultValues: {
      companyName: '',
      role: '',
      appliedDate: new Date().toISOString().slice(0, 10),
    },
  });

  async function onCreate(
    values: CreateApplicationFormValues,
  ): Promise<void> {
    try {
      await createApplication(values).unwrap();
      reset({
        companyName: '',
        role: '',
        appliedDate: new Date().toISOString().slice(0, 10),
      });
      showToast({ message: 'Application created.', variant: 'success' });
    } catch (createError) {
      showToast({
        message: getApiErrorMessage(createError),
        variant: 'error',
      });
    }
  }

  async function onStatusChange(
    id: string,
    status: ApplicationStatus,
  ): Promise<void> {
    try {
      await updateApplication({ id, body: { status } }).unwrap();
      showToast({ message: 'Status updated.', variant: 'success' });
    } catch (updateError) {
      showToast({
        message: getApiErrorMessage(updateError),
        variant: 'error',
      });
    }
  }

  async function onDelete(id: string): Promise<void> {
    try {
      await deleteApplication(id).unwrap();
      showToast({ message: 'Application deleted.', variant: 'success' });
    } catch (deleteError) {
      showToast({
        message: getApiErrorMessage(deleteError),
        variant: 'error',
      });
    }
  }

  if (isLoading) {
    return (
      <p className="text-sm text-foreground/60" role="status">
        Loading applications…
      </p>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-3" role="alert">
        <p className="text-sm text-red-600">{getApiErrorMessage(error)}</p>
        <button
          type="button"
          onClick={() => {
            void refetch();
          }}
          className="w-fit rounded-full border border-black/15 px-4 py-2 text-sm dark:border-white/20"
        >
          Retry
        </button>
      </div>
    );
  }

  const applications = data?.data ?? [];

  return (
    <div className="flex flex-col gap-10">
      <form
        onSubmit={handleSubmit(onCreate)}
        noValidate
        className="flex max-w-xl flex-col gap-4"
        aria-label="Create application"
      >
        <h2 className="text-lg font-semibold tracking-tight">Add application</h2>

        <div className="flex flex-col gap-2">
          <label htmlFor="companyName" className="text-sm font-medium">
            Company
          </label>
          <input
            id="companyName"
            type="text"
            className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20"
            {...register('companyName')}
          />
          {errors.companyName ? (
            <p role="alert" className="text-sm text-red-600">
              {errors.companyName.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="role" className="text-sm font-medium">
            Role
          </label>
          <input
            id="role"
            type="text"
            className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20"
            {...register('role')}
          />
          {errors.role ? (
            <p role="alert" className="text-sm text-red-600">
              {errors.role.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="appliedDate" className="text-sm font-medium">
            Applied date
          </label>
          <input
            id="appliedDate"
            type="date"
            className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20"
            {...register('appliedDate')}
          />
          {errors.appliedDate ? (
            <p role="alert" className="text-sm text-red-600">
              {errors.appliedDate.message}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={!isValid || isCreating}
          className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isCreating ? 'Saving…' : 'Create'}
        </button>
      </form>

      <section className="flex flex-col gap-4" aria-label="Applications list">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">
            Your applications
            {data ? (
              <span className="ml-2 text-sm font-normal text-foreground/50">
                ({data.pagination.totalCount})
              </span>
            ) : null}
          </h2>
          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            disabled={isFetching}
            className="rounded-full border border-black/15 px-3 py-1.5 text-xs font-medium dark:border-white/20 disabled:opacity-40"
          >
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {applications.length === 0 ? (
          <p className="text-sm text-foreground/60">No applications yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {applications.map((application) => (
              <li
                key={application.id}
                className="flex flex-col gap-3 border-b border-black/10 py-4 last:border-b-0 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium tracking-tight">
                    {application.role}
                  </p>
                  <p className="text-sm text-foreground/60">
                    {application.company.name} · applied{' '}
                    {formatAppliedDate(application.appliedDate)}
                    {application._count
                      ? ` · ${application._count.interviews} interview(s)`
                      : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${application.id}`}>
                    Status
                  </label>
                  <select
                    id={`status-${application.id}`}
                    value={application.status}
                    onChange={(event) => {
                      void onStatusChange(
                        application.id,
                        event.target.value as ApplicationStatus,
                      );
                    }}
                    className="rounded-md border border-black/15 bg-background px-2 py-1.5 text-sm dark:border-white/20"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      void onDelete(application.id);
                    }}
                    className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
