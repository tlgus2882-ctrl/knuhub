import { describe, expect, it } from "vitest";
import { allowsGemini } from "./environment";

describe("시범 운영: AI 모델", () => {
  it("운영 환경에서는 Gemini 무료 키를 쓰지 않는다", () => {
    expect(allowsGemini({ VERCEL_ENV: "production" })).toBe(false);
    expect(allowsGemini({ APP_ENV: "production" })).toBe(false);
  });

  it("개발·미리 보기 환경에서는 쓸 수 있다", () => {
    expect(allowsGemini({ VERCEL_ENV: "preview" })).toBe(true);
    expect(allowsGemini({})).toBe(true);
  });
});
