"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { summarizeSubmission } from "./summary-actions";

/** Makes the AI 강점·약점 요약, or makes it again once its inputs changed. */
export function SummaryButton({ submissionId, again, upToDate }: { submissionId: string; again: boolean; upToDate: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (upToDate) return <span className="text-xs text-muted-foreground">최신 요약이에요</span>;

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const { error } = await summarizeSubmission(submissionId);
            setError(error);
          })
        }
      >
        {pending ? "요약하는 중…" : again ? "다시 요약하기" : "요약 만들기"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
