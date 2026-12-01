import { describe, expect, it } from "vitest";
import { closeAndGrade, enrollInTestCourse, openTestCourse, postTestAssignment } from "../support/courses";
import { submitFiles } from "../support/submissions";
import { adminClient, createTestUser, type TestUser } from "../support/supabase";

/** A 제출물 in a 과목 whose 제출물 become visible to classmates once 채점 완료. */
async function summarySetup() {
  const professor = await createTestUser({ role: "professor" });
  const course = await openTestCourse(professor);
  const [author, classmate, assistant, outsider] = await Promise.all([createTestUser(), createTestUser(), createTestUser(), createTestUser()]);
  for (const student of [author, classmate, assistant]) await enrollInTestCourse(student, professor, course.id);
  await professor.client.from("course_assistant").insert({ course_id: course.id, user_id: assistant.id });
  const assignmentId = await postTestAssignment(professor, course.id, { visibility: "course" });
  const { error } = await submitFiles(author, assignmentId, [{ path: "main.py", body: "print(1)\n" }]);
  if (error) throw error;
  const { data: submission } = await author.client.from("submission").select("id, submitted_at").eq("assignment_id", assignmentId).single();

  return { professor, author, classmate, assistant, outsider, assignmentId, submissionId: submission!.id, submittedAt: submission!.submitted_at };
}

async function stateFor(user: TestUser, submissionId: string) {
  const { data, error } = await user.client.rpc("review_summary_state", { target_submission: submissionId });
  if (error) throw error;
  return data;
}

async function writeReview(user: TestUser, submissionId: string, body = "함수로 나누면 좋겠어요") {
  const { data, error } = await user.client.from("review").insert({ submission_id: submissionId, body }).select("id").single();
  if (error) throw error;
  return data.id;
}

/** Saves a summary the way the server action does: with the current 입력 지문, through the secret key. */
async function saveSummary(submissionId: string) {
  const admin = adminClient();
  const { data: fingerprint, error } = await admin.rpc("review_summary_fingerprint", { target_submission: submissionId });
  if (error) throw error;
  const saved = await admin.from("review_summary").upsert({
    submission_id: submissionId,
    fingerprint,
    strengths: [{ text: "출력이 맞다", evidence: [{ path: "main.py", start_line: 1, end_line: 1 }] }],
    weaknesses: [],
    code_included: true,
  });
  if (saved.error) throw saved.error;
}

describe("AI 강점·약점 요약", () => {
  it("작성자와 담당 교수·조교만 요약을 만들 수 있고, 다른 사람에게는 허락되지 않는다", async () => {
    const { professor, assistant, author, classmate, outsider, assignmentId, submissionId } = await summarySetup();
    await writeReview(professor, submissionId);
    await closeAndGrade(professor, assignmentId);

    for (const user of [author, professor, assistant]) expect(await stateFor(user, submissionId)).toBe("ready");
    // The classmate may see the graded 제출물 and its 리뷰, but not summarize it.
    for (const user of [classmate, outsider]) expect(await stateFor(user, submissionId)).toBe("not_allowed");
  });

  it("과제가 채점 완료되기 전에는 만들 수 없다", async () => {
    const { professor, author, submissionId } = await summarySetup();
    await writeReview(professor, submissionId);

    expect(await stateFor(author, submissionId)).toBe("not_graded");
    expect(await stateFor(professor, submissionId)).toBe("not_graded");
  });

  it("리뷰도 1차 검사 결과도 없으면 만들 수 없고, 1차 검사 결과만 있어도 만든다", async () => {
    const { professor, author, assignmentId, submissionId, submittedAt } = await summarySetup();
    await closeAndGrade(professor, assignmentId);

    expect(await stateFor(author, submissionId)).toBe("no_input");

    const { error } = await adminClient().from("first_check").insert({
      submission_id: submissionId,
      submitted_at: submittedAt,
      criteria_version: 1,
      criteria: [],
      status: "reviewed",
      opinions: [],
    });
    if (error) throw error;
    expect(await stateFor(author, submissionId)).toBe("ready");
  });

  it("리뷰나 1차 검사가 바뀌지 않았으면 다시 만들지 않고, 바뀌면 다시 만든다", async () => {
    const { professor, author, assignmentId, submissionId } = await summarySetup();
    const reviewId = await writeReview(professor, submissionId);
    await closeAndGrade(professor, assignmentId);
    await saveSummary(submissionId);

    expect(await stateFor(author, submissionId)).toBe("up_to_date");

    await professor.client.from("review").update({ body: "고친 의견" }).eq("id", reviewId);
    expect(await stateFor(author, submissionId)).toBe("ready");

    await saveSummary(submissionId);
    await writeReview(author, submissionId, "감사합니다");
    expect(await stateFor(professor, submissionId)).toBe("ready");
  });

  it("요약은 작성자와 담당 교수·조교만 읽고, 다른 수강생은 볼 수 없다", async () => {
    const { professor, assistant, author, classmate, outsider, assignmentId, submissionId } = await summarySetup();
    await writeReview(professor, submissionId);
    await closeAndGrade(professor, assignmentId);
    await saveSummary(submissionId);

    for (const user of [author, professor, assistant]) {
      const { data } = await user.client.from("review_summary").select("submission_id").eq("submission_id", submissionId);
      expect(data).toHaveLength(1);
    }
    for (const user of [classmate, outsider]) {
      const { data } = await user.client.from("review_summary").select("submission_id").eq("submission_id", submissionId);
      expect(data).toEqual([]);
    }
  });

  it("요약은 사용자가 직접 쓸 수 없고, 입력 지문도 사용자가 읽을 수 없다", async () => {
    const { professor, author, assignmentId, submissionId } = await summarySetup();
    await writeReview(professor, submissionId);
    await closeAndGrade(professor, assignmentId);

    for (const user of [author, professor]) {
      const insert = await user.client
        .from("review_summary")
        .insert({ submission_id: submissionId, fingerprint: "x", strengths: [], weaknesses: [], code_included: true });
      expect(insert.error).not.toBeNull();
      const fingerprint = await user.client.rpc("review_summary_fingerprint", { target_submission: submissionId });
      expect(fingerprint.error).not.toBeNull();
    }
  });
});
