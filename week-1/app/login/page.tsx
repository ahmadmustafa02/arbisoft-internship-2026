import type { Metadata } from 'next';

import { LoginForm } from '@/components/login-form';
import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Login',
  description: 'Sign in to manage your job applications.',
};

export default function LoginPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="max-w-xl text-base leading-7 text-foreground/70">
          Use your account to access the applications tracker. Demo seed:{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            user@arbisoft.com
          </code>{' '}
          /{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            UserPass123!
          </code>
        </p>
        <LoginForm />
      </div>
    </PageContainer>
  );
}
