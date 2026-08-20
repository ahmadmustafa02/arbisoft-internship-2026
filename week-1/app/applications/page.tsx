import type { Metadata } from 'next';

import { ApplicationsPanel } from '@/components/applications-panel';
import { AuthGuard } from '@/components/auth-guard';
import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Applications',
  description: 'List and manage your authenticated job applications.',
};

export default function ApplicationsPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">Applications</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          Data comes from the real Prisma-backed API. Requests include your JWT
          automatically via RTK Query.
        </p>
        <AuthGuard>
          <ApplicationsPanel />
        </AuthGuard>
      </div>
    </PageContainer>
  );
}
