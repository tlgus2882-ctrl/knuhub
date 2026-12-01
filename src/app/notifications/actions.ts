"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { describeNotification, NOTIFICATION_SELECT } from "@/lib/notifications/describe";
import { createServerSupabase } from "@/lib/supabase/server";

// RLS shows each user only their own notifications and lets them change only read_at (docs/adr/0002).

/** Unread notifications of the signed-in user; the header bell asks again on every page change. */
export async function unreadNotificationCount(): Promise<number> {
  const supabase = await createServerSupabase();
  const { count } = await supabase.from("notification").select("id", { count: "exact", head: true }).is("read_at", null);
  return count ?? 0;
}

/** Marks one notification read and goes to what it is about. */
export async function openNotification(form: FormData): Promise<void> {
  const supabase = await createServerSupabase();
  const id = String(form.get("notification_id"));
  const { data } = await supabase.from("notification").select(NOTIFICATION_SELECT).eq("id", id).maybeSingle();
  const view = data && describeNotification(data);

  const { error } = await supabase.from("notification").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  if (error) console.error("openNotification failed", error.message);
  redirect(view?.href ?? "/notifications");
}

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("notification").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) console.error("markAllNotificationsRead failed", error.message);
  refresh();
}
