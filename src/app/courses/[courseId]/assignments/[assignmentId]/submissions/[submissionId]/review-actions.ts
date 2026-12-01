"use server";

import { refresh } from "next/cache";
import { decodeText } from "@/lib/highlight";
import { countLines, isLineRangeIn, type LineRange } from "@/lib/reviews/line-location";
import { SUBMISSION_BUCKET } from "@/lib/submissions/storage";
import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";

export type ReviewFormState = {
  error: string | null;
  /** When the review was last saved; tells the form to reset or close. */
  savedAt?: number;
};

// Who may write, edit and delete reviews is decided by RLS (docs/adr/0002).
export async function createReview(_prev: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const body = readBody(form);
  if (!body) return { error: "리뷰 내용을 입력해 주세요." };

  const submissionId = String(form.get("submission_id"));
  const supabase = await createServerSupabase();
  let location = {};
  // A 줄 리뷰 carries where it points. The DB checks the file is a text file of that version;
  // whether the lines are inside the file needs its content, so that is checked here.
  if (form.has("path")) {
    const version = String(form.get("version_submitted_at"));
    const path = String(form.get("path"));
    const range = { start: Number(form.get("start_line")), end: Number(form.get("end_line")) };
    if (!(await isInVersion(supabase, submissionId, version, path, range))) {
      return { error: "그 파일에 없는 줄이에요. 줄을 다시 골라 주세요." };
    }
    location = { version_submitted_at: version, path, start_line: range.start, end_line: range.end };
  }

  const { error } = await supabase.from("review").insert({ submission_id: submissionId, body, ...location });
  if (error) return failed("createReview", error, "이 제출물에는 리뷰를 쓸 수 없어요.");

  refresh();
  return { error: null, savedAt: Date.now() };
}

export async function updateReview(_prev: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const body = readBody(form);
  if (!body) return { error: "리뷰 내용을 입력해 주세요." };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("review")
    .update({ body })
    .eq("id", String(form.get("review_id")))
    .select("id");
  if (error || !data?.length) return failed("updateReview", error, "내가 쓴 리뷰만 고칠 수 있어요.");

  refresh();
  return { error: null, savedAt: Date.now() };
}

export async function deleteReview(_prev: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("review")
    .delete()
    .eq("id", String(form.get("review_id")))
    .select("id");
  if (error || !data?.length) return failed("deleteReview", error, "리뷰 작성자나 담당 교수만 지울 수 있어요.");

  refresh();
  return { error: null };
}

/** Whether `range` lies inside the text file `path` of the version submitted at `version` (as the viewer may read it). */
async function isInVersion(supabase: ServerSupabase, submissionId: string, version: string, path: string, range: LineRange) {
  if (!isLineRangeIn(range, Number.MAX_SAFE_INTEGER)) return false;
  const [{ data: current }, { data: older }] = await Promise.all([
    supabase
      .from("submission_file")
      .select("storage_path, submission!inner(submitted_at)")
      .eq("submission_id", submissionId)
      .eq("submission.submitted_at", version)
      .eq("path", path)
      .eq("kind", "text")
      .maybeSingle(),
    supabase
      .from("submission_history_file")
      .select("storage_path, submission_history!inner(submission_id, submitted_at)")
      .eq("submission_history.submission_id", submissionId)
      .eq("submission_history.submitted_at", version)
      .eq("path", path)
      .eq("kind", "text")
      .limit(1)
      .maybeSingle(),
  ]);
  const storagePath = current?.storage_path ?? older?.storage_path;
  if (!storagePath) return false;

  const { data } = await supabase.storage.from(SUBMISSION_BUCKET).download(storagePath);
  return Boolean(data) && isLineRangeIn(range, countLines(decodeText(await data!.arrayBuffer())));
}

function readBody(form: FormData): string {
  return String(form.get("body") ?? "").trim();
}

function failed(action: string, error: { message: string } | null, message: string): ReviewFormState {
  if (error) console.error(`${action} failed`, error.message);
  return { error: message };
}
