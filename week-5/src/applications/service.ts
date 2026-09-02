import { z } from 'zod';

import { prisma } from '../db/prisma.js';

export const applicationIdSchema = z
  .string()
  .trim()
  .min(1, 'application id is required')
  .max(64);

export type ApplicationSummary = {
  id: string;
  role: string;
  status: string;
  appliedDate: string;
  notes: string | null;
  company: {
    id: string;
    name: string;
    website: string | null;
  };
};

function toSummary(row: {
  id: string;
  role: string;
  status: string;
  appliedDate: Date;
  notes: string | null;
  company: { id: string; name: string; website: string | null };
}): ApplicationSummary {
  return {
    id: row.id,
    role: row.role,
    status: row.status,
    appliedDate: row.appliedDate.toISOString(),
    notes: row.notes,
    company: row.company,
  };
}

/**
 * List all job applications (read-only) from the shared Week 1 database.
 */
export async function listApplications(): Promise<ApplicationSummary[]> {
  try {
    const rows = await prisma.application.findMany({
      orderBy: { appliedDate: 'desc' },
      include: {
        company: {
          select: { id: true, name: true, website: true },
        },
      },
    });
    return rows.map(toSummary);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to list applications';
    throw new Error(`listApplications failed: ${message}`);
  }
}

/**
 * Fetch one application by id from the shared Week 1 database.
 */
export async function getApplicationById(
  rawId: string,
): Promise<ApplicationSummary> {
  const id = applicationIdSchema.parse(rawId);

  try {
    const row = await prisma.application.findUnique({
      where: { id },
      include: {
        company: {
          select: { id: true, name: true, website: true },
        },
      },
    });

    if (!row) {
      throw new Error(`Application not found: ${id}`);
    }

    return toSummary(row);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw error;
    }
    if (error instanceof Error && error.message.startsWith('Application not found')) {
      throw error;
    }
    const message =
      error instanceof Error ? error.message : 'Failed to get application';
    throw new Error(`getApplicationById failed: ${message}`);
  }
}
