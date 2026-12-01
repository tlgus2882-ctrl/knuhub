import type { SummaryEvidence, SummaryItem } from "@/lib/ai-review/summary";
import { REVIEW_AUTHOR_ROLE_LABEL, toReviewAuthorRole } from "@/lib/reviews/author-role";
import { lineHash, lineRangeLabel } from "@/lib/reviews/line-location";
import { AiConsentNotice } from "@/components/ai-consent-notice";
import { hasAiConsent } from "@/lib/ai-review/consent";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatKst } from "@/lib/time";
import { submissionHref } from "../submission-href";
import { SummaryButton } from "./summary-button";

type Props = { courseId: string; assignmentId: string; submissionId: string };

const WAITING: Record<string, string> = {
  not_graded: "과제가 채점 완료되면 받은 리뷰와 검사 결과로 강점·약점 요약을 만들 수 있어요.",
  no_input: "리뷰나 1차 검사 결과가 생기면 강점·약점 요약을 만들 수 있어요.",
};

// AI 강점·약점 요약 of one 제출물. review_summary_state() and RLS show it to the author and the
// course staff only, so for everyone else this renders nothing.
export async function ReviewSummary({ courseId, assignmentId, submissionId }: Props) {
  const supabase = await createServerSupabase();
  const [{ data: state }, { data: summary }, { data: reviews }] = await Promise.all([
    supabase.rpc("review_summary_state", { target_submission: submissionId }),
    supabase.from("review_summary").select("strengths, weaknesses, code_included, created_at").eq("submission_id", submissionId).maybeSingle(),
    supabase.from("review").select("id, author_role").eq("submission_id", submissionId),
  ]);
  if (!state || state === "not_allowed") return null;
  const consented = await hasAiConsent(supabase);

  // Evidence opens the 리뷰 in the list below, or the current version's file at its lines.
  const roleOf = new Map((reviews ?? []).map((r) => [r.id, toReviewAuthorRole(r.author_role)]));
  const evidenceLink = (e: SummaryEvidence) => {
    if ("review_id" in e) {
      if (!roleOf.has(e.review_id)) return { label: "지운 리뷰", href: null };
      const role = roleOf.get(e.review_id);
      return { label: `${role ? REVIEW_AUTHOR_ROLE_LABEL[role] : ""} 리뷰`.trim(), href: `#review-${e.review_id}` };
    }
    const range = { start: e.start_line, end: e.end_line };
    return { label: `${e.path} ${lineRangeLabel(range)}`, href: `${submissionHref(courseId, assignmentId, submissionId, e.path)}${lineHash(range)}` };
  };

  return (
    <section aria-label="AI 강점·약점 요약" className="flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">AI 강점·약점 요약</h2>
        {consented && (state === "ready" || state === "up_to_date") && <SummaryButton submissionId={submissionId} again={Boolean(summary)} upToDate={state === "up_to_date"} />}
      </div>
      <p className="text-xs text-muted-foreground">
        받은 리뷰(교수 &gt; 조교 &gt; 학생 순으로 무게를 둬요)와 1차 검사 결과로 AI가 정리한 참고 의견이에요. 점수가 아니에요. 작성자와 담당 교수·조교만 봐요.
      </p>
      {WAITING[state] && !summary && <p className="text-sm text-muted-foreground">{WAITING[state]}</p>}
      {!consented && state === "ready" && <AiConsentNotice />}
      {summary && (
        <>
          <p className="text-xs text-muted-foreground">
            {formatKst(summary.created_at)}에 만듦
            {!summary.code_included && " · 코드가 길어서 리뷰와 검사 결과만으로 요약했어요"}
            {state === "ready" && " · 그 뒤로 리뷰나 검사 결과가 바뀌었어요"}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <SummaryList title="강점" items={summary.strengths as SummaryItem[]} evidenceLink={evidenceLink} />
            <SummaryList title="약점" items={summary.weaknesses as SummaryItem[]} evidenceLink={evidenceLink} />
          </div>
        </>
      )}
    </section>
  );
}

function SummaryList({
  title,
  items,
  evidenceLink,
}: {
  title: string;
  items: SummaryItem[];
  evidenceLink: (e: SummaryEvidence) => { label: string; href: string | null };
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">근거를 댈 수 있는 {title}을 찾지 못했어요.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li key={i} className="flex flex-col gap-1 rounded-md bg-muted/60 p-3 text-sm">
              <p>{item.text}</p>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {item.evidence.map((e, j) => {
                  const { label, href } = evidenceLink(e);
                  return href ? (
                    // A full page load, so the viewer opens the file and scrolls to the lines.
                    <a key={j} href={href} className="font-mono text-primary underline">
                      {label}
                    </a>
                  ) : (
                    <span key={j} className="font-mono text-muted-foreground">
                      {label}
                    </span>
                  );
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
