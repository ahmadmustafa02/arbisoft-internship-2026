import { AppError } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

export interface ResolveCompanyInput {
  companyId?: string;
  companyName?: string;
}

/**
 * Resolves a company foreign key from either an existing id or a name.
 * Name path uses find-or-create so clients don't need a separate company step.
 */
export async function resolveCompanyId(
  input: ResolveCompanyInput,
): Promise<string> {
  if (input.companyId) {
    const existing = await prisma.company.findUnique({
      where: { id: input.companyId },
    });

    if (!existing) {
      throw new AppError(`Company not found for id "${input.companyId}".`, 404);
    }

    return existing.id;
  }

  const name = input.companyName?.trim();
  if (!name) {
    throw new AppError(
      'Provide either companyId or companyName to identify the company.',
      400,
    );
  }

  const existingByName = await prisma.company.findUnique({
    where: { name },
  });

  if (existingByName) {
    return existingByName.id;
  }

  const created = await prisma.company.create({
    data: { name },
  });

  return created.id;
}

/** Shared include for API responses that need displayable company data. */
export const applicationCompanyInclude = {
  company: {
    select: {
      id: true,
      name: true,
      website: true,
    },
  },
} as const;
