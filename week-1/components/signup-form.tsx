'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';

import { useToast } from '@/components/toast-context';
import { signupSchema, type SignupInput } from '@/lib/schemas/auth';
import { useSignupMutation } from '@/lib/store/api';
import {
  saveAuthToSession,
  setCredentials,
} from '@/lib/store/auth-slice';
import { getApiErrorMessage } from '@/lib/store/errors';
import type { AppDispatch } from '@/lib/store/store';

export function SignupForm() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { showToast } = useToast();
  const [signup, { isLoading }] = useSignupMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: SignupInput): Promise<void> {
    try {
      const result = await signup(values).unwrap();
      dispatch(setCredentials(result));
      saveAuthToSession(result);
      showToast({ message: 'Account created.', variant: 'success' });
      router.push('/applications');
    } catch (error) {
      showToast({ message: getApiErrorMessage(error), variant: 'error' });
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex w-full max-w-xl flex-col gap-6"
      aria-label="Signup form"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="signup-name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="signup-name"
          type="text"
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'signup-name-error' : undefined}
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('name')}
        />
        {errors.name ? (
          <p id="signup-name-error" role="alert" className="text-sm text-red-600">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="signup-email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="signup-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'signup-email-error' : undefined}
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('email')}
        />
        {errors.email ? (
          <p
            id="signup-email-error"
            role="alert"
            className="text-sm text-red-600"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="signup-password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={
            errors.password ? 'signup-password-error' : undefined
          }
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('password')}
        />
        {errors.password ? (
          <p
            id="signup-password-error"
            role="alert"
            className="text-sm text-red-600"
          >
            {errors.password.message}
          </p>
        ) : null}
        <p className="text-xs text-foreground/50">
          At least 8 characters, including a letter and a number.
        </p>
      </div>

      <button
        type="submit"
        disabled={!isValid || isLoading}
        className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isLoading ? 'Creating account…' : 'Create account'}
      </button>

      <p className="text-sm text-foreground/70">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-foreground underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
