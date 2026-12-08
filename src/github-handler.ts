import type { AuthRequest, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { Hono } from "hono";
import { Octokit } from "octokit";
import { fetchUpstreamAuthToken, getUpstreamAuthorizeUrl, type Props } from "./utils";
import {
  addApprovedClient,
  bindStateToSession,
  createOAuthState,
  generateCSRFProtection,
  isClientApproved,
  OAuthError,
  renderApprovalDialog,
  validateCSRFToken,
  validateOAuthState,
} from "./workers-oauth-utils";

const app = new Hono<{ Bindings: Env & { OAUTH_PROVIDER: OAuthHelpers } }>();

app.get("/authorize", async (c) => {
  const oauthReqInfo = await c.env.OAUTH_PROVIDER.parseAuthRequest(c.req.raw);
  const { clientId } = oauthReqInfo;
  if (!clientId) return c.text("Invalid OAuth request", 400);

  if (await isClientApproved(c.req.raw, clientId, c.env.COOKIE_ENCRYPTION_KEY)) {
    const { stateToken } = await createOAuthState(oauthReqInfo, c.env.OAUTH_KV);
    const { setCookie } = await bindStateToSession(stateToken);
    return redirectToGitHub(c.req.raw, stateToken, new Headers({ "Set-Cookie": setCookie }), c.env.GITHUB_CLIENT_ID);
  }

  const { token: csrfToken, setCookie } = generateCSRFProtection();
  return renderApprovalDialog(c.req.raw, {
    client: await c.env.OAUTH_PROVIDER.lookupClient(clientId),
    csrfToken,
    server: {
      name: "C-Life-Bridge",
      description: "Private personal MCP bridge. Only the configured GitHub account is allowed.",
    },
    setCookie,
    state: { oauthReqInfo },
  });
});

app.post("/authorize", async (c) => {
  try {
    const formData = await c.req.raw.formData();
    const { clearCookie: csrfClearCookie } = validateCSRFToken(formData, c.req.raw);

    const encodedState = formData.get("state");
    if (typeof encodedState !== "string" || !encodedState) {
      return c.text("Missing authorization state", 400);
    }

    let state: { oauthReqInfo?: AuthRequest };
    try {
      state = JSON.parse(atob(encodedState));
    } catch {
      return c.text("Invalid authorization state", 400);
    }

    const oauthReqInfo = state.oauthReqInfo;
    if (!oauthReqInfo?.clientId) return c.text("Invalid OAuth request", 400);

    const approvedCookie = await addApprovedClient(
      c.req.raw,
      oauthReqInfo.clientId,
      c.env.COOKIE_ENCRYPTION_KEY,
    );
    const { stateToken } = await createOAuthState(oauthReqInfo, c.env.OAUTH_KV);
    const { setCookie: sessionCookie } = await bindStateToSession(stateToken);

    const headers = new Headers();
    headers.append("Set-Cookie", approvedCookie);
    headers.append("Set-Cookie", sessionCookie);
    headers.append("Set-Cookie", csrfClearCookie);
    return redirectToGitHub(c.req.raw, stateToken, headers, c.env.GITHUB_CLIENT_ID);
  } catch (error) {
    if (error instanceof OAuthError) return error.toResponse();
    console.error("OAuth authorization approval failed:", error);
    return c.text("Authorization could not be completed", 500);
  }
});

app.get("/callback", async (c) => {
  let oauthReqInfo: AuthRequest;
  let clearSessionCookie: string;

  try {
    const state = await validateOAuthState(c.req.raw, c.env.OAUTH_KV);
    oauthReqInfo = state.oauthReqInfo;
    clearSessionCookie = state.clearCookie;
  } catch (error) {
    if (error instanceof OAuthError) return error.toResponse();
    console.error("OAuth state validation failed:", error);
    return c.text("Invalid OAuth state", 400);
  }

  if (!oauthReqInfo.clientId) return c.text("Invalid OAuth request", 400);

  const [accessToken, tokenError] = await fetchUpstreamAuthToken({
    client_id: c.env.GITHUB_CLIENT_ID,
    client_secret: c.env.GITHUB_CLIENT_SECRET,
    code: c.req.query("code"),
    redirect_uri: new URL("/callback", c.req.url).href,
    upstream_url: "https://github.com/login/oauth/access_token",
  });
  if (tokenError || !accessToken) {
    return new Response("GitHub authentication failed", {
      status: 502,
      headers: { "Set-Cookie": clearSessionCookie },
    });
  }

  try {
    const user = await new Octokit({ auth: accessToken }).rest.users.getAuthenticated();
    const login = user.data.login.toLowerCase();
    const allowedLogin = (c.env.ALLOWED_GITHUB_LOGIN || "").trim().toLowerCase();

    // Fail closed: an empty allowlist never grants access.
    if (!allowedLogin || login !== allowedLogin) {
      return new Response("This GitHub account is not authorized to access C-Life-Bridge.", {
        status: 403,
        headers: { "Set-Cookie": clearSessionCookie },
      });
    }

    // Do not retain the upstream GitHub access token in the MCP token.
    const props: Props = { login, name: user.data.name || login };
    const { redirectTo } = await c.env.OAUTH_PROVIDER.completeAuthorization({
      metadata: { label: props.name },
      props,
      request: oauthReqInfo,
      scope: oauthReqInfo.scope,
      userId: login,
    });

    const headers = new Headers({ Location: redirectTo });
    headers.append("Set-Cookie", clearSessionCookie);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    console.error("GitHub identity verification failed:", error);
    return new Response("GitHub identity verification failed", {
      status: 502,
      headers: { "Set-Cookie": clearSessionCookie },
    });
  }
});

function redirectToGitHub(
  request: Request,
  stateToken: string,
  headers: Headers,
  clientId: string,
): Response {
  const location = getUpstreamAuthorizeUrl({
    client_id: clientId,
    redirect_uri: new URL("/callback", request.url).href,
    scope: "read:user",
    state: stateToken,
    upstream_url: "https://github.com/login/oauth/authorize",
  });
  headers.set("Location", location);
  return new Response(null, { status: 302, headers });
}

export { app as GitHubHandler };
