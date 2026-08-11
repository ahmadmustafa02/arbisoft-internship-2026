import type { Metadata } from 'next';
import Link from 'next/link';

import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Home',
  description:
    'Welcome to Week 1 — a Next.js, TypeScript, and Tailwind CSS onboarding exercise.',
};

export default function HomePage() {
  return (
    <PageContainer>
      <section className="flex flex-col items-start gap-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Welcome to Week 1
        </h1>
        <p className="max-w-xl text-lg leading-8 text-foreground/70">
          This is a small multi-route app built with Next.js, TypeScript, and
          Tailwind CSS as part of a structured onboarding exercise.
        </p>
        <Link
          href="/about"
          className="rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90"
        >
          Learn more about this project
        </Link>
      </section>
    </PageContainer>
  );
}
