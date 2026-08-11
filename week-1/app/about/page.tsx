import type { Metadata } from 'next';

import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about this Week 1 exercise: scaffolding a typed Next.js app with a clean layout.',
};

export default function AboutPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">About</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          This project is a Week 1, Day 1 learning exercise: scaffolding a
          production-quality Next.js application with a shared layout,
          strictly-typed components, and a clean, single-responsibility folder
          structure.
        </p>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          The goal isn&apos;t just working code — it&apos;s code that reads
          clearly, separates concerns sensibly, and would hold up in a real code
          review.
        </p>
      </div>
    </PageContainer>
  );
}
