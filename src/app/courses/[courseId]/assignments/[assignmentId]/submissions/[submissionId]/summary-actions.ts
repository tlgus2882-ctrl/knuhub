"use server";

import { refresh } from "next/cache";
import { AI_CONSENT_REQUIRED, hasAiConsent } from "@/lib/ai-review/consent";
import { summaryModel } from "@/lib/ai-review/model";
import type { Criterion, Opinion } from "@/lib/ai-review/review";
import { summarizeReviews, type SummaryFile, type SummaryReview } from "@/lib/ai-review/summary";
import { decodeText } from "@/lib/highlight";
import { toReviewAuthorRole } from "@/lib/reviews/author-role";
import { isNotebook } from "@/lib/submissions/notebook";
import { SUBMISSION_BUCKET } from "@/lib/submissions/storage";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";
import { sameTime } from "../../ai-review-result";

/** Why review_summary_state() (supabase/migrations/*_review_summary.sql) does not allow a summary. */
const STATE_ERRORS: Record<string, string> = {
  not_allowed: "작성자와 담당 교수·조교만 요약을 만들 수 있어요.",
  not_graded: "과제가 채점 완료된 뒤에 요약을 만들 수 있어요.",
  no_input: "리뷰나 1차 검사 결과가 있어야 요약을 만들 수 있어요.",
};
const ERRORS = {
  notConfigured: "AI 기능이 아직 설정되지 않았어요.",
  tooLarge: "리뷰와 검사 결과가 너무 많아서 요약할 수 없어요.",
  failed: "요약하지 못했어요. 잠시 뒤에 다시 해 주세요.",
};

/**
 * AI 강점·약점 요약: sums up a graded 제출물's 리뷰 and 1차 검사 의견 for its author or the course staff.
 * Nothing happens when the inputs are unchanged since the last summary (입력 지문).
 */
export async function summarizeSubmission(submissionId: string): Promise<{ error: string | null }> {
  const supabase = await createServerSupabase();
  if (!(await hasAiConsent(supabase))) return { error: AI_CONSENT_REQUIRED };
  const { data: state, error } = await supabase.rpc("review_summary_state", { target_submission: submissionId });
  if (error) {
    console.error("review_summary_state failed", error.message);
    return { error: ERRORS.failed };
  }
  if (state === "up_to_date") return { error: null };
  if (state !== "ready") return { error: STATE_ERRORS[state] ?? ERRORS.failed };

  const model = summaryModel();
  if (!model) return { error: ERRORS.notConfigured };

  try {
    // 1차 검사 results are for staff only, and summaries must not be forged: both through the secret key,
    // now that review_summary_state() said this user may summarize. The fingerprint is taken before
    // reading, so a 리뷰 written meanwhile makes the next request summarize again.
    const admin = createAdminSupabase();
    const { data: fingerprint, error: fingerprintError } = await admin.rpc("review_summary_fingerprint", { target_submission: submissionId });
    if (fingerprintError) throw fingerprintError;

    const [{ data: submission }, { data: reviews }, { data: firstCheck }] = await Promise.all([
      supabase
        .from("submission")
        .select("submitted_at, profile(name, student_number), submission_file(path, storage_path, kind)")
        .eq("id", submissionId)
        .single(),
      supabase
        .from("review")
        .select("id, body, author_role, version_submitted_at, path, start_line, end_line")
        .eq("submission_id", submissionId)
        .order("created_at"),
      admin.from("first_check").select("status, criteria, opinions").eq("submission_id", submissionId).maybeSingle(),
    ]);
    if (!submission) return { error: ERRORS.failed };

    const files = await readSummaryFiles(supabase, submission.submission_file);
    const result = await summarizeReviews(
      model,
      {
        reviews: (reviews ?? []).map((r) => toSummaryReview(r, submission.submitted_at, files)),
        firstCheck:
          firstCheck?.status === "reviewed" ? { criteria: firstCheck.criteria as Criterion[], opinions: firstCheck.opinions as Opinion[] } : null,
        files,
      },
      { redact: [submission.profile?.name, submission.profile?.student_number].filter((s): s is string => Boolean(s)) },
    );
    if (result.kind === "too_large") return { error: ERRORS.tooLarge };
    if (result.kind === "failed") return { error: ERRORS.failed };

    const { error: saveError } = await admin.from("review_summary").upsert({
      submission_id: submissionId,
      fingerprint,
      strengths: result.strengths,
      weaknesses: result.weaknesses,
      code_included: result.codeIncluded,
      created_at: new Date().toISOString(),
    });
    if (saveError) throw saveError;
  } catch (cause) {
    console.error("summarizeSubmission failed", cause);
    return { error: ERRORS.failed };
  }

  refresh();
  return { error: null };
}

type ReviewRow = {
  id: string;
  body: string;
  author_role: string | null;
  version_submitted_at: string | null;
  path: string | null;
  start_line: number | null;
  end_line: number | null;
};

/** A 리뷰 as the summary takes it; a 줄 리뷰 on the current version brings the lines it points at. */
function toSummaryReview(r: ReviewRow, submittedAt: string, files: SummaryFile[]): SummaryReview {
  const role = toReviewAuthorRole(r.author_role);
  if (!r.version_submitted_at || !r.path || !r.start_line || !r.end_line) return { id: r.id, role, body: r.body };
  const file = sameTime(r.version_submitted_at, submittedAt) ? files.find((f) => f.path === r.path) : undefined;
  const code = file?.text.split(/\r?\n/).slice(r.start_line - 1, r.end_line).join("\n");
  return { id: r.id, role, body: r.body, location: { path: r.path, start_line: r.start_line, end_line: r.end_line, ...(code && { code }) } };
}

/**
 * The current version's text files, read as the user (Storage policies apply). Notebooks are left out:
 * their JSON is mostly output, and their cells' text has other line numbers than the code viewer.
 */
async function readSummaryFiles(supabase: ServerSupabase, files: { path: string; storage_path: string; kind: string }[]): Promise<SummaryFile[]> {
  const storage = supabase.storage.from(SUBMISSION_BUCKET);
  return Promise.all(
    files
      .filter((f) => f.kind === "text" && !isNotebook(f.path))
      .map(async (f) => {
        const { data, error } = await storage.download(f.storage_path);
        if (error) throw error;
        return { path: f.path, text: decodeText(await data.arrayBuffer()) };
      }),
  );
}
