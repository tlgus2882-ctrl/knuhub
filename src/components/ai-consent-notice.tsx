import Link from "next/link";
import { agreeToAiNotice } from "@/app/privacy/actions";
import { Button } from "@/components/ui/button";

/**
 * The AI 전송 안내, shown in place of an AI button until the user agrees (#114). Agreeing is recorded
 * once per version of the notice (ai_notice_version()).
 */
export function AiConsentNotice() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/40">
      <p className="font-medium">AI 기능을 쓰기 전에 확인해 주세요</p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        <li>제출물의 코드와 파일, 리뷰 내용이 AI 검토를 위해 Anthropic(Claude)으로 전송돼요.</li>
        <li>전송한 내용은 Anthropic의 AI 학습에 쓰이지 않아요. 이름과 학번은 가려서 보내요.</li>
        <li>AI 의견은 점수가 아니라 참고 의견이에요.</li>
      </ul>
      <form action={agreeToAiNotice} className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm">
          동의하고 AI 기능 쓰기
        </Button>
        <Link href="/privacy" className="text-primary underline">
          개인정보 처리 안내 보기
        </Link>
      </form>
    </div>
  );
}
