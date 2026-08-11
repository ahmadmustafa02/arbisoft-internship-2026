import type { Metadata } from 'next';

import { ContactForm } from '@/components/contact-form';
import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch — send a message using the Week 1 contact form.',
};

export default function ContactPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          Fill out the form below. Submissions are mocked for now — nothing is
          sent to a real backend yet.
        </p>
        <ContactForm />
      </div>
    </PageContainer>
  );
}
