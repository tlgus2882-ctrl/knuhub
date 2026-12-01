import type { ServerSupabase } from "@/lib/supabase/server";

/** The 과목's published 팀 추첨, newest first: the ones a 팀 과제 may use. */
export async function publishedTeamDraws(supabase: ServerSupabase, courseId: string) {
  const { data } = await supabase
    .from("team_draw")
    .select("post_id, published_at, post(title)")
    .eq("course_id", courseId)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  return (data ?? []).map((d) => ({ postId: d.post_id, title: d.post?.title ?? "팀 추첨" }));
}
