import { describe, expect, it } from "vitest";
import { describeNotification, type NotificationRow } from "./describe";

const ASSIGNMENT = { id: "a1", title: "연결 리스트", course_id: "c1" };
const EMPTY: NotificationRow = {
  id: "n1",
  kind: "review",
  created_at: "2026-12-01T00:00:00Z",
  read_at: null,
  review: null,
  submission: null,
  grade_appeal: null,
  post: null,
};

describe("알림 글과 이동할 화면", () => {
  it("리뷰 알림은 리뷰를 쓴 사람을 말하고 제출물의 그 리뷰로 간다", () => {
    const view = describeNotification({
      ...EMPTY,
      review: { id: "r1", profile: { name: "김교수" }, submission: { id: "s1", assignment: ASSIGNMENT } },
    });

    expect(view).toEqual({
      id: "n1",
      createdAt: "2026-12-01T00:00:00Z",
      read: false,
      text: "김교수님이 「연결 리스트」 내 제출물에 리뷰를 남겼어요.",
      href: "/courses/c1/assignments/a1/submissions/s1#review-r1",
    });
  });

  it("채점 완료는 내 제출물로, 이의신청 답변은 과제로, 공지는 게시글로 간다", () => {
    expect(describeNotification({ ...EMPTY, kind: "graded", submission: { id: "s1", assignment: ASSIGNMENT } })).toMatchObject({
      text: "「연결 리스트」 과제가 채점 완료됐어요.",
      href: "/courses/c1/assignments/a1/submissions/s1",
    });
    expect(describeNotification({ ...EMPTY, kind: "appeal_answer", grade_appeal: { assignment: ASSIGNMENT } })).toMatchObject({
      text: "「연결 리스트」 이의신청에 답변이 달렸어요.",
      href: "/courses/c1/assignments/a1",
    });
    expect(describeNotification({ ...EMPTY, kind: "notice", post: { id: "p1", title: "휴강", course: { name: "자료구조" } } })).toMatchObject({
      text: "[자료구조] 새 공지: 휴강",
      href: "/board/p1",
    });
  });

  it("읽은 알림은 읽음으로 보인다", () => {
    const view = describeNotification({ ...EMPTY, kind: "graded", read_at: "2026-12-01T01:00:00Z", submission: { id: "s1", assignment: ASSIGNMENT } });
    expect(view?.read).toBe(true);
  });

  it("대상을 볼 수 없거나 모르는 종류면 보이지 않는다", () => {
    expect(describeNotification(EMPTY)).toBeNull();
    expect(describeNotification({ ...EMPTY, kind: "graded", submission: { id: "s1", assignment: null } })).toBeNull();
    expect(describeNotification({ ...EMPTY, kind: "deadline" })).toBeNull();
  });
});
