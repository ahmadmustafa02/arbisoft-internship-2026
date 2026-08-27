import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export const AGENT_UPLOAD_ROOT = path.join(
  process.cwd(),
  'tmp',
  'agent-uploads',
);

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB
export const ALLOWED_UPLOAD_EXTENSIONS = ['.txt', '.pdf'] as const;

export type AllowedUploadExtension =
  (typeof ALLOWED_UPLOAD_EXTENSIONS)[number];

export interface StoredUploadMeta {
  reference: string;
  sessionId: string;
  fileName: string;
  extension: AllowedUploadExtension;
  sizeBytes: number;
  storedFileName: string;
  createdAt: string;
}

function newFileReference(): string {
  return `file_${randomBytes(12).toString('hex')}`;
}

function assertSafeReference(reference: string): void {
  if (!/^file_[a-f0-9]+$/i.test(reference)) {
    throw new Error(`Invalid file reference "${reference}".`);
  }
}

function metaPath(reference: string): string {
  return path.join(AGENT_UPLOAD_ROOT, `${reference}.meta.json`);
}

function filePath(
  reference: string,
  extension: AllowedUploadExtension,
): string {
  return path.join(AGENT_UPLOAD_ROOT, `${reference}${extension}`);
}

export function extensionFromFileName(
  fileName: string,
): AllowedUploadExtension | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.txt')) {
    return '.txt';
  }
  if (lower.endsWith('.pdf')) {
    return '.pdf';
  }
  return null;
}

export async function ensureUploadRoot(): Promise<void> {
  await fs.mkdir(AGENT_UPLOAD_ROOT, { recursive: true });
}

export async function saveUploadedFile(options: {
  sessionId: string;
  fileName: string;
  extension: AllowedUploadExtension;
  bytes: Buffer;
}): Promise<StoredUploadMeta> {
  await ensureUploadRoot();

  const reference = newFileReference();
  const storedFileName = `${reference}${options.extension}`;
  const meta: StoredUploadMeta = {
    reference,
    sessionId: options.sessionId,
    fileName: options.fileName,
    extension: options.extension,
    sizeBytes: options.bytes.byteLength,
    storedFileName,
    createdAt: new Date().toISOString(),
  };

  await fs.writeFile(filePath(reference, options.extension), options.bytes);
  await fs.writeFile(
    metaPath(reference),
    JSON.stringify(meta, null, 2),
    'utf8',
  );

  return meta;
}

export async function loadUploadMeta(
  reference: string,
): Promise<StoredUploadMeta> {
  assertSafeReference(reference);
  try {
    const raw = await fs.readFile(metaPath(reference), 'utf8');
    return JSON.parse(raw) as StoredUploadMeta;
  } catch {
    throw new Error(`No uploaded file found for reference "${reference}".`);
  }
}

export async function loadUploadBytes(
  meta: StoredUploadMeta,
): Promise<Buffer> {
  assertSafeReference(meta.reference);
  const absolute = filePath(meta.reference, meta.extension);
  const normalizedRoot = path.resolve(AGENT_UPLOAD_ROOT);
  const normalizedFile = path.resolve(absolute);
  if (
    normalizedFile !== normalizedRoot &&
    !normalizedFile.startsWith(normalizedRoot + path.sep)
  ) {
    throw new Error('Resolved upload path escapes upload root.');
  }
  return fs.readFile(absolute);
}

export async function listUploadsForSession(
  sessionId: string,
): Promise<Array<{ reference: string; fileName: string }>> {
  await ensureUploadRoot();
  const entries = await fs.readdir(AGENT_UPLOAD_ROOT);
  const files: Array<{ reference: string; fileName: string }> = [];

  for (const entry of entries) {
    if (!entry.endsWith('.meta.json')) {
      continue;
    }
    try {
      const raw = await fs.readFile(
        path.join(AGENT_UPLOAD_ROOT, entry),
        'utf8',
      );
      const meta = JSON.parse(raw) as StoredUploadMeta;
      if (meta.sessionId === sessionId && meta.reference && meta.fileName) {
        files.push({ reference: meta.reference, fileName: meta.fileName });
      }
    } catch {
      // skip corrupt meta
    }
  }

  return files;
}

/** Optional content fingerprint for demos/debugging (not used for auth). */
export function hashBytes(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex').slice(0, 12);
}
