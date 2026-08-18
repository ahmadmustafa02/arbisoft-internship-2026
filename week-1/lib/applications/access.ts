import { AppError } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

/**
 * Ensures the application exists and belongs to the given user.
 * Throws AppError 404 otherwise — used by nested interview routes.
 */
export async function requireOwnedApplication(
  applicationId: string,
  userId: string,
) {
  const application = await prisma.application.findFirst({
    where: { id: applicationId, userId },
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  return application;
}

/**
 * Ensures the interview exists AND belongs to the given application.
 * A global interview id that belongs to another application still 404s.
 */
export async function requireInterviewForApplication(
  applicationId: string,
  interviewId: string,
) {
  const interview = await prisma.interview.findFirst({
    where: {
      id: interviewId,
      applicationId,
    },
  });

  if (!interview) {
    throw new AppError('Interview not found.', 404);
  }

  return interview;
}
