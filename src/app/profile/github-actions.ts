"use server";

import { redirect } from "next/navigation";
import { disconnect } from "@/lib/github/connection";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/** 연결 끊기: takes back the app's access on GitHub and forgets the tokens. */
export async function disconnectGitHub(): Promise<void> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await disconnect(createAdminSupabase(), user.id);
  redirect("/profile?github=disconnected");
}
