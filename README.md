# diff-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/diff-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/diff-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

MCP server: structured line-by-line diff between two strings. Returns each
line tagged `eq`, `add`, or `del`, plus an optional unified-diff style
rendered string. Pure JS — no `git` required.

## Tool

### `diff`

```json
{ "a": "a\nb\nc", "b": "a\nB\nc", "unified": true }
```

→

```json
{
  "entries": [
    { "op": "eq",  "text": "a" },
    { "op": "del", "text": "b" },
    { "op": "add", "text": "B" },
    { "op": "eq",  "text": "c" }
  ],
  "unified": " a\n-b\n+B\n c"
}
```

Built on Myers' LCS — O(n*m) — fine for typical inputs (a few thousand lines
each side). For very large blobs, chunk first.

## Configure

```json
{ "mcpServers": { "diff": { "command": "npx", "args": ["-y", "@mukundakatta/diff-mcp"] } } }
```

## License

MIT.
