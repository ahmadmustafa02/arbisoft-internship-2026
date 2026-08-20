'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';

import { useToast } from '@/components/toast-context';
import { loginSchema, type LoginInput } from '@/lib/schemas/auth';
import { useLoginMutation } from '@/lib/store/api';
import {
  saveAuthToSession,
  setCredentials,
} from '@/lib/store/auth-slice';
import { getApiErrorMessage } from '@/lib/store/errors';
import type { AppDispatch } from '@/lib/store/store';

export function LoginForm() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { showToast } = useToast();
  const [login, { isLoading }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginInput): Promise<void> {
    try {
      const result = await login(values).unwrap();
      dispatch(setCredentials(result));
      saveAuthToSession(result);
      showToast({ message: 'Signed in successfully.', variant: 'success' });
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
      aria-label="Login form"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="login-email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('email')}
        />
        {errors.email ? (
          <p id="login-email-error" role="alert" className="text-sm text-red-600">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="login-password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={
            errors.password ? 'login-password-error' : undefined
          }
          className="rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
          {...register('password')}
        />
        {errors.password ? (
          <p
            id="login-password-error"
            role="alert"
            className="text-sm text-red-600"
          >
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={!isValid || isLoading}
        className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isLoading ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="text-sm text-foreground/70">
        Need an account?{' '}
        <Link href="/signup" className="font-medium text-foreground underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
