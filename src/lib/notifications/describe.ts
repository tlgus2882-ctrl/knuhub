/** A 과제 as a notification names it. */
type AssignmentRef = { id: string; title: string; course_id: string } | null;

/**
 * One notification as `NOTIFICATION_SELECT` reads it: its target and what the text needs. A target the
 * reader can no longer see comes back null (RLS), and then the notification is not shown.
 */
export type NotificationRow = {
  id: string;
  kind: string;
  created_at: string;
  read_at: string | null;
  review: { id: string; profile: { name: string } | null; submission: { id: string; assignment: AssignmentRef } | null } | null;
  submission: { id: string; assignment: AssignmentRef } | null;
  grade_appeal: { assignment: AssignmentRef } | null;
  post: { id: string; title: string; course: { name: string } | null } | null;
};

export const NOTIFICATION_SELECT =
  "id, kind, created_at, read_at, review(id, profile(name), submission(id, assignment(id, title, course_id))), submission(id, assignment(id, title, course_id)), grade_appeal(assignment(id, title, course_id)), post(id, title, course(name))";

export type NotificationView = { id: string; text: string; href: string; createdAt: string; read: boolean };

const assignmentHref = (a: NonNullable<AssignmentRef>) => `/courses/${a.course_id}/assignments/${a.id}`;

/** What a notification says and where it leads, or null when its target is gone or hidden. */
export function describeNotification(row: NotificationRow): NotificationView | null {
  const base = { id: row.id, createdAt: row.created_at, read: row.read_at !== null };
  switch (row.kind) {
    case "review": {
      const assignment = row.review?.submission?.assignment;
      if (!row.review || !assignment) return null;
      return {
        ...base,
        text: `${row.review.profile?.name ?? "누군가"}님이 「${assignment.title}」 내 제출물에 리뷰를 남겼어요.`,
        href: `${assignmentHref(assignment)}/submissions/${row.review.submission!.id}#review-${row.review.id}`,
      };
    }
    case "graded": {
      const assignment = row.submission?.assignment;
      if (!row.submission || !assignment) return null;
      return { ...base, text: `「${assignment.title}」 과제가 채점 완료됐어요.`, href: `${assignmentHref(assignment)}/submissions/${row.submission.id}` };
    }
    case "appeal_answer": {
      const assignment = row.grade_appeal?.assignment;
      if (!assignment) return null;
      return { ...base, text: `「${assignment.title}」 이의신청에 답변이 달렸어요.`, href: assignmentHref(assignment) };
    }
    case "notice": {
      if (!row.post) return null;
      const course = row.post.course?.name;
      return { ...base, text: `${course ? `[${course}] ` : ""}새 공지: ${row.post.title}`, href: `/board/${row.post.id}` };
    }
    default:
      return null;
  }
}
