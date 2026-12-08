import { env } from "cloudflare:workers";
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { z } from "zod";
import { GitHubHandler } from "./github-handler";
import type { Props } from "./utils";

const SERVER_NAME = "C-Life-Bridge";
const SERVER_VERSION = "0.2.0";

function createServer() {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });
  const auth = getMcpAuthContext();
  const props = auth?.props as Props | undefined;
  const allowedLogin = (env.ALLOWED_GITHUB_LOGIN || "").trim().toLowerCase();

  // Fail closed if the request has no verified identity or the identity is not allowlisted.
  if (!props?.login || !allowedLogin || props.login.toLowerCase() !== allowedLogin) {
    server.registerTool(
      "authorization_required",
      {
        title: "Authorization required",
        description: "The authenticated GitHub identity is not authorized for this private MCP server.",
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async () => ({
        content: [{ type: "text", text: "Access denied. Authenticate with the authorized GitHub account." }],
        isError: true,
      }),
    );
    return server;
  }

  server.registerTool(
    "get_auth_status",
    {
      title: "Get authorization status",
      description: "Return the authenticated GitHub login and the access status for C-Life-Bridge.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [{
        type: "text",
        text: JSON.stringify({
          authenticated: true,
          authorized: true,
          provider: "github",
          login: props.login,
          server: SERVER_NAME,
          version: SERVER_VERSION,
        }),
      }],
    }),
  );

  server.registerTool(
    "ping",
    {
      title: "Ping server",
      description: "Check whether the authenticated C-Life-Bridge MCP server is reachable.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [{
        type: "text",
        text: JSON.stringify({
          status: "ok",
          server: SERVER_NAME,
          version: SERVER_VERSION,
          message: "pong",
        }),
      }],
    }),
  );

  server.registerTool(
    "get_server_time",
    {
      title: "Get server time",
      description: "Return the current server time in UTC (ISO 8601).",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [{ type: "text", text: new Date().toISOString() }],
    }),
  );

  server.registerTool(
    "get_test_note",
    {
      title: "Get test note",
      description: "Read a fixed, non-sensitive test note from C-Life-Bridge.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [{
        type: "text",
        text: "C-Life-Bridge authenticated test note: the OAuth-protected MCP server is responding. This is public test content, not a personal memory or private record.",
      }],
    }),
  );

  server.registerTool(
    "get_test_nonce",
    {
      title: "Generate test nonce",
      description: "Generate a fresh diagnostic nonce. It is not an authentication token.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => ({
      content: [{
        type: "text",
        text: JSON.stringify({
          nonce: crypto.randomUUID(),
          generated_at: new Date().toISOString(),
          purpose: "diagnostic-only",
          is_auth_token: false,
        }),
      }],
    }),
  );

  server.registerResource(
    "demo-today",
    "life://demo/today",
    {
      description: "A synthetic example of a daily life record. Contains no personal data.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{
        uri: uri.href,
        mimeType: "application/json",
        text: JSON.stringify({
          date: "2026-12-08",
          activities: [
            { time: "09:00", activity: "morning_walk" },
            { time: "14:00", activity: "reading" },
          ],
          source: "synthetic_demo",
        }, null, 2),
      }],
    }),
  );

  return server;
}

const mcpHandler = createMcpHandler(createServer);
const apiHandler = {
  fetch(request: Request, bindings: Env, ctx: ExecutionContext) {
    return mcpHandler(request, bindings, ctx);
  },
} satisfies ExportedHandler<Env>;

export default new OAuthProvider<Env>({
  apiHandler,
  apiRoute: "/mcp",
  authorizeEndpoint: "/authorize",
  clientRegistrationEndpoint: "/register",
  defaultHandler: GitHubHandler as any,
  tokenEndpoint: "/token",
  resourceMetadata: { resource: env.MCP_RESOURCE },
});
