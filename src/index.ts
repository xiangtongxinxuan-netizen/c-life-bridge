import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

const SERVER_NAME = "C-Life-Bridge";
const SERVER_VERSION = "0.1.0";

function createServer() {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Lightweight connectivity check. Does not access or modify user data.
  server.registerTool(
    "ping",
    {
      title: "Ping server",
      description: "Check whether the C-Life-Bridge MCP server is reachable.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "ok",
            server: SERVER_NAME,
            version: SERVER_VERSION,
            message: "pong",
          }),
        },
      ],
    }),
  );

  // Returns the Worker runtime's current UTC time.
  server.registerTool(
    "get_server_time",
    {
      title: "Get server time",
      description: "Return the current server time in UTC (ISO 8601).",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [
        {
          type: "text",
          text: new Date().toISOString(),
        },
      ],
    }),
  );

  // Static test text only. No personal notes or external storage are read.
  server.registerTool(
    "get_test_note",
    {
      title: "Get test note",
      description: "Read a fixed, non-sensitive test note from C-Life-Bridge.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [
        {
          type: "text",
          text: "C-Life-Bridge test note: the remote MCP server is responding. This is public test content, not a personal memory or private record.",
        },
      ],
    }),
  );

  // Generates a fresh random value on every call to help verify live tool execution.
  // This value is a diagnostic nonce, NOT an authentication credential.
  server.registerTool(
    "get_test_nonce",
    {
      title: "Generate test nonce",
      description: "Generate a fresh diagnostic nonce to verify a live MCP tool call. It is not an authentication token.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            nonce: crypto.randomUUID(),
            generated_at: new Date().toISOString(),
            purpose: "diagnostic-only",
            is_auth_token: false,
          }),
        },
      ],
    }),
  );

  // A synthetic, read-only resource used to verify MCP resource listing and reading.
  // Contains no personal data and does not access external storage.
  server.registerResource(
    "demo-today",
    "life://demo/today",
    {
      description: "A synthetic example of a daily life record. Contains no personal data.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              date: "2026-12-08",
              activities: [
                { time: "09:00", activity: "morning_walk" },
                { time: "14:00", activity: "reading" },
              ],
              source: "synthetic_demo",
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
