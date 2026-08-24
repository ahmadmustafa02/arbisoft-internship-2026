import { ApplicationStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { POST as login } from '@/app/api/auth/login/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import {
  DELETE as deleteApplication,
  PATCH as patchApplication,
} from '@/app/api/applications/[id]/route';
import {
  GET as listApplications,
  POST as createApplication,
} from '@/app/api/applications/route';
import { prisma } from '@/lib/prisma';

function jsonRequest(
  url: string,
  method: string,
  body?: unknown,
  token?: string,
): Request {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return new Request(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * Full happy path against real SQLite + real JWT (no Prisma mocks).
 */
describe('auth + applications happy path (integration)', () => {
  it('signup → login → create → ownership → update → delete', async () => {
    const password = 'HappyPath1!';

    // 1) Signup user A
    const signupA = await signup(
      jsonRequest('http://localhost/api/auth/signup', 'POST', {
        email: 'alice@example.com',
        name: 'Alice',
        password,
      }),
    );
    const signupABody = await signupA.json();
    expect(signupA.status).toBe(201);
    expect(signupABody.token).toEqual(expect.any(String));
    const tokenA: string = signupABody.token;

    // 2) Login user A (fresh token)
    const loginA = await login(
      jsonRequest('http://localhost/api/auth/login', 'POST', {
        email: 'alice@example.com',
        password,
      }),
    );
    const loginABody = await loginA.json();
    expect(loginA.status).toBe(200);
    expect(loginABody.token).toEqual(expect.any(String));

    // 3) Create an application as A
    const create = await createApplication(
      jsonRequest(
        'http://localhost/api/applications',
        'POST',
        {
          companyName: 'Happy Path Co',
          role: 'Backend Engineer',
          appliedDate: '2026-08-20',
        },
        tokenA,
      ),
    );
    const created = await create.json();
    expect(create.status).toBe(201);
    expect(created.id).toEqual(expect.any(String));
    expect(created.company.name).toBe('Happy Path Co');
    expect(created.status).toBe(ApplicationStatus.APPLIED);

    // 4) Visible to A
    const listA = await listApplications(
      jsonRequest(
        'http://localhost/api/applications',
        'GET',
        undefined,
        tokenA,
      ),
    );
    const listABody = await listA.json();
    expect(listA.status).toBe(200);
    expect(listABody.pagination.totalCount).toBe(1);
    expect(listABody.data.map((row: { id: string }) => row.id)).toContain(
      created.id,
    );

    // 5) Not visible to user B
    const signupB = await signup(
      jsonRequest('http://localhost/api/auth/signup', 'POST', {
        email: 'bob@example.com',
        name: 'Bob',
        password: 'HappyPath2!',
      }),
    );
    const signupBBody = await signupB.json();
    expect(signupB.status).toBe(201);
    const tokenB: string = signupBBody.token;

    const listB = await listApplications(
      jsonRequest(
        'http://localhost/api/applications',
        'GET',
        undefined,
        tokenB,
      ),
    );
    const listBBody = await listB.json();
    expect(listB.status).toBe(200);
    expect(listBBody.pagination.totalCount).toBe(0);
    expect(listBBody.data).toEqual([]);

    // B cannot update A's application (ownership → 404)
    const patchAsB = await patchApplication(
      jsonRequest(
        `http://localhost/api/applications/${created.id}`,
        'PATCH',
        { status: ApplicationStatus.INTERVIEWING },
        tokenB,
      ),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(patchAsB.status).toBe(404);

    // 6) A updates status (valid transition)
    const patchAsA = await patchApplication(
      jsonRequest(
        `http://localhost/api/applications/${created.id}`,
        'PATCH',
        { status: ApplicationStatus.INTERVIEWING },
        tokenA,
      ),
      { params: Promise.resolve({ id: created.id }) },
    );
    const patched = await patchAsA.json();
    expect(patchAsA.status).toBe(200);
    expect(patched.status).toBe(ApplicationStatus.INTERVIEWING);

    // 7) A deletes the application
    const del = await deleteApplication(
      jsonRequest(
        `http://localhost/api/applications/${created.id}`,
        'DELETE',
        undefined,
        tokenA,
      ),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(del.status).toBe(200);
    expect(await prisma.application.count()).toBe(0);

    const listAfterDelete = await listApplications(
      jsonRequest(
        'http://localhost/api/applications',
        'GET',
        undefined,
        tokenA,
      ),
    );
    const listAfterBody = await listAfterDelete.json();
    expect(listAfterDelete.status).toBe(200);
    expect(listAfterBody.pagination.totalCount).toBe(0);
  });
});
