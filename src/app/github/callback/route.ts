import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, gitHubLogin, GITHUB_STATE_COOKIE } from "@/lib/github/app";
import { gitHubSetup, saveConnection } from "@/lib/github/connection";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

// GitHub sends the student back here after they let the app act for them. The tokens are saved
// encrypted, with the secret key (github_connection has no browser access, docs/adr/0002).
export async function GET(request: NextRequest) {
  const done = (result: string) => {
    const response = NextResponse.redirect(new URL(`/profile?github=${result}`, request.url));
    response.cookies.delete({ name: GITHUB_STATE_COOKIE, path: "/github" });
    return response;
  };

  const setup = gitHubSetup();
  if (!setup) return done("unavailable");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || !state || state !== request.cookies.get(GITHUB_STATE_COOKIE)?.value) return done("failed");

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  try {
    const tokens = await exchangeCode(setup.config, code);
    const login = tokens && (await gitHubLogin(tokens.accessToken));
    if (!tokens || !login) return done("failed");
    await saveConnection(createAdminSupabase(), user.id, login, tokens, setup);
  } catch (error) {
    console.error("GitHub connect failed", error);
    return done("failed");
  }
  return done("connected");
}
