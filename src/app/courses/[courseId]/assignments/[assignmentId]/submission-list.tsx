import { createServerSupabase } from "@/lib/supabase/server";
import { formatKst } from "@/lib/time";
import { Code } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { TeamChips } from "@/components/team-chips";
import { UserChip } from "@/components/user-link";
import { mySubmissionId } from "@/lib/submissions/my-submission";
import { LateBadge } from "./late-badge";
import { SubmissionFileList } from "./submission-files";
import { RecommendedBadge } from "@/app/recommendations/recommended-badge";
import { submissionFileHrefs, submissionHref } from "./submissions/submission-href";

type Props = {
  courseId: string;
  assignmentId: string;
  /** The viewer is a 수강생: their own (their team's) 제출물 is left out, since "내 제출물" already shows it. */
  viewerId?: string;
  /** The 마감: later 제출물 get a 지각 badge. */
  dueAt: string;
};

// Every 제출물 of the assignment the viewer may see. Which ones that is
// (마감일, 공개 범위, role) is decided by RLS alone (docs/adr/0002).
export async function SubmissionList({ courseId, assignmentId, viewerId, dueAt }: Props) {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("submission")
    .select("id, submitted_at, student_id, team_no, profile(name, student_number), submission_file(path, size, storage_path), recommendation(submission_id)")
    .eq("assignment_id", assignmentId);
  const mine = viewerId ? await mySubmissionId(supabase, assignmentId) : null;
  if (mine) query = query.neq("id", mine);
  const { data: submissions } = await query.order("submitted_at");

  const rows = submissions ?? [];

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">
        {viewerId ? "다른 사람의 제출물" : "제출물"} <span className="text-muted-foreground">{rows.length}</span>
      </h2>
      {rows.length ? (
        <ul className="flex flex-col divide-y rounded-xl border">
          {rows.map((submission) => (
            <li key={submission.id} className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {submission.team_no ? (
                  <TeamChips submissionId={submission.id} teamNo={submission.team_no} />
                ) : (
                  <UserChip
                    userId={submission.student_id}
                    name={submission.profile?.name ?? "알 수 없음"}
                    studentNumber={submission.profile?.student_number ?? null}
                  />
                )}
                {submission.recommendation && <RecommendedBadge />}
                <span className="order-last basis-full text-sm text-muted-foreground sm:order-none sm:basis-auto">
                  {formatKst(submission.submitted_at)} <LateBadge submittedAt={submission.submitted_at} dueAt={dueAt} />
                </span>
                <Link
                  href={submissionHref(courseId, assignmentId, submission.id)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "ml-auto border-primary/40 text-primary hover:bg-primary/5 hover:text-primary",
                  )}
                >
                  <Code aria-hidden />
                  제출물 보기
                </Link>
              </div>
              <SubmissionFileList
                files={submission.submission_file}
                hrefFor={submissionFileHrefs(courseId, assignmentId, submission.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          볼 수 있는 제출물이 없어요. 다른 사람의 제출물은 마감 후 채점이 끝나면 공개 범위에 따라 보여요.
        </p>
      )}
    </section>
  );
}
