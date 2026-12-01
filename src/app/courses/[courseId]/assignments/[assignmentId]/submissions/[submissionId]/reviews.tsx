import { createServerSupabase } from "@/lib/supabase/server";
import { toReviewAuthorRole } from "@/lib/reviews/author-role";
import { lineHash, lineRangeLabel } from "@/lib/reviews/line-location";
import { formatKst } from "@/lib/time";
import { sameTime, type SubmissionVersions } from "../../ai-review-result";
import { submissionHref } from "../submission-href";
import { ReviewForm } from "./review-form";
import { ReviewItem, type ReviewItemLocation } from "./review-item";

type Props = { courseId: string; assignmentId: string; submission: SubmissionVersions };

// Reviews of one 제출물. Only rendered for viewers who may see the 제출물, so they
// may also write one; RLS decides what is listed and allowed (docs/adr/0002).
export async function Reviews({ courseId, assignmentId, submission }: Props) {
  const supabase = await createServerSupabase();
  // can_edit / can_delete come from the same DB functions the RLS policies use.
  const { data: reviews } = await supabase
    .from("review")
    .select("id, body, created_at, updated_at, can_edit, can_delete, author_role, author_id, profile(name), version_submitted_at, path, start_line, end_line")
    .eq("submission_id", submission.id)
    .order("created_at");
  const rows = reviews ?? [];

  // A 줄 리뷰 opens the code viewer at its lines, in the version it was written on.
  const locationOf = (r: (typeof rows)[number]): ReviewItemLocation | undefined => {
    if (!r.version_submitted_at || !r.path || !r.start_line || !r.end_line) return undefined;
    const range = { start: r.start_line, end: r.end_line };
    const previous = !sameTime(r.version_submitted_at, submission.submitted_at);
    const history = previous ? submission.submission_history.find((h) => sameTime(h.submitted_at, r.version_submitted_at!)) : undefined;
    // A version that left the 제출 이력 takes the location with it (DB trigger), so this is only a safety net.
    if (previous && !history) return undefined;
    return {
      label: `${r.path} ${lineRangeLabel(range)}`,
      href: `${submissionHref(courseId, assignmentId, submission.id, r.path, history?.id)}${lineHash(range)}`,
      previous,
    };
  };

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">
        리뷰 <span className="text-muted-foreground">{rows.length}</span>
      </h2>
      {rows.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {rows.map((r) => (
            <ReviewItem
              key={r.id}
              review={{
                id: r.id,
                body: r.body,
                authorId: r.author_id,
                authorName: r.profile?.name ?? "알 수 없음",
                authorRole: toReviewAuthorRole(r.author_role),
                writtenAt: formatKst(r.created_at),
                edited: Date.parse(r.updated_at) > Date.parse(r.created_at),
                location: locationOf(r),
              }}
              canEdit={Boolean(r.can_edit)}
              canDelete={Boolean(r.can_delete)}
            />
          ))}
        </ul>
      )}
      <ReviewForm submissionId={submission.id} />
    </section>
  );
}
