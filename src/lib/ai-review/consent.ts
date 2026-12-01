import type { ServerSupabase } from "@/lib/supabase/server";

/** Shown when an AI 기능 is started before agreeing to the AI 전송 안내 (#114). */
export const AI_CONSENT_REQUIRED = "AI 기능을 처음 쓰기 전에 안내를 읽고 동의해 주세요.";

/** Whether the signed-in user agreed to the current AI 전송 안내 (has_ai_consent()). */
export async function hasAiConsent(supabase: ServerSupabase): Promise<boolean> {
  const { data } = await supabase.rpc("has_ai_consent");
  return data === true;
}
