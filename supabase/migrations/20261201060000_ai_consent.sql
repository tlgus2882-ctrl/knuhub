-- AI 전송 동의 (#114)
--
-- 실제 과목에서 제출물을 AI(Anthropic)로 보내기 전에, AI 기능을 처음 쓰는 사람에게 안내를 보이고 동의를
-- 받아 기록한다. 셀프 점검, 1차 검사, 강점·약점 요약을 시작하는 사람이 동의해야 한다.
-- 안내 내용이 바뀌면 ai_notice_version()을 올려 다시 동의를 받는다.

create table public.ai_consent (
  user_id uuid primary key default auth.uid() references public.profile (id) on delete cascade,
  notice_version int not null,
  agreed_at timestamptz not null default now()
);

alter table public.ai_consent enable row level security;
revoke all on public.ai_consent from anon, authenticated;
grant select on public.ai_consent to authenticated;

create policy "내 AI 전송 동의를 읽는다"
  on public.ai_consent for select to authenticated
  using (user_id = (select auth.uid()));

-- 지금 안내문의 판. 안내를 고치면 올린다 (src/app/privacy/page.tsx와 함께).
create function public.ai_notice_version()
returns int
language sql
immutable
set search_path = ''
as $$ select 1 $$;

grant execute on function public.ai_notice_version() to authenticated;

-- 지금 안내문에 동의했는가
create function public.has_ai_consent()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ai_consent
    where user_id = (select auth.uid()) and notice_version >= public.ai_notice_version()
  );
$$;

revoke execute on function public.has_ai_consent() from public, anon;
grant execute on function public.has_ai_consent() to authenticated;

-- 지금 안내문에 동의한다 (다시 동의하면 판과 시각을 새로 남긴다).
create function public.agree_to_ai_notice()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.ai_consent (user_id, notice_version)
  values ((select auth.uid()), public.ai_notice_version())
  on conflict (user_id) do update set notice_version = excluded.notice_version, agreed_at = now();
$$;

revoke execute on function public.agree_to_ai_notice() from public, anon;
grant execute on function public.agree_to_ai_notice() to authenticated;
