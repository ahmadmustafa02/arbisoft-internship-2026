import { NextResponse } from 'next/server';

import { resolveSessionId } from '@/lib/agent/memory';
import {
  extensionFromFileName,
  MAX_UPLOAD_BYTES,
  saveUploadedFile,
} from '@/lib/agent/uploads';
import { jsonError } from '@/lib/api/errors';

export const runtime = 'nodejs';

/**
 * POST /api/agent/upload
 * multipart/form-data: file + optional sessionId
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const form = await request.formData();
    const fileEntry = form.get('file');
    const sessionField = form.get('sessionId');

    if (!(fileEntry instanceof File)) {
      return jsonError('A file field named "file" is required.', 400);
    }

    const sessionIdRaw =
      typeof sessionField === 'string' ? sessionField.trim() : undefined;
    const sessionId = await resolveSessionId(
      sessionIdRaw && sessionIdRaw.length > 0 ? sessionIdRaw : undefined,
    );

    const fileName = fileEntry.name || 'upload';
    const extension = extensionFromFileName(fileName);
    if (!extension) {
      return jsonError('Only .txt and .pdf files are allowed.', 400);
    }

    if (fileEntry.size <= 0) {
      return jsonError('Uploaded file is empty.', 400);
    }

    if (fileEntry.size > MAX_UPLOAD_BYTES) {
      return jsonError('File exceeds 2MB limit.', 400);
    }

    const bytes = Buffer.from(await fileEntry.arrayBuffer());
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      return jsonError('File exceeds 2MB limit.', 400);
    }

    const meta = await saveUploadedFile({
      sessionId,
      fileName,
      extension,
      bytes,
    });

    return NextResponse.json(
      {
        reference: meta.reference,
        fileName: meta.fileName,
        sessionId: meta.sessionId,
        sizeBytes: meta.sizeBytes,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    return jsonError('Upload failed.', 500);
  }
}
