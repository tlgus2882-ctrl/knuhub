import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { logOut } from "@/app/(auth)/actions";
import { NotificationBell } from "@/app/notifications/notification-bell";
import { SiteMenu } from "@/components/site-menu";
import { Button } from "@/components/ui/button";
import { createServerSupabase } from "@/lib/supabase/server";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto grid h-16 w-full max-w-6xl grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" aria-label="메인으로" className="justify-self-start">
          <Image src="/kangnam-logo.jpg" alt="강남대학교" width={173} height={48} className="h-8 w-auto max-w-none" />
        </Link>
        <Link href="/" className="flex flex-col items-center text-center">
          <span className="font-brand text-xl font-bold sm:text-2xl tracking-tight text-primary">KNU Hub</span>
          <span className="hidden text-xs text-muted-foreground sm:block">강남대 과제 공유 & 리뷰 플랫폼</span>
        </Link>
        <div className="justify-self-end">
          <Suspense>
            <AccountActions />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function AccountActions() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Signed out, the menu only offers the 화면 테마.
  if (!user) return <SiteMenu signedIn={false} isAdmin={false} />;
  const [{ data: isAdmin }, { count: unread }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.from("notification").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);

  return (
    <div className="flex items-center gap-2">
      <NotificationBell initialCount={unread ?? 0} />
      {/* On phones these move into the menu so the logo keeps its full size. */}
      <Button size="lg" className="hidden px-4 sm:inline-flex" nativeButton={false} render={<Link href="/profile" />}>
        프로필
      </Button>
      <form action={logOut} className="hidden sm:block">
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className="px-4 hover:border-destructive! hover:bg-destructive! hover:text-white!"
        >
          로그아웃
        </Button>
      </form>
      <SiteMenu signedIn isAdmin={Boolean(isAdmin)} />
    </div>
  );
}
