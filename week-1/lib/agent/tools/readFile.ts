import { z } from 'zod';

import type { Tool } from '@/lib/agent/types';
import { loadUploadBytes, loadUploadMeta } from '@/lib/agent/uploads';

const MAX_FILE_CHARS = 10_000;

const readFileArgsSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(1, 'reference is required')
    .max(80)
    .regex(/^file_[a-f0-9]+$/i, 'reference must look like file_<id>'),
});

export type ReadFileArgs = z.infer<typeof readFileArgsSchema>;

export interface ReadFileResult {
  reference: string;
  fileName: string;
  extension: string;
  truncated: boolean;
  content: string;
}

function truncateContent(text: string): { content: string; truncated: boolean } {
  if (text.length <= MAX_FILE_CHARS) {
    return { content: text, truncated: false };
  }
  return {
    content: `${text.slice(0, MAX_FILE_CHARS - 1)}…`,
    truncated: true,
  };
}

let pdfWorkerReady = false;

async function ensurePdfWorker(): Promise<void> {
  if (pdfWorkerReady) {
    return;
  }

  // Next.js + Windows: pdf.js needs a file:// worker URL, not a raw C:\ path.
  const { pathToFileURL } = await import('node:url');
  const { getPath } = await import('pdf-parse/worker');
  const { PDFParse } = await import('pdf-parse');
  PDFParse.setWorker(pathToFileURL(getPath()).href);
  pdfWorkerReady = true;
}

async function extractText(
  extension: string,
  bytes: Buffer,
): Promise<string> {
  if (extension === '.txt') {
    return bytes.toString('utf8');
  }

  if (extension === '.pdf') {
    await ensurePdfWorker();
    const { PDFParse } = await import('pdf-parse');
    // Copy into a Uint8Array so pdf.js doesn't detach our Buffer.
    const data = new Uint8Array(bytes);
    const parser = new PDFParse({ data });
    try {
      const textResult = await parser.getText();
      return textResult.text ?? '';
    } finally {
      await parser.destroy();
    }
  }

  throw new Error(`Unsupported file type "${extension}".`);
}

async function executeReadFile(args: ReadFileArgs): Promise<ReadFileResult> {
  const meta = await loadUploadMeta(args.reference);
  const bytes = await loadUploadBytes(meta);
  const rawText = await extractText(meta.extension, bytes);
  const { content, truncated } = truncateContent(rawText.trim());

  return {
    reference: meta.reference,
    fileName: meta.fileName,
    extension: meta.extension,
    truncated,
    content:
      content.length > 0 ? content : '[File contained no extractable text.]',
  };
}

export const readFileTool: Tool<ReadFileArgs> = {
  name: 'read_file',
  description:
    'Read the text contents of a user-uploaded .txt or .pdf file by its reference id (e.g. file_abc123). Use when the user asks about an uploaded document.',
  parameters: {
    type: 'object',
    properties: {
      reference: {
        type: 'string',
        description:
          'Upload reference id returned after the user uploaded a file (starts with file_).',
      },
    },
    required: ['reference'],
  },
  inputSchema: readFileArgsSchema,
  execute: executeReadFile,
};
