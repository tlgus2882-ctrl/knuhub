import { AuthorCard } from "@/components/author-card";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * 작성자 카드 of a 팀 과제 제출물: one per team member, each showing contacts as far as their own
 * 연락처 공개 범위 allows. A name-only member shows just the name. The team is read now, so a member
 * the professor moved shows up on their new team's 제출물.
 */
export async function TeamAuthorCards({ submissionId, teamNo }: { submissionId: string; teamNo: number }) {
  const supabase = await createServerSupabase();
  const { data: members } = await supabase.rpc("submission_team", { target_submission: submissionId });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{teamNo}팀</p>
      <div className="grid gap-2 md:grid-cols-2">
        {(members ?? []).map((m, i) =>
          m.user_id ? (
            <AuthorCard key={m.user_id} authorId={m.user_id} name={m.name} studentNumber={m.student_number} />
          ) : (
            <div key={`guest-${i}`} className="flex items-center gap-3 rounded-xl border p-4 text-sm">
              <span className="font-medium">{m.name}</span>
              <span className="text-muted-foreground">이름만 더한 팀원</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
