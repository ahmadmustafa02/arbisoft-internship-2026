import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';

import {
  applicationIdSchema,
  getApplicationById,
  listApplications,
} from '../applications/service.js';
import { resolveDatabaseUrl } from '../db/prisma.js';
import {
  APPLICATIONS_RESOURCE_URI,
  GET_APPLICATION_TOOL,
} from './constants.js';

/**
 * Factory used by stdio (and later by the Node demo client transport).
 * stdout is reserved for MCP JSON-RPC — log only to stderr.
 */
export function createApplicationsMcpServer(): McpServer {
  const server = new McpServer({
    name: 'arbisoft-applications',
    version: '1.0.0',
  });

  server.registerResource(
    'job-applications',
    APPLICATIONS_RESOURCE_URI,
    {
      title: 'Job applications',
      description:
        'Read-only list of job applications from the Week 1 Prisma/SQLite database.',
      mimeType: 'application/json',
    },
    async (uri) => {
      try {
        const apps = await listApplications();
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  count: apps.length,
                  applications: apps,
                },
                null,
                2,
              ),
            },
          ],
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Resource read failed';
        console.error('[mcp] resource job-applications error:', message);
        throw error;
      }
    },
  );

  server.registerTool(
    GET_APPLICATION_TOOL,
    {
      description:
        'Get a single job application by id from the Week 1 Applications database.',
      inputSchema: z.object({
        id: applicationIdSchema.describe('Application cuid id'),
      }),
    },
    async ({ id }) => {
      try {
        const app = await getApplicationById(id);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(app, null, 2),
            },
          ],
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'get_application failed';
        console.error('[mcp] tool get_application error:', message);
        return {
          content: [{ type: 'text' as const, text: message }],
          isError: true,
        };
      }
    },
  );

  return server;
}

void serveStdio(createApplicationsMcpServer);
console.error(
  `arbisoft-applications MCP server on stdio (db=${resolveDatabaseUrl()})`,
);
