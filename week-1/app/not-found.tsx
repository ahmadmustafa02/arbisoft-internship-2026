import type { Metadata } from 'next';
import Link from 'next/link';

import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you are looking for does not exist.',
};

export default function NotFound() {
  return (
    <PageContainer>
      <div className="flex flex-col items-start gap-6 py-16">
        <p className="text-sm font-medium text-foreground/60">404</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="max-w-xl text-base leading-7 text-foreground/70">
          That route doesn&apos;t exist. Head back home or use the navbar to
          find what you need.
        </p>
        <Link
          href="/"
          className="rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90"
        >
          Back to home
        </Link>
      </div>
    </PageContainer>
  );
}
