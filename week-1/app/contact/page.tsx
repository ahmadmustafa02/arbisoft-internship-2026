import type { Metadata } from 'next';

import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact page shell for Week 1 — a form will be added in a later task.',
};

export default function ContactPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          A contact form will be added here in a later task. For now, this page
          shell establishes the route and layout.
        </p>
      </div>
    </PageContainer>
  );
}
