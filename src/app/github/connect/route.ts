import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, GITHUB_STATE_COOKIE } from "@/lib/github/app";
import { gitHubSetup } from "@/lib/github/connection";
import { createServerSupabase } from "@/lib/supabase/server";

// 프로필 → "GitHub 계정 연결" (#113): sends the signed-in student to GitHub to let the app act for them.
export async function GET(request: NextRequest) {
  const setup = gitHubSetup();
  if (!setup) return NextResponse.redirect(new URL("/profile?github=unavailable", request.url));
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  const state = randomUUID();
  const response = NextResponse.redirect(authorizeUrl(setup.config, state, new URL("/github/callback", request.url).toString()));
  response.cookies.set(GITHUB_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    maxAge: 10 * 60,
    path: "/github",
  });
  return response;
}
