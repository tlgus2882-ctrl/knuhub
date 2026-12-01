import { describe, expect, it } from "vitest";
import { withdrawUser } from "../../src/lib/withdrawal/withdraw-user";
import { enrollInTestCourse, openTestCourse, postTestAssignment } from "../support/courses";
import { adminClient, createTestUser, type TestUser } from "../support/supabase";
import { download, submitFiles } from "../support/submissions";

const CRITERIA = [{ name: "동작", points: 10, description: "" }];

/** Opens a random 팀 추첨 in the 과목, draws `teams` (user ids) and publishes it. */
async function publishedDraw(professor: TestUser, courseId: string, teams: string[][], { publish = true } = {}) {
  const { data: postId, error } = await professor.client.rpc("create_team_draw", {
    target_course: courseId,
    title: "팀 프로젝트 팀",
    body: "무작위로 나눠요",
    mode: "random",
    team_size: 2,
    criteria: "",
    questions: [],
  });
  if (error) throw error;
  const { data: claimedAt, error: claimError } = await professor.client.rpc("claim_team_draw", { target_post: postId });
  if (claimError || !claimedAt) throw claimError ?? new Error("not claimed");
  await adminClient().rpc("finish_team_draw", { target_post: postId, claimed_at: claimedAt, teams: teams.map((t) => t.map((id) => `u:${id}`)) });
  if (publish) {
    const published = await professor.client.rpc("publish_team_draw", { target_post: postId });
    if (published.error) throw published.error;
  }
  return postId;
}

/** A 팀 과제: team 1 is alice and bob, team 2 is carol; dave is enrolled but in no team. */
async function teamSetup() {
  const professor = await createTestUser({ role: "professor" });
  const course = await openTestCourse(professor);
  const [alice, bob, carol, dave, outsider] = await Promise.all([createTestUser(), createTestUser(), createTestUser(), createTestUser(), createTestUser()]);
  for (const user of [alice, bob, carol, dave]) await enrollInTestCourse(user, professor, course.id);
  const drawId = await publishedDraw(professor, course.id, [[alice.id, bob.id], [carol.id]]);
  const assignmentId = await postTestAssignment(professor, course.id, { visibility: "course" });
  const { error } = await professor.client.from("assignment").update({ team_draw_post_id: drawId }).eq("id", assignmentId);
  if (error) throw error;
  return { professor, alice, bob, carol, dave, outsider, courseId: course.id, drawId, assignmentId };
}

async function submit(user: TestUser, assignmentId: string, body = "print('팀')\n") {
  const result = await submitFiles(user, assignmentId, [{ path: "main.py", body }]);
  if (result.error) throw result.error;
  return result.storagePaths;
}

async function mySubmission(user: TestUser, assignmentId: string) {
  const { data } = await user.client.rpc("my_submission", { target_assignment: assignmentId });
  return data;
}

async function canSee(user: TestUser, submissionId: string) {
  const { data } = await user.client.from("submission").select("id").eq("id", submissionId);
  return (data ?? []).length === 1;
}

