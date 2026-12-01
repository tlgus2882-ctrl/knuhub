"use server";

import { refresh } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

/** Records that the signed-in user agreed to the current AI 전송 안내. */
export async function agreeToAiNotice(): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("agree_to_ai_notice");
  if (error) console.error("agree_to_ai_notice failed", error.message);
  refresh();
}
