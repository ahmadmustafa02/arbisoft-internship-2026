import type { Tool } from '@/lib/agent/types';
import { webSearchTool } from '@/lib/agent/tools/webSearch';

/**
 * O(1) name → Tool registry. Add new skills by extending this map.
 */
export const toolRegistry: Readonly<Record<string, Tool>> = {
  [webSearchTool.name]: webSearchTool as Tool,
};

export function getTool(name: string): Tool | undefined {
  return toolRegistry[name];
}

export function listTools(): Tool[] {
  return Object.values(toolRegistry);
}
