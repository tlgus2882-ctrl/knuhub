// A student's GitHub connection (#113), kept in github_connection: a table only the server key
// reads and writes (docs/adr/0002), with its tokens encrypted (./token-crypto.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { gitHubAppConfig, needsRefresh, refreshTokens, revokeGrant, type GitHubAppConfig, type GitHubTokens } from "./app";
import { decryptToken, encryptToken, tokenKey } from "./token-crypto";

type Admin = SupabaseClient<Database>;

/** What the connection needs from this server: the app's settings and the token key. */
export type GitHubSetup = { config: GitHubAppConfig; key: Buffer; fetch?: typeof fetch; now?: Date };

/** This server's GitHub App setup, or null when it is not set up (then the feature is off). */
export function gitHubSetup(): GitHubSetup | null {
  const config = gitHubAppConfig();
  const key = tokenKey();
  return config && key ? { config, key } : null;
}

export async function saveConnection(admin: Admin, userId: string, login: string, tokens: GitHubTokens, { key }: Pick<GitHubSetup, "key">) {
  const { error } = await admin.from("github_connection").upsert({
    user_id: userId,
    github_login: login,
    access_token: encryptToken(tokens.accessToken, key),
    refresh_token: tokens.refreshToken && encryptToken(tokens.refreshToken, key),
    access_expires_at: tokens.accessExpiresAt,
    refresh_expires_at: tokens.refreshExpiresAt,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/**
 * A working access token for the student, renewed first when it is about to expire; null when they
 * have no connection or it can no longer be renewed (then they connect again).
 */
export async function usableToken(admin: Admin, userId: string, setup: GitHubSetup): Promise<string | null> {
  const { config, key, fetch: fetchImpl = fetch, now = new Date() } = setup;
  const { data: row } = await admin.from("github_connection").select("*").eq("user_id", userId).maybeSingle();
  if (!row) return null;
  const accessToken = decryptToken(row.access_token, key);
  if (accessToken && !needsRefresh(row.access_expires_at, now)) return accessToken;

  const refreshToken = row.refresh_token && decryptToken(row.refresh_token, key);
  if (!refreshToken || needsRefresh(row.refresh_expires_at, now)) return null;
  const renewed = await refreshTokens(config, refreshToken, now, fetchImpl);
  if (!renewed) return null;
  await saveConnection(admin, userId, row.github_login, renewed, { key });
  return renewed.accessToken;
}

/**
 * Disconnects: takes back the app's access on GitHub (best effort: the student can also do it on
 * GitHub), then forgets the tokens. Used when they disconnect and when they withdraw.
 */
export async function disconnect(admin: Admin, userId: string, setup: GitHubSetup | null = gitHubSetup()): Promise<void> {
  const { data: row } = await admin.from("github_connection").select("access_token").eq("user_id", userId).maybeSingle();
  if (!row) return;
  const token = setup && decryptToken(row.access_token, setup.key);
  if (setup && token) {
    const revoked = await revokeGrant(setup.config, token, setup.fetch).catch(() => false);
    if (!revoked) console.error("GitHub: revoking the app's access failed", userId);
  }
  const { error } = await admin.from("github_connection").delete().eq("user_id", userId);
  if (error) throw error;
}
