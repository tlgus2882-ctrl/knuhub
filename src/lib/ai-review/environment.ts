/**
 * Whether this server may use the free Gemini key (#114). Never in production: there real 제출물 are
 * sent, and the free tier lets Google use what it gets. Production is Vercel's production deployment,
 * or any server with APP_ENV=production; without a Claude key AI 검토 is then simply off.
 */
export function allowsGemini(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== "production" && env.APP_ENV !== "production";
}
