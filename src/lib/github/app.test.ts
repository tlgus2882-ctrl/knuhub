import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { downloadGitHubArchive } from "@/lib/submissions/github";
import { exchangeCode, needsRefresh, refreshTokens, revokeGrant } from "./app";
import { decryptToken, encryptToken, tokenKey } from "./token-crypto";

const CONFIG = { clientId: "Iv1.app", clientSecret: "secret", slug: "knu-hub" };
const NOW = new Date("2026-12-01T00:00:00Z");

/** A fetch that answers with `respond` and records each request. */
function fakeFetch(respond: (url: string, init: RequestInit) => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    return respond(url, init);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

describe("GitHub 토큰", () => {
  it("로그인 뒤 받은 코드를 토큰으로 바꾸고, 만료 시각을 계산한다", async () => {
    const { fetchImpl, calls } = fakeFetch(() =>
      Response.json({ access_token: "ghu_a", expires_in: 28800, refresh_token: "ghr_a", refresh_token_expires_in: 15897600 }),
    );

    expect(await exchangeCode(CONFIG, "code-1", NOW, fetchImpl)).toEqual({
      accessToken: "ghu_a",
      refreshToken: "ghr_a",
      accessExpiresAt: "2026-12-01T08:00:00.000Z",
      refreshExpiresAt: "2027-06-03T00:00:00.000Z",
    });
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ client_id: "Iv1.app", client_secret: "secret", code: "code-1" });
  });

  it("갱신 토큰으로 새 토큰을 받고, GitHub이 거절하면(200에 error) 없다고 알린다", async () => {
    const ok = fakeFetch(() => Response.json({ access_token: "ghu_b", expires_in: 60, refresh_token: "ghr_b" }));
    expect(await refreshTokens(CONFIG, "ghr_a", NOW, ok.fetchImpl)).toMatchObject({ accessToken: "ghu_b", refreshToken: "ghr_b" });
    expect(JSON.parse(String(ok.calls[0].init.body))).toMatchObject({ grant_type: "refresh_token", refresh_token: "ghr_a" });

    const refused = fakeFetch(() => Response.json({ error: "bad_refresh_token" }));
    expect(await refreshTokens(CONFIG, "ghr_old", NOW, refused.fetchImpl)).toBeNull();
  });

  it("만료 5분 전부터 갱신한다", () => {
    expect(needsRefresh("2026-12-01T00:04:00Z", NOW)).toBe(true);
    expect(needsRefresh("2026-12-01T00:10:00Z", NOW)).toBe(false);
    expect(needsRefresh(null, NOW)).toBe(false);
  });

  it("연결을 끊으면 앱의 권한을 GitHub에서 취소한다 (이미 취소됐어도 끊긴 것으로 본다)", async () => {
    const { fetchImpl, calls } = fakeFetch(() => new Response(null, { status: 204 }));
    expect(await revokeGrant(CONFIG, "ghu_a", fetchImpl)).toBe(true);
    expect(calls[0].url).toBe("https://api.github.com/applications/Iv1.app/grant");
    expect(calls[0].init.method).toBe("DELETE");
    expect(await revokeGrant(CONFIG, "ghu_a", fakeFetch(() => new Response(null, { status: 404 })).fetchImpl)).toBe(true);
    expect(await revokeGrant(CONFIG, "ghu_a", fakeFetch(() => new Response(null, { status: 500 })).fetchImpl)).toBe(false);
  });

  it("토큰은 서버 키로 암호화해 두고, 다른 키나 고친 값으로는 풀리지 않는다", () => {
    const key = randomBytes(32);
    const sealed = encryptToken("ghu_secret", key);

    expect(sealed).not.toContain("ghu_secret");
    expect(decryptToken(sealed, key)).toBe("ghu_secret");
    expect(decryptToken(sealed, randomBytes(32))).toBeNull();
    expect(decryptToken(sealed.slice(0, -4) + "AAAA", key)).toBeNull();
    expect(tokenKey(key.toString("base64"))).toEqual(key);
    expect(tokenKey("too-short")).toBeNull();
  });
});

describe("비공개 저장소 압축 파일 받기", () => {
  const zip = zipSync({ "repo-main/main.py": strToU8("print(1)\n") });

  it("토큰이 있으면 API의 zipball을 토큰과 함께 받는다", async () => {
    const { fetchImpl, calls } = fakeFetch(() => new Response(zip));

    const archive = await downloadGitHubArchive({ owner: "me", repo: "secret", branch: "dev" }, { token: "ghu_a", fetch: fetchImpl });

    expect(archive).toEqual({ ok: true, zip });
    expect(calls[0].url).toBe("https://api.github.com/repos/me/secret/zipball/refs/heads/dev");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer ghu_a");
  });

  it("앱에 허락하지 않은 저장소(404)는 찾지 못했다고 알린다", async () => {
    const { fetchImpl } = fakeFetch(() => new Response(null, { status: 404 }));

    expect(await downloadGitHubArchive({ owner: "me", repo: "secret", branch: null }, { token: "ghu_a", fetch: fetchImpl })).toEqual({
      ok: false,
      reason: "repo-not-found",
    });
  });
});
