"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { ReviewAuthorBadge } from "@/components/review-author-badge";
import { UserLink } from "@/components/user-link";
import type { ReviewAuthorRole } from "@/lib/reviews/author-role";
import { deleteReview, type ReviewFormState } from "./review-actions";
import { ReviewForm } from "./review-form";

const initial: ReviewFormState = { error: null };

/** Where a 줄 리뷰 points, as a link to those lines; `previous` when they are in an older version. */
export type ReviewItemLocation = { label: string; href: string; previous: boolean };

type Props = {
  review: {
    id: string;
    body: string;
    authorId: string;
    authorName: string;
    authorRole: ReviewAuthorRole | null;
    writtenAt: string;
    edited: boolean;
    location?: ReviewItemLocation;
  };
  canEdit: boolean;
  canDelete: boolean;
};

export function ReviewItem({ review, canEdit, canDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [state, remove, removing] = useActionState(deleteReview, initial);

  return (
    <li id={`review-${review.id}`} className="flex scroll-mt-24 flex-col gap-2 p-4 target:bg-muted/40">
      <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
        <UserLink userId={review.authorId} name={review.authorName} />
        <ReviewAuthorBadge role={review.authorRole} />
        <span className="text-muted-foreground">
          · {review.writtenAt}
          {review.edited && " (고침)"}
        </span>
      </p>
      {review.location && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs">
          {/* A full page load, so the viewer opens the file and scrolls to the lines. */}
          <a href={review.location.href} className="font-mono text-primary underline">
            {review.location.label}
          </a>
          {review.location.previous && <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">이전 버전</span>}
        </p>
      )}
      {editing ? (
        <ReviewForm review={review} onDone={() => setEditing(false)} />
      ) : (
        <p className="text-sm whitespace-pre-wrap">{review.body}</p>
      )}
      {!editing && (canEdit || canDelete) && (
        <div className="flex gap-2">
          {canEdit && (
            <Button type="button" size="xs" variant="ghost" onClick={() => setEditing(true)}>
              고치기
            </Button>
          )}
          {canDelete && (
            <form action={remove}>
              <input type="hidden" name="review_id" value={review.id} />
              <Button type="submit" size="xs" variant="ghost" disabled={removing}>
                {removing ? "지우는 중…" : "지우기"}
              </Button>
            </form>
          )}
        </div>
      )}
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
    </li>
  );
}
