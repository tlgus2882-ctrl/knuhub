import type { ServerSupabase } from "@/lib/supabase/server";

/**
 * The signed-in user's 제출물 for an assignment, or null: their own, or their team's in a 팀 과제
 * (my_submission() reads the team draw's members at the time of asking).
 */
export async function mySubmissionId(supabase: ServerSupabase, assignmentId: string): Promise<string | null> {
  const { data } = await supabase.rpc("my_submission", { target_assignment: assignmentId });
  return data ?? null;
}

/** An id no row has, for queries that must find nothing when there is no 제출물 yet. */
export const NO_SUBMISSION = "00000000-0000-0000-0000-000000000000";
