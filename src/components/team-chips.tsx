import { UserChip } from "@/components/user-link";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * The people of one 팀 과제 제출물: "N팀" and a chip per team member (a name-only member gets no link).
 * submission_team() answers only viewers who may see the 제출물.
 */
export async function TeamChips({ submissionId, teamNo }: { submissionId: string; teamNo: number }) {
  const supabase = await createServerSupabase();
  const { data: members } = await supabase.rpc("submission_team", { target_submission: submissionId });

  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-sm font-medium text-primary">{teamNo}팀</span>
      {(members ?? []).map((m) =>
        m.user_id ? (
          <UserChip key={m.user_id} userId={m.user_id} name={m.name} studentNumber={m.student_number} />
        ) : (
          <span key={`guest-${m.name}`} className="rounded-full border px-3 py-1 text-sm">
            {m.name}
          </span>
        ),
      )}
    </span>
  );
}
