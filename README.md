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

## OAuth test branch

Branch: `c-life-03-github-oauth`

This branch adds a separate test Worker named `c-life-bridge-oauth-test`. It does not overwrite the existing public diagnostic Worker.

- GitHub OAuth 2.1 is used for sign-in.
- Only the verified GitHub login `xiangtongxinxuan-netizen` is allowlisted.
- GitHub's upstream access token is used only to identify the account during the callback; it is not retained in the MCP authorization props.
- MCP tools are exposed only after the allowlisted identity is verified.
- OAuth state is stored in a dedicated Cloudflare KV namespace.
- Client ID, Client Secret, and cookie encryption key must be stored as Wrangler secrets, never committed to Git.

See [docs/OAUTH-SETUP.md](docs/OAUTH-SETUP.md) for the short deployment sequence.

## Security boundary

The existing `c-life-bridge-resources-test` endpoint is still the original unauthenticated diagnostic server. Keep it limited to non-sensitive test tools. Do not add personal notes, chat history, credentials, account cookies, private files, or tools that send messages, make purchases, or modify data to that endpoint.

The OAuth branch is not deployed until the KV namespace and three required secrets are configured. Do not paste secret values into chat or commit them to the repository.

## Cost boundary

This branch uses Cloudflare Workers and KV plus GitHub OAuth. It does not require OpenAI API credits or an external OAuth SaaS subscription. Cloudflare usage is still subject to the account's current plan limits and any applicable overage charges; check the dashboard before enabling paid resources.

## Project status

- [x] Initial read-only diagnostic MCP implementation
- [x] Cloudflare dependency installation and deployment
- [x] Live endpoint verification: all four diagnostic tools called successfully
- [x] ChatGPT custom MCP connection
- [x] Android ChatGPT client verification
- [x] OAuth implementation prepared on an isolated branch
- [ ] Create the OAuth KV namespace and configure its ID
- [ ] Create GitHub OAuth App and configure Wrangler secrets
- [ ] Deploy and test OAuth-protected MCP endpoint
- [ ] Verify authorized and unauthorized GitHub accounts
- [ ] Confirm ChatGPT custom MCP OAuth compatibility for the current account
- [ ] Android Sharesheet proof of concept
- [ ] Xiaohongshu read-only content retrieval research and end-to-end test

See [docs/RESEARCH-ROADMAP.md](docs/RESEARCH-ROADMAP.md) for the tutorial sequence, open-source project comparison, mobile-first options, and cost/security boundaries.
