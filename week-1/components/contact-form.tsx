'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useToast } from '@/components/toast-context';
import { useSubmitContactMutation } from '@/lib/store/api';
import { getContactErrorMessage } from '@/lib/store/errors';
import {
  contactFormSchema,
  type ContactFormValues,
} from '@/lib/schemas/contact';

export function ContactForm() {
  const { showToast } = useToast();
  const [submitContact, { isLoading, isSuccess, error, reset: resetMutation }] =
    useSubmitContactMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      message: '',
    },
  });

  async function onSubmit(values: ContactFormValues): Promise<void> {
    try {
      await submitContact(values).unwrap();
      reset();
      showToast({
        message: 'Message sent successfully.',
        variant: 'success',
      });
    } catch (submitError) {
      const message = getContactErrorMessage(submitError);
      showToast({ message, variant: 'error' });
    }
  }

  if (isSuccess) {
    return (
      <div className="flex flex-col gap-4" role="status">
        <h2 className="text-xl font-semibold tracking-tight">Message sent</h2>
        <p className="max-w-xl text-base leading-7 text-foreground/70">
          Thanks for reaching out. Your message was accepted by the contact API.
        </p>
        <button
          type="button"
          onClick={() => {
            resetMutation();
            reset();
          }}
          className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90"
        >
          Send another message
        </button>
      </div>
    );
  }

  const submitError = error ? getContactErrorMessage(error) : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex w-full max-w-xl flex-col gap-6"
      aria-label="Contact form"
    >
      {submitError ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {submitError}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'name-error' : undefined}
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('name')}
        />
        {errors.name ? (
          <p id="name-error" role="alert" className="text-sm text-red-600">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'email-error' : undefined}
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('email')}
        />
        {errors.email ? (
          <p id="email-error" role="alert" className="text-sm text-red-600">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="message" className="text-sm font-medium">
          Message
        </label>
        <textarea
          id="message"
          rows={5}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? 'message-error' : undefined}
          className="resize-y rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('message')}
        />
        {errors.message ? (
          <p id="message-error" role="alert" className="text-sm text-red-600">
            {errors.message.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={!isValid || isLoading}
        className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isLoading ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
