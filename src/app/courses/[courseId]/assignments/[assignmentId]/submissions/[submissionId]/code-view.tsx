"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ReviewAuthorBadge } from "@/components/review-author-badge";
import type { ReviewAuthorRole } from "@/lib/reviews/author-role";
import { lineHash, lineRangeBetween, lineRangeLabel, overlaps, parseLineHash, type LineRange } from "@/lib/reviews/line-location";
import { ReviewForm } from "./review-form";

/** A 줄 리뷰 on the file being shown, in the version being shown. */
export type LineReview = { id: string; body: string; authorName: string; authorRole: ReviewAuthorRole | null; range: LineRange };

type Props = {
  /** Shiki HTML with one `.line#L<n>` span per line (lib/highlight). */
  html: string;
  submissionId: string;
  versionSubmittedAt: string;
  path: string;
  reviews: LineReview[];
};

/** Width of the CSS line-number gutter (globals.css `.code-view .line::before`: w-10 + mr-4). */
const GUTTER_PX = 56;

/**
 * Highlighted code where a click on a line number picks that line (shift-click: a range) to read the
 * 줄 리뷰 on it or write one. Lines with 줄 리뷰 are marked. `#L3` / `#L3-L5` opens at those lines.
 */
export function CodeView({ html, submissionId, versionSubmittedAt, path, reviews }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<LineRange | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null);

  // A link to some lines (a review in the list, or AI evidence) selects them and scrolls there.
  useEffect(() => {
    const open = () => {
      const range = parseLineHash(window.location.hash);
      if (!range) return;
      setSelected(range);
      setAnchor(range.start);
      ref.current?.querySelector(`#L${range.start}`)?.scrollIntoView({ block: "center" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [html]);

  // Marks lines with 줄 리뷰 and the selected lines. The HTML comes from the server, so classes are set here.
  useEffect(() => {
    const lines = ref.current?.querySelectorAll<HTMLElement>(".line") ?? [];
    lines.forEach((line, index) => {
      const n = index + 1;
      const here = { start: n, end: n };
      line.classList.toggle("has-review", reviews.some((r) => overlaps(r.range, here)));
      line.classList.toggle("is-selected", selected !== null && overlaps(selected, here));
    });
  }, [html, reviews, selected]);

  function onClick(event: React.MouseEvent<HTMLDivElement>) {
    const line = (event.target as HTMLElement).closest<HTMLElement>(".line");
    if (!line || event.clientX - line.getBoundingClientRect().left > GUTTER_PX) return;
    const n = Number(line.id.slice(1));
    if (!n) return;
    const range = event.shiftKey && anchor !== null ? lineRangeBetween(anchor, n) : { start: n, end: n };
    if (!event.shiftKey) setAnchor(n);
    setSelected(range);
    history.replaceState(null, "", lineHash(range));
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "nearest" }));
  }

  function clear() {
    setSelected(null);
    setAnchor(null);
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  const onSelected = selected ? reviews.filter((r) => overlaps(r.range, selected)) : [];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        줄 번호를 누르면 그 줄에 리뷰를 남겨요. Shift를 누른 채 다른 줄 번호를 누르면 범위를 골라요.
      </p>
      {/* Clicks only pick lines; the code itself stays selectable text. */}
      <div ref={ref} className="code-view code-view-reviewable" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
      {selected && (
        <div ref={panelRef} className="flex flex-col gap-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">
              {path} {lineRangeLabel(selected)}
            </span>
            <Button type="button" size="xs" variant="ghost" onClick={clear}>
              닫기
            </Button>
          </div>
          {onSelected.length > 0 && (
            <ul className="flex flex-col gap-2">
              {onSelected.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 rounded-md bg-muted/60 p-3 text-sm">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{r.authorName}</span>
                    <ReviewAuthorBadge role={r.authorRole} />
                    <span className="text-muted-foreground">· {lineRangeLabel(r.range)}</span>
                    <a href={`#review-${r.id}`} className="ml-auto text-xs text-primary underline">
                      리뷰 목록에서 보기
                    </a>
                  </p>
                  <p className="whitespace-pre-wrap">{r.body}</p>
                </li>
              ))}
            </ul>
          )}
          <ReviewForm
            key={`${selected.start}-${selected.end}`}
            submissionId={submissionId}
            location={{ versionSubmittedAt, path, range: selected }}
            onDone={clear}
          />
        </div>
      )}
    </div>
  );
}
