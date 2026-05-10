#!/usr/bin/env node
/**
 * diff MCP server. One tool: `diff`.
 *
 * Returns a structured line-by-line diff of two strings using the classic
 * Myers LCS algorithm. Each output entry is { op: 'eq' | 'add' | 'del', text }.
 * Optional unified-diff hunks for human consumption.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.0';

export type DiffOp = 'eq' | 'add' | 'del';
export interface DiffEntry {
  op: DiffOp;
  text: string;
}

/**
 * Compute a line-level diff via Myers LCS (O(n*m) DP, fine for typical inputs).
 * For very large inputs callers should chunk first.
 */
export function diffLines(a: string, b: string): DiffEntry[] {
  const A = a.split('\n');
  const B = b.split('\n');
  const n = A.length;
  const m = B.length;
  // dp[i][j] = LCS length of A[i..] vs B[j..].
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffEntry[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      out.push({ op: 'eq', text: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ op: 'del', text: A[i] });
      i++;
    } else {
      out.push({ op: 'add', text: B[j] });
      j++;
    }
  }
  while (i < n) out.push({ op: 'del', text: A[i++] });
  while (j < m) out.push({ op: 'add', text: B[j++] });
  return out;
}

/**
 * Render a unified-diff style string from a structured diff. No hunk
 * collapsing — every line carries a +/-/space prefix.
 */
export function renderUnified(entries: DiffEntry[]): string {
  return entries
    .map((e) => {
      const p = e.op === 'add' ? '+' : e.op === 'del' ? '-' : ' ';
      return `${p}${e.text}`;
    })
    .join('\n');
}

const server = new Server(
  { name: 'diff', version: VERSION },
  { capabilities: { tools: {} } },
);

const TOOLS = [
  {
    name: 'diff',
    description:
      'Diff two strings line-by-line. Returns structured entries (op + text) and an optional unified-style rendered string.',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'string', description: 'Original text.' },
        b: { type: 'string', description: 'New text.' },
        unified: {
          type: 'boolean',
          default: false,
          description: 'Also include a unified-diff style rendered string.',
        },
      },
      required: ['a', 'b'],
    },
  },
] as const;

interface DiffArgs {
  a: string;
  b: string;
  unified?: boolean;
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name !== 'diff') return errorResult('unknown tool: ' + name);
    const a = args as unknown as DiffArgs;
    const entries = diffLines(a.a, a.b);
    const result: { entries: DiffEntry[]; unified?: string } = { entries };
    if (a.unified) result.unified = renderUnified(entries);
    return jsonResult(result);
  } catch (err) {
    return errorResult('diff failed: ' + (err as Error).message);
  }
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

// Only start the stdio server when run as a script — not when imported by tests.
if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`diff MCP server v${VERSION} ready on stdio\n`);
}
