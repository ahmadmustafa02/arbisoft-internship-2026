import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { z } from 'zod';

import type { ApplicationSummary } from '../applications/service.js';
import {
  APPLICATIONS_RESOURCE_URI,
  GET_APPLICATION_TOOL,
} from '../mcp/constants.js';
import { tracedToolCall } from '../tracing/trace.js';

const week5Root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

export const applicationsWorkerArgsSchema = z
  .object({
    list: z.boolean().optional(),
    applicationId: z.string().trim().min(1).max(64).optional(),
  })
  .refine((v) => v.list === true || Boolean(v.applicationId), {
    message: 'Provide list=true and/or applicationId',
  });

export type ApplicationsWorkerArgs = z.infer<
  typeof applicationsWorkerArgsSchema
>;

export type ApplicationsWorkerResult = {
  worker: 'applications_worker';
  listed?: ApplicationSummary[];
  application?: ApplicationSummary;
};

function textFromToolResult(result: {
  content: unknown;
  isError?: boolean;
}): string {
  if (!Array.isArray(result.content)) {
    throw new Error('applications_worker: unexpected MCP tool content');
  }
  const texts: string[] = [];
  for (const block of result.content) {
    if (
      typeof block === 'object' &&
      block !== null &&
      'type' in block &&
      block.type === 'text' &&
      'text' in block &&
      typeof block.text === 'string'
    ) {
      texts.push(block.text);
    }
  }
  const joined = texts.join('\n').trim();
  if (result.isError) {
    throw new Error(joined || 'applications_worker MCP tool error');
  }
  if (!joined) {
    throw new Error('applications_worker: empty MCP tool result');
  }
  return joined;
}

async function withMcpClient<T>(
  fn: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client({
    name: 'applications-worker',
    version: '1.0.0',
  });

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [
      path.join(week5Root, 'node_modules', 'tsx', 'dist', 'cli.mjs'),
      path.join(week5Root, 'src', 'mcp', 'server.ts'),
    ],
    cwd: week5Root,
    env: {
      ...process.env,
      DATABASE_URL:
        process.env.DATABASE_URL ?? 'file:../week-1/prisma/dev.db',
    },
  });

  try {
    await client.connect(transport);
    return await fn(client);
  } finally {
    await client.close();
  }
}

/**
 * applications_worker — talks to the Week 5 MCP server (not in-process Prisma
 * shortcuts), so the multi-agent path exercises the real MCP client/server model.
 */
export async function runApplicationsWorker(
  rawArgs: ApplicationsWorkerArgs,
): Promise<ApplicationsWorkerResult> {
  const args = applicationsWorkerArgsSchema.parse(rawArgs);

  return withMcpClient(async (client) => {
    const out: ApplicationsWorkerResult = { worker: 'applications_worker' };

    if (args.list) {
      const apps = await tracedToolCall({
        agent: 'applications_worker',
        tool: 'mcp_read_resource',
        args: { uri: APPLICATIONS_RESOURCE_URI },
        execute: async () => {
          const read = await client.readResource({
            uri: APPLICATIONS_RESOURCE_URI,
          });
          const textBlock = read.contents.find(
            (c): c is { uri: string; text: string } =>
              'text' in c && typeof c.text === 'string',
          );
          if (!textBlock) {
            throw new Error('applications_worker: resource had no text');
          }
          const parsed = JSON.parse(textBlock.text) as {
            applications: ApplicationSummary[];
          };
          return parsed.applications;
        },
        summarizeResult: (listed) => `${listed.length} applications`,
      });
      out.listed = apps;
    }

    if (args.applicationId) {
      const application = await tracedToolCall({
        agent: 'applications_worker',
        tool: GET_APPLICATION_TOOL,
        args: { id: args.applicationId },
        execute: async () => {
          const toolResult = await client.callTool({
            name: GET_APPLICATION_TOOL,
            arguments: { id: args.applicationId },
          });
          const text = textFromToolResult(toolResult);
          return JSON.parse(text) as ApplicationSummary;
        },
        summarizeResult: (app) => `${app.role} @ ${app.company.name}`,
      });
      out.application = application;
    }

    return out;
  });
}
