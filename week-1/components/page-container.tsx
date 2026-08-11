import type { PropsWithChildren } from 'react';

/**
 * Applies consistent max-width, horizontal padding, and vertical rhythm
 * to route content, so individual pages only worry about their own
 * content rather than layout chrome.
 */
export function PageContainer({ children }: PropsWithChildren) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
      {children}
    </main>
  );
}
