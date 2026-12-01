import "server-only";
import { FinishReason, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { Prompt, ReviewModel, TokenUsage } from "./review";

/** The prompt text, then each attached picture after its label (PDFs are not sent: development only). */
function parts({ user, images = [] }: Prompt) {
  return [{ text: user }, ...images.flatMap((image) => [{ text: image.label }, { inlineData: { mimeType: image.mime, data: image.data } }])];
}

// shortcut: a free Gemini API key lets Google use and human-review what we send (Unpaid Services terms),
// so it is only for development and the mock course. Real 제출물 go through Claude (ANTHROPIC_API_KEY),
// which model.ts always picks first.

/** The current lightweight Gemini model, unless AI_REVIEW_MODEL names another. */
export const GEMINI_MODEL = process.env.AI_REVIEW_MODEL ?? "gemini-3.5-flash-lite";

/** The Gemini adapter for AI 검토, or null when this server has no Gemini API key. */
export function geminiReviewModel(onUsage?: (usage: TokenUsage) => void, name = GEMINI_MODEL): ReviewModel | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const client = new GoogleGenAI({ apiKey });
  return {
    async countTokens(prompt) {
      const { totalTokens } = await client.models.countTokens({
        model: name,
        contents: [{ role: "user", parts: [{ text: prompt.system }, ...parts(prompt)] }],
      });
      return totalTokens ?? Infinity;
    },
    async generate(prompt, schema) {
      const response = await client.models.generateContent({
        model: name,
        contents: [{ role: "user", parts: parts(prompt) }],
        config: {
          systemInstruction: prompt.system,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(schema),
        },
      });
      const usage = response.usageMetadata;
      onUsage?.({ input: usage?.promptTokenCount ?? 0, output: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0) });
      // A blocked or cut-off answer is no answer.
      if (response.candidates?.[0]?.finishReason !== FinishReason.STOP || !response.text) return null;
      return JSON.parse(response.text);
    },
  };
}
