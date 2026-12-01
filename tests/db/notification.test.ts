import { describe, expect, it } from "vitest";
import { withdrawUser } from "../../src/lib/withdrawal/withdraw-user";
import { closeAndGrade, enrollInTestCourse, inDays, openTestCourse, postTestAssignment } from "../support/courses";
import { submitFiles } from "../support/submissions";
import { adminClient, createTestUser, type TestUser } from "../support/supabase";

/** A 과목 with an author who submitted, a classmate who did not, an 조교 and an outsider. */
async function notificationSetup(assignment: Parameters<typeof postTestAssignment>[2] = {}) {
  const professor = await createTestUser({ role: "professor" });
  const course = await openTestCourse(professor);
  const [author, classmate, assistant, outsider] = await Promise.all([createTestUser(), createTestUser(), createTestUser(), createTestUser()]);
  for (const user of [author, classmate, assistant]) await enrollInTestCourse(user, professor, course.id);
  await professor.client.from("course_assistant").insert({ course_id: course.id, user_id: assistant.id });
  const assignmentId = await postTestAssignment(professor, course.id, assignment);
  const { error } = await submitFiles(author, assignmentId, [{ path: "main.py", body: "print(1)\n" }]);
  if (error) throw error;
  const { data: submission } = await author.client.from("submission").select("id").eq("assignment_id", assignmentId).single();
  return { professor, author, classmate, assistant, outsider, courseId: course.id, assignmentId, submissionId: submission!.id };
}

/** The kinds of the notifications `user` sees, oldest first. */
async function kindsSeenBy(user: TestUser) {
  const { data, error } = await user.client.from("notification").select("kind").order("created_at");
  if (error) throw error;
  return data.map((n) => n.kind);
}

async function review(user: TestUser, submissionId: string) {
  const { data, error } = await user.client.from("review").insert({ submission_id: submissionId, body: "좋아요" }).select("id").single();
  if (error) throw error;
  return data.id;
}

describe("알림", () => {
  it("내 제출물에 리뷰·줄 리뷰가 달리면 나만 알림을 받고, 내가 쓴 리뷰로는 받지 않는다", async () => {
    const { professor, author, assistant, submissionId } = await notificationSetup();
    const { data: submission } = await author.client.from("submission").select("submitted_at").eq("id", submissionId).single();

    await review(professor, submissionId);
    await assistant.client
      .from("review")
      .insert({ submission_id: submissionId, body: "이 줄", version_submitted_at: submission!.submitted_at, path: "main.py", start_line: 1, end_line: 1 });
    await review(author, submissionId);

    expect(await kindsSeenBy(author)).toEqual(["review", "review"]);
    for (const user of [professor, assistant]) expect(await kindsSeenBy(user)).toEqual([]);
  });

  it("채점 완료되면 그 과제를 제출한 학생만 알림을 받는다", async () => {
    const { professor, author, classmate, assignmentId } = await notificationSetup();

    await closeAndGrade(professor, assignmentId);

    expect(await kindsSeenBy(author)).toEqual(["graded"]);
    expect(await kindsSeenBy(classmate)).toEqual([]);
  });

  it("예약된 채점 완료(지각 제출 마감)의 알림은 그 시각이 지나야 보인다", async () => {
    const { author, professor } = await notificationSetup({ due_at: inDays(1), late_due_at: inDays(2) });

    expect(await kindsSeenBy(author)).toEqual([]);
    // The pending notification is there, waiting for its time.
    const { data } = await adminClient().from("notification").select("kind, created_at").eq("recipient_id", author.id);
    expect(data).toHaveLength(1);
    expect(Date.parse(data![0].created_at)).toBeGreaterThan(Date.now());
    expect(await kindsSeenBy(professor)).toEqual([]);
  });

  it("이의신청에 답변이 달리면 신청한 학생이 알림을 받는다", async () => {
    const { professor, author, assignmentId } = await notificationSetup();
    await closeAndGrade(professor, assignmentId);
    await author.client.from("grade_appeal").insert({ assignment_id: assignmentId, body: "다시 봐 주세요" });

    await professor.client.from("grade_appeal").update({ answer: "확인했어요" }).eq("assignment_id", assignmentId).eq("student_id", author.id);

    expect(await kindsSeenBy(author)).toEqual(["graded", "appeal_answer"]);
  });

  it("과목 공지가 올라오면 수강생(조교 포함)이 알림을 받고, 쓴 사람과 과목 밖 사람은 받지 않는다", async () => {
    const { professor, author, classmate, assistant, outsider, courseId } = await notificationSetup();

    const { error } = await assistant.client.from("post").insert({ course_id: courseId, is_notice: true, title: "휴강", body: "다음 주 휴강" });
    if (error) throw error;
    await professor.client.from("post").insert({ course_id: courseId, is_notice: false, title: "잡담", body: "공지 아님" });

    for (const user of [author, classmate]) expect(await kindsSeenBy(user)).toEqual(["notice"]);
    for (const user of [assistant, professor, outsider]) expect(await kindsSeenBy(user)).toEqual([]);
  });

  it("알림은 받는 사람만 보고, 읽음 표시만 바꾼다", async () => {
    const { professor, author, classmate, submissionId } = await notificationSetup();
    await review(professor, submissionId);
    const { data: mine } = await author.client.from("notification").select("id").single();

    // Someone else cannot mark it read, nor see it.
    await classmate.client.from("notification").update({ read_at: new Date().toISOString() }).eq("id", mine!.id);
    expect((await author.client.from("notification").select("read_at").eq("id", mine!.id).single()).data?.read_at).toBeNull();

    expect((await author.client.from("notification").update({ read_at: new Date().toISOString() }).eq("id", mine!.id)).error).toBeNull();
    expect((await author.client.from("notification").select("read_at").eq("id", mine!.id).single()).data?.read_at).not.toBeNull();
    expect((await author.client.from("notification").update({ kind: "notice" } as never).eq("id", mine!.id)).error).not.toBeNull();
    expect((await author.client.from("notification").insert({ recipient_id: author.id, kind: "graded" } as never)).error).not.toBeNull();
  });

  it("대상이 지워지면 알림도 지워진다", async () => {
    const { professor, author, submissionId } = await notificationSetup();
    const reviewId = await review(professor, submissionId);

    await professor.client.from("review").delete().eq("id", reviewId);

    expect(await kindsSeenBy(author)).toEqual([]);
  });

  it("탈퇴하면 내 알림도 지워진다", async () => {
    const { professor, author, submissionId } = await notificationSetup();
    await review(professor, submissionId);

    await withdrawUser({ userClient: author.client, adminClient: adminClient() });

    const { data } = await adminClient().from("notification").select("id").eq("recipient_id", author.id);
    expect(data).toEqual([]);
  });

  it("마감 임박: 24시간 안에 마감되는데 아직 제출하지 않은 과제만 보인다", async () => {
    const { professor, author, classmate, outsider, courseId } = await notificationSetup({ due_at: inDays(0.5), title: "곧 마감" });
    await postTestAssignment(professor, courseId, { due_at: inDays(3), title: "나중 마감" });
    await postTestAssignment(professor, courseId, { due_at: inDays(0.5), title: "비공개", published: false });

    const titles = async (user: TestUser) => ((await user.client.rpc("upcoming_deadlines")).data ?? []).map((d) => d.title);
    expect(await titles(classmate)).toEqual(["곧 마감"]);
    // The author already submitted it.
    expect(await titles(author)).toEqual([]);
    expect(await titles(outsider)).toEqual([]);
  });
});
