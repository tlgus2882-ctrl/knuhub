import { describe, expect, it } from "vitest";
import { enrollInTestCourse, openTestCourse, postTestAssignment } from "../support/courses";
import { submitFiles, type UploadFile } from "../support/submissions";
import { createTestUser, type TestUser } from "../support/supabase";

const CODE: UploadFile[] = [
  { path: "main.py", body: "a = 1\nb = 2\nprint(a + b)\n" },
  { path: "logo.png", body: "PNG", kind: "binary" },
];

/** A 제출물 submitted before the 마감일 (only its author and the course staff may see it yet). */
async function lineReviewSetup() {
  const professor = await createTestUser({ role: "professor" });
  const course = await openTestCourse(professor);
  const [author, classmate, assistant, outsider] = await Promise.all([createTestUser(), createTestUser(), createTestUser(), createTestUser()]);
  for (const student of [author, classmate, assistant]) await enrollInTestCourse(student, professor, course.id);
  await professor.client.from("course_assistant").insert({ course_id: course.id, user_id: assistant.id });
  const assignmentId = await postTestAssignment(professor, course.id, { visibility: "course" });
  await resubmit(author, assignmentId);

  const { submissionId, submittedAt } = await currentVersion(author, assignmentId);
  return { professor, author, classmate, assistant, outsider, assignmentId, submissionId, submittedAt };
}

async function resubmit(author: TestUser, assignmentId: string, files = CODE) {
  const { error } = await submitFiles(author, assignmentId, files);
  if (error) throw error;
}

async function currentVersion(author: TestUser, assignmentId: string) {
  const { data, error } = await author.client.from("submission").select("id, submitted_at").eq("assignment_id", assignmentId).single();
  if (error) throw error;
  return { submissionId: data.id, submittedAt: data.submitted_at };
}

type Location = { version_submitted_at: string; path: string; start_line: number; end_line: number };

async function writeLineReview(user: TestUser, submissionId: string, location: Partial<Location>, body = "여기서 a + b 대신 sum을 써 보세요") {
  return user.client
    .from("review")
    .insert({ submission_id: submissionId, body, ...location })
    .select("id")
    .single();
}

async function locationOf(user: TestUser, reviewId: string) {
  const { data } = await user.client
    .from("review")
    .select("version_submitted_at, path, start_line, end_line, created_at, updated_at")
    .eq("id", reviewId)
    .maybeSingle();
  return data;
}

describe("줄 리뷰", () => {
  it("제출물을 볼 수 있으면 그 버전 텍스트 파일의 줄(범위)에 줄 리뷰를 쓴다", async () => {
    const { professor, assistant, author, submissionId, submittedAt } = await lineReviewSetup();

    for (const user of [professor, assistant, author]) {
      const { data, error } = await writeLineReview(user, submissionId, { version_submitted_at: submittedAt, path: "main.py", start_line: 2, end_line: 3 });
      expect(error).toBeNull();
      expect(await locationOf(user, data!.id)).toMatchObject({ path: "main.py", start_line: 2, end_line: 3 });
    }
  });

  it("볼 수 없는 제출물에는 줄 리뷰를 쓰지도 읽지도 못한다", async () => {
    const { professor, classmate, outsider, submissionId, submittedAt } = await lineReviewSetup();
    const location = { version_submitted_at: submittedAt, path: "main.py", start_line: 1, end_line: 1 };
    const { data: written } = await writeLineReview(professor, submissionId, location);

    for (const user of [classmate, outsider]) {
      expect((await writeLineReview(user, submissionId, location)).error).not.toBeNull();
      expect(await locationOf(user, written!.id)).toBeNull();
    }
  });

  it("그 버전에 없는 파일, 바이너리 파일, 없는 버전에는 줄 리뷰를 쓸 수 없다", async () => {
    const { professor, submissionId, submittedAt } = await lineReviewSetup();

    for (const location of [
      { version_submitted_at: submittedAt, path: "other.py", start_line: 1, end_line: 1 },
      { version_submitted_at: submittedAt, path: "logo.png", start_line: 1, end_line: 1 },
      { version_submitted_at: "2000-01-01T00:00:00Z", path: "main.py", start_line: 1, end_line: 1 },
    ]) {
      const { error } = await writeLineReview(professor, submissionId, location);
      expect(error?.code, JSON.stringify(location)).toBe("KH022");
    }
  });

  it("위치는 네 항목이 모두 있어야 하고, 끝 줄이 시작 줄보다 앞설 수 없다", async () => {
    const { professor, submissionId, submittedAt } = await lineReviewSetup();

    for (const location of [
      { version_submitted_at: submittedAt, path: "main.py" },
      { version_submitted_at: submittedAt, path: "main.py", start_line: 3, end_line: 2 },
      { version_submitted_at: submittedAt, path: "main.py", start_line: 0, end_line: 1 },
    ]) {
      const { error } = await writeLineReview(professor, submissionId, location);
      expect(error, JSON.stringify(location)).not.toBeNull();
    }
  });

  it("줄 리뷰의 위치는 고칠 수 없고 본문만 고친다", async () => {
    const { professor, submissionId, submittedAt } = await lineReviewSetup();
    const { data } = await writeLineReview(professor, submissionId, { version_submitted_at: submittedAt, path: "main.py", start_line: 1, end_line: 1 });

    const { error } = await professor.client.from("review").update({ start_line: 2 }).eq("id", data!.id);
    expect(error).not.toBeNull();
    expect((await professor.client.from("review").update({ body: "고친 의견" }).eq("id", data!.id)).error).toBeNull();
  });

  it("재제출하면 지금 버전에 쓴 줄 리뷰는 그 버전의 제출 이력을 가리키고, 이전 버전에도 줄 리뷰를 쓴다", async () => {
    const { professor, author, assignmentId, submissionId, submittedAt } = await lineReviewSetup();
    const { data } = await writeLineReview(professor, submissionId, { version_submitted_at: submittedAt, path: "main.py", start_line: 1, end_line: 1 });

    await resubmit(author, assignmentId, [{ path: "app.py", body: "print('new')\n" }]);

    const { data: history } = await author.client.from("submission_history").select("submitted_at").eq("submission_id", submissionId).single();
    expect(new Date((await locationOf(author, data!.id))!.version_submitted_at!).getTime()).toBe(new Date(history!.submitted_at).getTime());
    // main.py is only in the older version now.
    const older = { version_submitted_at: submittedAt, path: "main.py", start_line: 3, end_line: 3 };
    expect((await writeLineReview(professor, submissionId, older)).error).toBeNull();
  });

  it("버전이 보관 개수를 넘어 지워지면 줄 리뷰는 위치만 잃고 고침 표시 없이 일반 리뷰로 남는다", async () => {
    const { professor, author, assignmentId, submissionId, submittedAt } = await lineReviewSetup();
    const { data } = await writeLineReview(professor, submissionId, { version_submitted_at: submittedAt, path: "main.py", start_line: 1, end_line: 2 });

    // The first version is the 6th 제출 이력 entry after six more submissions, one past the five kept.
    for (let n = 0; n < 6; n++) await resubmit(author, assignmentId);

    const review = await locationOf(author, data!.id);
    expect(review).toMatchObject({ version_submitted_at: null, path: null, start_line: null, end_line: null });
    expect(review!.updated_at).toBe(review!.created_at);
  });
});
