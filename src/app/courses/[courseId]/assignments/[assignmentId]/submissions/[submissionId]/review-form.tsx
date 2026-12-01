"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { LineRange } from "@/lib/reviews/line-location";
import { createReview, updateReview, type ReviewFormState } from "./review-actions";

const initial: ReviewFormState = { error: null };

/** Where a 줄 리뷰 points: lines of one file in the version submitted at `versionSubmittedAt`. */
export type ReviewLocation = { versionSubmittedAt: string; path: string; range: LineRange };

type Props =
  | { submissionId: string; location?: ReviewLocation; review?: undefined; onDone?: () => void }
  | { submissionId?: undefined; location?: undefined; review: { id: string; body: string }; onDone: () => void };

/** Writes a new review (a 줄 리뷰 when `location` is given), or edits `review` when given. */
export function ReviewForm({ submissionId, location, review, onDone }: Props) {
  const [state, action, pending] = useActionState(review ? updateReview : createReview, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.savedAt) return;
    formRef.current?.reset();
    onDone?.();
  }, [state.savedAt, review, onDone]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      {review ? (
        <input type="hidden" name="review_id" value={review.id} />
      ) : (
        <input type="hidden" name="submission_id" value={submissionId} />
      )}
      {location && (
        <>
          <input type="hidden" name="version_submitted_at" value={location.versionSubmittedAt} />
          <input type="hidden" name="path" value={location.path} />
          <input type="hidden" name="start_line" value={location.range.start} />
          <input type="hidden" name="end_line" value={location.range.end} />
        </>
      )}
      <textarea
        name="body"
        rows={review ? 4 : 3}
        defaultValue={review?.body}
        required
        maxLength={10000}
        placeholder={location ? "이 줄에 대한 의견을 남겨 주세요." : "잘한 점, 고칠 점을 남겨 주세요."}
        aria-label={review ? "리뷰 고치기" : location ? "줄 리뷰 쓰기" : "리뷰 쓰기"}
        className="rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "저장 중…" : review ? "고친 내용 저장" : "리뷰 남기기"}
        </Button>
        {onDone && (
          <Button type="button" size="sm" variant="outline" onClick={onDone}>
            취소
          </Button>
        )}
      </div>
    </form>
  );
}
