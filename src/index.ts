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
      description: "Check whether the C-Life-Bridge MCP server is reachable.",
      inputSchema: z.object({}),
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
      description: "Return the current server time in UTC (ISO 8601).",
      inputSchema: z.object({}),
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
      description: "Read a fixed, non-sensitive test note from C-Life-Bridge.",
      inputSchema: z.object({}),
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
      description: "Generate a fresh diagnostic nonce to verify a live MCP tool call. It is not an authentication token.",
      inputSchema: z.object({}),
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

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
