import "server-only";
import { CLAUDE_MODEL, CLAUDE_SUMMARY_MODEL, claudeReviewModel } from "./claude";
import { allowsGemini } from "./environment";
import { GEMINI_MODEL, geminiReviewModel } from "./gemini";
import type { ReviewModel, TokenUsage } from "./review";

/**
 * The model AI 검토 uses on this server: Claude (paid) when its key is set, else Gemini, which is
 * for development only (see ./gemini.ts) and never used in production (./environment.ts): there,
 * without a Claude key AI 검토 is off. A Gemini key left on the server never wins over Claude.
 * `onUsage` hears each call's tokens (the 정확도 평가 script uses it for cost).
 */
export function reviewModel(onUsage?: (usage: TokenUsage) => void): ReviewModel | null {
  return claudeReviewModel(onUsage) ?? (allowsGemini() ? geminiReviewModel(onUsage) : null);
}

/**
 * The model the AI 강점·약점 요약 uses: a mid-tier Claude model (it weighs several opinions, so it gets
 * more than the lightweight 검토 model), or the Gemini development model like reviewModel.
 */
export function summaryModel(): ReviewModel | null {
  return claudeReviewModel(undefined, CLAUDE_SUMMARY_MODEL) ?? (allowsGemini() ? geminiReviewModel() : null);
}

/** The model name AI 검토 calls, for reports. */
export function reviewModelName(): string {
  return process.env.ANTHROPIC_API_KEY || !process.env.GEMINI_API_KEY || !allowsGemini() ? CLAUDE_MODEL : GEMINI_MODEL;
}
