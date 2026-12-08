# C-Life-Bridge OAuth test setup

This guide deploys the isolated OAuth test Worker. It does not change the existing `c-life-bridge` or `c-life-bridge-resources-test` Workers.

## Fixed configuration

- Worker: `c-life-bridge-oauth-test`
- MCP URL: `https://c-life-bridge-oauth-test.xiangtongxinxuan.workers.dev/mcp`
- GitHub callback: `https://c-life-bridge-oauth-test.xiangtongxinxuan.workers.dev/callback`
- Allowed GitHub login: `xiangtongxinxuan-netizen`

## 1. Install the added packages

From the repository root:

```powershell
npm install
```

## 2. Create the OAuth state KV namespace

```powershell
npx wrangler kv namespace create OAUTH_KV
```

Wrangler prints an ID. Replace `REPLACE_WITH_OAUTH_KV_NAMESPACE_ID` in `wrangler.jsonc` with that exact ID. Do not share any secret values.

## 3. Create a GitHub OAuth App

In GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**.

Use:

- Application name: `C-Life-Bridge OAuth Test`
- Homepage URL: `https://c-life-bridge-oauth-test.xiangtongxinxuan.workers.dev`
- Authorization callback URL: `https://c-life-bridge-oauth-test.xiangtongxinxuan.workers.dev/callback`

Create the app. Keep the Client ID and Client Secret private.

## 4. Store secrets in Cloudflare

Run each command and paste the requested value only into the hidden Wrangler prompt:

```powershell
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
```

Generate a random cookie-encryption key locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy that output into the Wrangler prompt:

```powershell
npx wrangler secret put COOKIE_ENCRYPTION_KEY
```

Never paste the Client Secret or cookie key into ChatGPT, a screenshot, or a Git commit.

## 5. Check and deploy

After the KV ID has been saved:

```powershell
npm run type-check
npx wrangler deploy
```

The deploy command should create/update only `c-life-bridge-oauth-test`.

## 6. Verify

Open MCP Inspector and connect to:

```
https://c-life-bridge-oauth-test.xiangtongxinxuan.workers.dev/mcp
```

The OAuth flow should open a browser. Approve the MCP client, sign in with GitHub, and confirm that `get_auth_status` returns:

- `authenticated: true`
- `authorized: true`
- `login: xiangtongxinxuan-netizen`

An account with a different GitHub login must receive HTTP 403 and must not receive an MCP access token.

## Security notes

- The GitHub OAuth scope is limited to `read:user`.
- The GitHub upstream access token is used to read the authenticated account identity during callback and is not included in the MCP token props.
- OAuth state uses a dedicated KV namespace with short-lived state entries.
- The allowlist fails closed if it is empty.
- This is a test deployment, not yet a place to store private life records.