describe("팀 과제", () => {
  it("같은 과목의 공개된 팀 추첨만 고를 수 있고, 제출물이 생기면 바꿀 수 없다", async () => {
    const professor = await createTestUser({ role: "professor" });
    const [course, other] = [await openTestCourse(professor), await openTestCourse(professor)];
    const student = await createTestUser();
    await enrollInTestCourse(student, professor, course.id);
    await enrollInTestCourse(student, professor, other.id);
    const drafted = await publishedDraw(professor, course.id, [[student.id]], { publish: false });
    const elsewhere = await publishedDraw(professor, other.id, [[student.id]]);
    const assignmentId = await postTestAssignment(professor, course.id);
    const pick = (postId: string | null) => professor.client.from("assignment").update({ team_draw_post_id: postId }).eq("id", assignmentId);

    expect((await pick(drafted)).error?.code).toBe("KH023");
    expect((await pick(elsewhere)).error?.code).toBe("KH023");

    await professor.client.rpc("publish_team_draw", { target_post: drafted });
    expect((await pick(drafted)).error).toBeNull();

    await submit(student, assignmentId);
    expect((await pick(null)).error?.code).toBe("KH023");
  });

  it("팀마다 제출물이 하나이고 팀원 누구나 다시 낸다. 제출 이력에 낸 사람이 남는다", async () => {
    const { alice, bob, carol, dave, assignmentId } = await teamSetup();

    await submit(alice, assignmentId, "v1");
    await submit(bob, assignmentId, "v2");
    await submit(carol, assignmentId);

    const team1 = await mySubmission(alice, assignmentId);
    expect(await mySubmission(bob, assignmentId)).toBe(team1);
    expect(await mySubmission(carol, assignmentId)).not.toBe(team1);

    const { data: submission } = await alice.client
      .from("submission")
      .select("student_id, team_no, submission_history(submitted_by)")
      .eq("id", team1!)
      .single();
    expect(submission).toMatchObject({ student_id: bob.id, team_no: 1, submission_history: [{ submitted_by: alice.id }] });

    // Not in any team: may not submit (Storage refuses the upload already).
    expect((await submitFiles(dave, assignmentId, [{ path: "main.py", body: "x" }])).error).not.toBeNull();
    expect((await dave.client.rpc("can_submit", { target_assignment: assignmentId })).data).toBe(false);
  });

  it("마감 전에는 우리 팀원과 담당 교수만 보고, 다른 팀과 과목 밖 사람은 못 본다", async () => {
    const { professor, alice, bob, carol, outsider, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);
    const team1 = (await mySubmission(alice, assignmentId))!;

    for (const user of [alice, bob, professor]) expect(await canSee(user, team1)).toBe(true);
    for (const user of [carol, outsider]) expect(await canSee(user, team1)).toBe(false);
  });

  it("팀원 누구나 팀 제출물을 지운다", async () => {
    const { alice, bob, assignmentId } = await teamSetup();
    const paths = await submit(alice, assignmentId);

    const { data: removed, error } = await bob.client.rpc("delete_submission", { target_assignment: assignmentId });

    expect(error).toBeNull();
    expect(removed).toEqual(paths);
    expect(await mySubmission(alice, assignmentId)).toBeNull();
  });

  it("교수가 팀원을 옮기면 바로 새 팀 제출물에 접근하고 이전 팀 제출물은 못 본다", async () => {
    const { professor, alice, carol, drawId, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);
    await submit(carol, assignmentId);
    const [team1, team2] = [(await mySubmission(alice, assignmentId))!, (await mySubmission(carol, assignmentId))!];

    const { error } = await professor.client.from("team_member").update({ team_no: 1 }).eq("post_id", drawId).eq("user_id", carol.id);
    expect(error).toBeNull();

    expect(await mySubmission(carol, assignmentId)).toBe(team1);
    expect(await canSee(carol, team1)).toBe(true);
    expect(await canSee(carol, team2)).toBe(false);
  });

  it("셀프 점검 횟수는 팀이 함께 쓰고, 결과는 팀원끼리 본다", async () => {
    const { professor, alice, bob, carol, assignmentId } = await teamSetup();
    await professor.client.rpc("save_grading_criteria", { target_assignment: assignmentId, criteria: CRITERIA });
    await submit(alice, assignmentId);
    await submit(carol, assignmentId);
    const start = (user: TestUser) => user.client.rpc("start_self_check", { target_assignment: assignmentId });

    expect((await start(alice)).data).toBe(2);
    expect((await start(bob)).data).toBe(1);
    expect((await start(alice)).data).toBe(0);
    expect((await start(bob)).error?.code).toBe("KH009");
    // Another team has its own count.
    expect((await start(carol)).data).toBe(2);

    const team1 = (await mySubmission(alice, assignmentId))!;
    const { data: submission } = await alice.client.from("submission").select("submitted_at").eq("id", team1).single();
    await adminClient().from("self_check").insert({
      submission_id: team1,
      submitted_at: submission!.submitted_at,
      criteria_version: 1,
      criteria: CRITERIA,
      opinions: [],
    });
    const results = async (user: TestUser) => ((await user.client.from("self_check").select("id").eq("submission_id", team1)).data ?? []).length;
    expect(await results(bob)).toBe(1);
    expect(await results(carol)).toBe(0);
    expect(await results(professor)).toBe(0);
  });

  it("작성자 카드용 팀원 목록은 제출물을 볼 수 있는 사람에게만 나온다", async () => {
    const { alice, bob, carol, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);
    const team1 = (await mySubmission(alice, assignmentId))!;

    const { data } = await bob.client.rpc("submission_team", { target_submission: team1 });
    expect((data ?? []).map((m) => m.user_id).sort()).toEqual([alice.id, bob.id].sort());
    expect((await carol.client.rpc("submission_team", { target_submission: team1 })).data).toEqual([]);
  });

  it("제출 현황 표는 팀마다 한 줄이다", async () => {
    const { professor, alice, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);

    const { data, error } = await professor.client.rpc("team_submission_status", { target_assignment: assignmentId });

    expect(error).toBeNull();
    expect(data!.map((r) => [r.team_no, (r.members as unknown[]).length, r.submission_id !== null])).toEqual([
      [1, 2, true],
      [2, 1, false],
    ]);
    expect((await alice.client.rpc("team_submission_status", { target_assignment: assignmentId })).error).not.toBeNull();
  });

  it("리뷰가 달리면 쓴 사람을 뺀 팀원 모두 알림을 받는다", async () => {
    const { alice, bob, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);
    const team1 = (await mySubmission(alice, assignmentId))!;

    await bob.client.from("review").insert({ submission_id: team1, body: "우리 팀 코드 점검" });

    // The 팀 추첨 itself is a 과목 공지, so only review notifications are counted here.
    const reviews = async (user: TestUser) => ((await user.client.from("notification").select("kind").eq("kind", "review")).data ?? []).length;
    expect(await reviews(alice)).toBe(1);
    expect(await reviews(bob)).toBe(0);
  });

  it("프로필 목록에 내가 속한 팀의 제출물도 나온다", async () => {
    const { alice, bob, assignmentId } = await teamSetup();
    await submit(alice, assignmentId);

    const { data } = await bob.client.rpc("member_submission_ids", { target_user: bob.id });

    expect(data).toEqual([await mySubmission(alice, assignmentId)]);
  });

  it("팀원이 탈퇴해도 팀 제출물과 파일은 남고, 마지막 로그인 팀원까지 빠지면 지워진다", async () => {
    const { alice, bob, assignmentId } = await teamSetup();
    const [path] = await submit(alice, assignmentId);
    const team1 = (await mySubmission(alice, assignmentId))!;

    await withdrawUser({ userClient: alice.client, adminClient: adminClient() });

    const { data: kept } = await adminClient().from("submission").select("student_id").eq("id", team1).maybeSingle();
    expect(kept?.student_id).toBe(bob.id);
    expect(await download(bob, path)).toBe("print('팀')\n");

    await withdrawUser({ userClient: bob.client, adminClient: adminClient() });

    const { data: gone } = await adminClient().from("submission").select("id").eq("id", team1).maybeSingle();
    expect(gone).toBeNull();
  });
});
