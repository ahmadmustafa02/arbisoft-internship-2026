import type { Metadata } from 'next';

import { PageContainer } from '@/components/page-container';
import { SignupForm } from '@/components/signup-form';

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Create an account for the job applications tracker.',
};

export default function SignupPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">Create account</h1>
        <p className="max-w-xl text-base leading-7 text-foreground/70">
          Password must be at least 8 characters and include a letter and a
          number.
        </p>
        <SignupForm />
      </div>
    </PageContainer>
  );
}
