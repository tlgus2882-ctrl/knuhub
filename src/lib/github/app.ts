// The GitHub App students connect to submit private repositories (#113). It asks for
// Contents: Read-only, and students pick which repositories it may read when installing it.
// Calls take `fetch` so they are tested with made-up GitHub answers.

export type GitHubAppConfig = { clientId: string; clientSecret: string; slug: string };

/** The app's settings from the environment, or null when the app is not set up on this server. */
export function gitHubAppConfig(env: NodeJS.ProcessEnv = process.env): GitHubAppConfig | null {
  const { GITHUB_APP_CLIENT_ID: clientId, GITHUB_APP_CLIENT_SECRET: clientSecret, GITHUB_APP_SLUG: slug } = env;
  return clientId && clientSecret && slug ? { clientId, clientSecret, slug } : null;
}

/** A user access token and what renews it. Expiry is null when GitHub did not set one. */
export type GitHubTokens = {
  accessToken: string;
  refreshToken: string | null;
  accessExpiresAt: string | null;
  refreshExpiresAt: string | null;
};

/** Remembers the GitHub sign-in this site started, so the callback accepts only its own answer (CSRF). */
export const GITHUB_STATE_COOKIE = "github_oauth_state";

type Fetch = typeof fetch;
const TIMEOUT_MS = 15_000;

/** Where the student signs in to GitHub and lets the app act for them. */
export function authorizeUrl(config: GitHubAppConfig, state: string, redirectUri: string): string {
  const query = new URLSearchParams({ client_id: config.clientId, state, redirect_uri: redirectUri });
  return `https://github.com/login/oauth/authorize?${query}`;
}

/** Where the student picks the repositories the app may read. */
export function installUrl(config: GitHubAppConfig): string {
  return `https://github.com/apps/${encodeURIComponent(config.slug)}/installations/new`;
}

/** Turns the code GitHub sent back after sign-in into tokens. */
export function exchangeCode(config: GitHubAppConfig, code: string, now = new Date(), fetchImpl: Fetch = fetch) {
  return tokenRequest(config, { code }, now, fetchImpl);
}

/** New tokens from the refresh token (user access tokens expire after a few hours). */
export function refreshTokens(config: GitHubAppConfig, refreshToken: string, now = new Date(), fetchImpl: Fetch = fetch) {
  return tokenRequest(config, { grant_type: "refresh_token", refresh_token: refreshToken }, now, fetchImpl);
}

async function tokenRequest(config: GitHubAppConfig, fields: Record<string, string>, now: Date, fetchImpl: Fetch): Promise<GitHubTokens | null> {
  const response = await fetchImpl("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, ...fields }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) return null;
  // GitHub answers 200 with an `error` field for a bad or used code.
  const body = (await response.json()) as Record<string, unknown>;
  if (typeof body.access_token !== "string") return null;
  const after = (seconds: unknown) => (typeof seconds === "number" ? new Date(now.getTime() + seconds * 1000).toISOString() : null);
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
    accessExpiresAt: after(body.expires_in),
    refreshExpiresAt: after(body.refresh_token_expires_in),
  };
}

/** The GitHub user name the token belongs to. */
export async function gitHubLogin(accessToken: string, fetchImpl: Fetch = fetch): Promise<string | null> {
  const response = await fetchImpl("https://api.github.com/user", {
    headers: { accept: "application/vnd.github+json", authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { login?: unknown };
  return typeof body.login === "string" ? body.login : null;
}

/** Takes back everything the student allowed the app on GitHub (all its tokens stop working). */
export async function revokeGrant(config: GitHubAppConfig, accessToken: string, fetchImpl: Fetch = fetch): Promise<boolean> {
  const response = await fetchImpl(`https://api.github.com/applications/${encodeURIComponent(config.clientId)}/grant`, {
    method: "DELETE",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ access_token: accessToken }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  // 404: already revoked on GitHub (e.g. the student did it there).
  return response.status === 204 || response.status === 404;
}

/** Whether a token expiring at `expiresAt` should be renewed before use (a few minutes early). */
export function needsRefresh(expiresAt: string | null, now = new Date()): boolean {
  return expiresAt !== null && Date.parse(expiresAt) - now.getTime() < 5 * 60 * 1000;
}
