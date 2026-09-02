/**
 * Small MCP client for demos / prompts.md — spawns the stdio server, lists the
 * applications resource, then calls get_application with the first id found.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

import {
  APPLICATIONS_RESOURCE_URI,
  GET_APPLICATION_TOOL,
} from '../mcp/constants.js';

const week5Root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

async function main(): Promise<void> {
  const client = new Client({
    name: 'week-5-demo-client',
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

    const { resources } = await client.listResources();
    console.log('Resources:');
    for (const resource of resources) {
      console.log(`- ${resource.name}: ${resource.uri}`);
    }

    const { tools } = await client.listTools();
    console.log('\nTools:');
    for (const tool of tools) {
      console.log(`- ${tool.name}: ${tool.description ?? ''}`);
    }

    const read = await client.readResource({
      uri: APPLICATIONS_RESOURCE_URI,
    });
    const textBlock = read.contents.find(
      (c): c is { uri: string; text: string } =>
        'text' in c && typeof c.text === 'string',
    );
    if (!textBlock) {
      throw new Error('Resource read returned no text content');
    }

    const parsed = JSON.parse(textBlock.text) as {
      count: number;
      applications: { id: string; role: string; company: { name: string } }[];
    };
    console.log(`\nResource applications count: ${parsed.count}`);

    if (parsed.applications.length === 0) {
      console.log(
        'No applications in DB — seed Week 1 data, then re-run this demo.',
      );
      return;
    }

    const first = parsed.applications[0];
    if (!first) {
      throw new Error('Expected at least one application after count check');
    }

    console.log(`Calling ${GET_APPLICATION_TOOL} id=${first.id}…`);
    const toolResult = await client.callTool({
      name: GET_APPLICATION_TOOL,
      arguments: { id: first.id },
    });

    const content = toolResult.content;
    if (!Array.isArray(content)) {
      throw new Error('Unexpected tool result shape');
    }
    for (const block of content) {
      if (
        typeof block === 'object' &&
        block !== null &&
        'type' in block &&
        block.type === 'text' &&
        'text' in block
      ) {
        console.log('\nTool result:\n', block.text);
      }
    }

    if (toolResult.isError) {
      throw new Error('get_application returned isError=true');
    }

    console.log('\nPASS: listed resource and called get_application');
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
