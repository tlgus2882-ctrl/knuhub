"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { unreadNotificationCount } from "./actions";

/**
 * The bell in the header with the unread count. The header stays put across page changes, so the
 * count is asked again on each one (no realtime updates, #104).
 */
export function NotificationBell({ initialCount }: { initialCount: number }) {
  const pathname = usePathname();
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    let current = true;
    unreadNotificationCount()
      .then((n) => current && setCount(n))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [pathname]);

  return (
    <Link
      href="/notifications"
      aria-label={count ? `알림, 읽지 않은 알림 ${count}개` : "알림"}
      className="relative inline-flex size-9 items-center justify-center rounded-md hover:bg-muted"
    >
      <Bell className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 font-semibold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
