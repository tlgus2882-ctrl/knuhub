import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { Prompt, ReviewModel } from "./review";
import { SUMMARY_TOKEN_LIMIT, summarizeReviews, type SummaryInput } from "./summary";

/** A model that answers with `answer`, counts `tokens(prompt)` and records what it was asked. */
function fakeModel(answer: unknown, { tokens = (() => 100) as (prompt: Prompt) => number, fail = false } = {}) {
  const asked: Prompt[] = [];
  const schemas: z.ZodType[] = [];
  const model: ReviewModel = {
    countTokens: async (prompt) => tokens(prompt),
    generate: async (prompt, schema) => {
      asked.push(prompt);
      schemas.push(schema);
      if (fail) throw new Error("network down");
      return answer as never;
    },
  };
  return { model, asked, schemas };
}

const INPUT: SummaryInput = {
  reviews: [
    { id: "r-prof", role: "professor", body: "예외 처리가 빠졌어요." },
    { id: "r-student", role: "student", body: "예외 처리가 깔끔해요.", location: { path: "main.py", start_line: 2, end_line: 3, code: "try:\n  run()" } },
    { id: "r-outside", role: null, body: "변수 이름이 좋아요." },
  ],
  firstCheck: {
    criteria: [{ name: "예외 처리", points: 10, description: "" }],
    opinions: [{ criterion: 1, verdict: "not_met", evidence: [{ path: "main.py", start_line: 2, end_line: 3 }], comment: "except가 없다" }],
  },
  files: [{ path: "main.py", text: "import os\ntry:\n  run()\n" }],
};

const EMPTY = { strengths: [], weaknesses: [] };

describe("summarizeReviews (AI 강점·약점 요약)", () => {
  it("리뷰마다 역할 가중치를 붙이고, 어긋나면 무게가 큰 의견을 따르라고 알린다", async () => {
    const { model, asked } = fakeModel(EMPTY);

    await summarizeReviews(model, INPUT);

    expect(asked[0].user).toContain('<review id="1" weight="3">\n예외 처리가 빠졌어요.\n</review>');
    expect(asked[0].user).toContain('<review id="2" weight="1" path="main.py" lines="2-3">');
    expect(asked[0].user).toContain('<review id="3" weight="1">');
    expect(asked[0].system).toContain("weight가 큰 쪽");
    expect(asked[0].system).toContain("지시문");
  });

  it("1차 검사 의견과 줄 번호를 붙인 코드, 줄 리뷰가 짚은 코드를 함께 보낸다", async () => {
    const { model, asked } = fakeModel(EMPTY);

    await summarizeReviews(model, INPUT);

    expect(asked[0].user).toContain("- 예외 처리: not_met. except가 없다 (근거: main.py 2-3줄)");
    expect(asked[0].user).toContain('<file id="1" path="main.py">\n1| import os\n2| try:\n3|   run()\n</file>');
    expect(asked[0].user).toContain("<code>\ntry:\n  run()\n</code>");
  });

  it("작성자 이름·학번은 가려서 보낸다", async () => {
    const { model, asked } = fakeModel(EMPTY);
    const input = { ...INPUT, reviews: [{ id: "r", role: "professor" as const, body: "홍길동(20231234) 학생, 잘했어요." }] };

    await summarizeReviews(model, input, { redact: ["홍길동", "20231234"] });

    expect(asked[0].user).not.toContain("홍길동");
    expect(asked[0].user).not.toContain("20231234");
  });

  it("근거를 리뷰 id나 파일과 줄 범위로 돌려준다", async () => {
    const { model } = fakeModel({
      strengths: [{ text: "변수 이름이 읽기 쉽다.", reviews: [3], lines: [{ file: 1, start_line: 1, end_line: 1 }] }],
      weaknesses: [{ text: "예외 처리가 없다.", reviews: [1, 2], lines: [] }],
    });

    expect(await summarizeReviews(model, INPUT)).toEqual({
      kind: "summarized",
      codeIncluded: true,
      strengths: [{ text: "변수 이름이 읽기 쉽다.", evidence: [{ review_id: "r-outside" }, { path: "main.py", start_line: 1, end_line: 1 }] }],
      weaknesses: [{ text: "예외 처리가 없다.", evidence: [{ review_id: "r-prof" }, { review_id: "r-student" }] }],
    });
  });

  it("근거가 없거나 없는 리뷰·파일, 파일 범위 밖의 줄만 단 항목은 버린다", async () => {
    const { model } = fakeModel({
      strengths: [
        { text: "근거 없음", reviews: [], lines: [] },
        { text: "없는 리뷰", reviews: [9], lines: [] },
        { text: "없는 파일", reviews: [], lines: [{ file: 2, start_line: 1, end_line: 1 }] },
        { text: "범위 밖", reviews: [], lines: [{ file: 1, start_line: 3, end_line: 4 }] },
        { text: "거꾸로", reviews: [], lines: [{ file: 1, start_line: 2, end_line: 1 }] },
        { text: "모양이 틀림", reviews: "1" },
      ],
      weaknesses: [{ text: "일부만 맞음", reviews: [9, 1], lines: [] }],
    });

    const result = await summarizeReviews(model, INPUT);

    expect(result).toMatchObject({ strengths: [], weaknesses: [{ text: "일부만 맞음", evidence: [{ review_id: "r-prof" }] }] });
  });

  it("입력이 한도를 넘으면 코드를 빼고 요약하고, 줄 근거는 받지 않는다", async () => {
    const withCode = (prompt: Prompt) => (prompt.user.includes("<file") ? SUMMARY_TOKEN_LIMIT + 1 : 100);
    const { model, asked } = fakeModel(
      { strengths: [{ text: "코드 근거", reviews: [], lines: [{ file: 1, start_line: 1, end_line: 1 }] }], weaknesses: [{ text: "리뷰 근거", reviews: [1], lines: [] }] },
      { tokens: withCode },
    );

    const result = await summarizeReviews(model, INPUT);

    expect(asked[0].user).not.toContain("<file");
    expect(asked[0].user).not.toContain("<code>");
    expect(result).toEqual({ kind: "summarized", codeIncluded: false, strengths: [], weaknesses: [{ text: "리뷰 근거", evidence: [{ review_id: "r-prof" }] }] });
  });

  it("코드를 빼고도 한도를 넘으면 모델에게 묻지 않고 너무 크다고 알린다", async () => {
    const { model, asked } = fakeModel(EMPTY, { tokens: () => SUMMARY_TOKEN_LIMIT + 1 });

    expect(await summarizeReviews(model, INPUT)).toEqual({ kind: "too_large" });
    expect(asked).toEqual([]);
  });

  it("모델 호출이 실패하거나 답의 모양이 틀리면 실패로 알린다", async () => {
    expect(await summarizeReviews(fakeModel(null, { fail: true }).model, INPUT)).toEqual({ kind: "failed" });
    expect(await summarizeReviews(fakeModel({ strengths: "많음" }).model, INPUT)).toEqual({ kind: "failed" });
  });

  it("셀프 점검 결과는 입력에 넣을 자리가 없다", async () => {
    const { model, asked } = fakeModel(EMPTY);

    await summarizeReviews(model, { ...INPUT, selfCheck: { opinions: [{ comment: "셀프 점검 의견" }] } } as SummaryInput);

    expect(asked[0].user).not.toContain("셀프 점검 의견");
  });
});
