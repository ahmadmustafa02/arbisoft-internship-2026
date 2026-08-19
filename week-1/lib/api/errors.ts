import { NextResponse } from 'next/server';

export type ErrorCode = 400 | 401 | 403 | 404 | 409 | 500;

export class AppError extends Error {
  readonly status: ErrorCode;

  constructor(message: string, status: ErrorCode = 400) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}

export interface ApiErrorBody {
  error: string;
  issues?: Record<string, string[] | undefined>;
}

export function jsonError(
  error: string,
  status: ErrorCode,
  issues?: ApiErrorBody['issues'],
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = { error };
  if (issues) {
    body.issues = issues;
  }
  return NextResponse.json(body, { status });
}

export function handleRouteError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof AppError) {
    return jsonError(error.message, error.status);
  }

  console.error(error);
  return jsonError('Internal server error.', 500);
}
