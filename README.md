# C-Life-Bridge

A minimal remote MCP server for the LIFE BRIDGE project, built on Cloudflare Workers.

## Current scope: C-MCP first connection test

This first version exposes four diagnostic tools:

- `ping` — confirms that the MCP server responds.
- `get_server_time` — returns the Worker runtime's current UTC time.
- `get_test_note` — returns a fixed, non-sensitive test string.
- `get_test_nonce` — generates a fresh random diagnostic value for each call.

These tools do not read personal data, access third-party accounts, or perform write actions.

## Technology

- Cloudflare Workers
- Model Context Protocol (MCP)
- Cloudflare Agents MCP server adapter
- TypeScript
- Streamable HTTP via the Cloudflare MCP handler

The implementation follows the structure of Cloudflare's official `remote-mcp-authless` example:
https://github.com/cloudflare/ai/tree/main/demos/remote-mcp-authless

## Local development

Requirements: a recent Node.js LTS release and npm.

```bash
npm install
npm run dev
```

The local MCP endpoint is normally:

```
http://localhost:8787/mcp
```

## Deploy to Cloudflare Workers

Authenticate Wrangler with the intended Cloudflare account, then run:

```bash
npx wrangler deploy
```

The deployed MCP endpoint will use the Worker URL with the `/mcp` path, for example:

```
https://c-life-bridge.<your-account-subdomain>.workers.dev/mcp
```

Do not assume the example hostname is your actual deployment URL; copy the URL shown by Cloudflare after deployment.

## Connect to ChatGPT

In ChatGPT, open Plugins and choose **Add custom MCP server**.

- Name: `C-Life-Bridge`
- Connection: Server URL
- Server URL: the deployed Worker URL ending in `/mcp`
- Authentication: no authentication, only if the ChatGPT interface offers that option and the server is still limited to public diagnostic tools.

Then create the plugin and test the four tools in a new conversation.

## Security boundary

**This initial server is intentionally unauthenticated and must be treated as public.**

Anyone who obtains its URL may be able to call its diagnostic tools. Do not add personal notes, chat history, credentials, account cookies, private files, or tools that send messages, make purchases, or modify data until authentication and authorization have been implemented and tested.

The value returned by `get_test_nonce` is only a diagnostic nonce. It is not a password, API key, session token, or proof of user identity.

## Cost boundary

This repository contains application code only. It does not upgrade the Cloudflare plan, add a payment method, purchase a domain, or create paid resources. Review Cloudflare's current plan limits before deployment and monitor usage in the dashboard.

## Project status

- [x] Initial read-only diagnostic MCP implementation
- [x] Cloudflare dependency installation and deployment
- [x] Live endpoint verification: all four diagnostic tools called successfully
- [x] ChatGPT custom MCP connection
- [x] Android ChatGPT client verification
- [ ] MCP Inspector protocol, schema, and error-path audit
- [ ] Tool annotations review
- [ ] Authentication and authorization design before private-data integration
- [ ] Android Sharesheet proof of concept
- [ ] Xiaohongshu read-only content retrieval research and end-to-end test

See [docs/RESEARCH-ROADMAP.md](docs/RESEARCH-ROADMAP.md) for the tutorial sequence, open-source project comparison, mobile-first options, and cost/security boundaries.
