import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { describeNotification, NOTIFICATION_SELECT } from "@/lib/notifications/describe";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatKst } from "@/lib/time";
import { cn } from "@/lib/utils";
import { markAllNotificationsRead, openNotification } from "./actions";

/** How many notifications the list shows, newest first. */
const LIST_LIMIT = 100;

export default function NotificationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/" className="text-sm text-muted-foreground underline hover:text-primary">
        ← 처음으로
      </Link>
      <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중…</p>}>
        <Notifications />
      </Suspense>
    </main>
  );
}

async function Notifications() {
  const supabase = await createServerSupabase();
  // 마감 임박 is worked out now rather than stored: there is no scheduler to send it (#104).
  const [{ data: deadlines }, { data: rows }] = await Promise.all([
    supabase.rpc("upcoming_deadlines"),
    supabase.from("notification").select(NOTIFICATION_SELECT).order("created_at", { ascending: false }).limit(LIST_LIMIT),
  ]);
  const notifications = (rows ?? []).map(describeNotification).filter((n) => n !== null);
  const unread = notifications.some((n) => !n.read);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">알림</h1>
        {unread && (
          <form action={markAllNotificationsRead}>
            <Button type="submit" size="sm" variant="outline">
              모두 읽음
            </Button>
          </form>
        )}
      </div>

      {deadlines && deadlines.length > 0 && (
        <section aria-label="마감 임박" className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <h2 className="text-sm font-semibold">24시간 안에 마감되는데 아직 제출하지 않은 과제</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {deadlines.map((d) => (
              <li key={d.assignment_id}>
                <Link href={`/courses/${d.course_id}/assignments/${d.assignment_id}`} className="text-primary underline">
                  [{d.course_name}] {d.title}
                </Link>
                <span className="text-muted-foreground"> · {formatKst(d.due_at)} 마감</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {notifications.length === 0 ? (
        <p className="text-sm text-muted-foreground">받은 알림이 없어요.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl border">
          {notifications.map((n) => (
            <li key={n.id}>
              {/* Opening marks it read, then goes to what it is about. */}
              <form action={openNotification}>
                <input type="hidden" name="notification_id" value={n.id} />
                <button type="submit" className={cn("flex w-full flex-col gap-0.5 p-4 text-left text-sm hover:bg-muted", !n.read && "bg-primary/5")}>
                  <span className={cn(!n.read && "font-medium")}>
                    {!n.read && <span className="mr-1.5 inline-block size-2 rounded-full bg-primary align-middle" aria-label="읽지 않음" />}
                    {n.text}
                  </span>
                  <span className="text-xs text-muted-foreground">{formatKst(n.createdAt)}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
