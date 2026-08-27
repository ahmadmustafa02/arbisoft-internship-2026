import type { Tool } from '@/lib/agent/types';
import { readFileTool } from '@/lib/agent/tools/readFile';
import { webSearchTool } from '@/lib/agent/tools/webSearch';

/**
 * O(1) name → Tool registry. Add new skills by extending this map.
 */
export const toolRegistry: Readonly<Record<string, Tool>> = {
  [webSearchTool.name]: webSearchTool as Tool,
  [readFileTool.name]: readFileTool as Tool,
};

export function getTool(name: string): Tool | undefined {
  return toolRegistry[name];
}

export function listTools(): Tool[] {
  return Object.values(toolRegistry);
}
