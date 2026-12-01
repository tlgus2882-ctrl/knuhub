-- 알림 (#109)
--
-- 사이트 안 알림. DB 트리거가 만든다:
--   review:        내 제출물에 리뷰·줄 리뷰가 달렸다 (리뷰를 쓴 본인은 받지 않는다)
--   graded:        내가 제출한 과제가 채점 완료됐다
--   appeal_answer: 내 이의신청에 답변이 달렸다
--   notice:        내가 수강하는 과목 게시판에 공지가 올라왔다 (쓴 사람은 받지 않는다)
-- 마감 임박은 저장하지 않는다. 스케줄러가 없으므로 알림 목록을 열 때 upcoming_deadlines()로 계산한다.
--
-- 채점 완료는 graded_at 시각이 지나야 성립한다 (지각 제출 마감에 예약된 채점 완료). 그래서 알림의
-- created_at을 그 시각으로 두고, 그 시각이 지난 알림만 보인다. 예약이 바뀌면 아직 보이지 않는 알림을 다시 만든다.
--
-- 알림은 대상(리뷰, 제출물, 이의신청, 게시글)을 외래 키로 가리켜, 대상이 지워지면 함께 지워진다.
-- 받는 사람이 탈퇴하면 그 사람의 알림도 지워진다. 교수가 탈퇴해 과목이 보관되면 과목의 알림은 지워진다.

create table public.notification (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profile (id) on delete cascade,
  kind text not null check (kind in ('review', 'graded', 'appeal_answer', 'notice')),
  review_id uuid references public.review (id) on delete cascade,
  submission_id uuid references public.submission (id) on delete cascade,
  appeal_assignment_id uuid,
  post_id uuid references public.post (id) on delete cascade,
  -- 알림이 보이기 시작하는 시각 (예약된 채점 완료면 그 시각)
  created_at timestamptz not null default now(),
  read_at timestamptz,
  -- 이의신청은 (과제, 신청한 학생)으로 가리킨다. 받는 사람이 곧 신청한 학생이다.
  foreign key (appeal_assignment_id, recipient_id) references public.grade_appeal (assignment_id, student_id) on delete cascade,
  -- 종류마다 대상 하나만
  check (
    (kind = 'review') = (review_id is not null)
    and (kind = 'graded') = (submission_id is not null)
    and (kind = 'appeal_answer') = (appeal_assignment_id is not null)
    and (kind = 'notice') = (post_id is not null)
  )
);

create index notification_recipient_idx on public.notification (recipient_id, created_at desc);
create index notification_review_id_idx on public.notification (review_id);
create index notification_submission_id_idx on public.notification (submission_id);
create index notification_post_id_idx on public.notification (post_id);
create index notification_appeal_idx on public.notification (appeal_assignment_id, recipient_id);

alter table public.notification enable row level security;

-- 쓰기는 트리거만 한다. 받는 사람은 읽음 표시만 바꾼다.
revoke all on public.notification from anon, authenticated;
grant select on public.notification to authenticated;
grant update (read_at) on public.notification to authenticated;

create policy "내 알림을 읽는다"
  on public.notification for select to authenticated
  using (recipient_id = (select auth.uid()) and created_at <= now());

create policy "내 알림을 읽음으로 표시한다"
  on public.notification for update to authenticated
  using (recipient_id = (select auth.uid()) and created_at <= now())
  with check (recipient_id = (select auth.uid()));

-- 리뷰 -----------------------------------------------------------------------

create function public.notify_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 팀 과제가 생기면 팀원 모두에게 보낸다.
  insert into public.notification (recipient_id, kind, review_id)
  select s.student_id, 'review', new.id
  from public.submission s
  where s.id = new.submission_id and s.student_id <> new.author_id;
  return new;
end;
$$;

create trigger review_notify
  after insert on public.review
  for each row execute function public.notify_review();

-- 채점 완료 --------------------------------------------------------------------

-- 과제의 채점 완료 시각이 정해지거나 바뀌면, 아직 보이지 않은 채점 완료 알림을 지우고
-- 이미 받은 적 없는 제출자에게 그 시각에 보일 알림을 만든다.
create function public.notify_graded()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.graded_at is not distinct from old.graded_at then
    return new;
  end if;

  delete from public.notification n
  using public.submission s
  where n.submission_id = s.id and s.assignment_id = new.id and n.kind = 'graded' and n.created_at > now();

  if new.graded_at is not null then
    insert into public.notification (recipient_id, kind, submission_id, created_at)
    select s.student_id, 'graded', s.id, greatest(now(), new.graded_at)
    from public.submission s
    where s.assignment_id = new.id
      and not exists (select 1 from public.notification n where n.submission_id = s.id and n.kind = 'graded');
  end if;
  return new;
end;
$$;

-- "update of graded_at"이 아니다: 지각 제출 마감만 옮겨도 clear_graded_before_due()가 예약을 옮긴다.
create trigger assignment_notify_graded
  after update on public.assignment
  for each row execute function public.notify_graded();

-- 채점 완료가 예약된 과제(지각 제출 기간)에 처음 제출하면 그 시각에 보일 알림을 만든다.
create function public.notify_graded_on_submit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notification (recipient_id, kind, submission_id, created_at)
  select new.student_id, 'graded', new.id, greatest(now(), a.graded_at)
  from public.assignment a
  where a.id = new.assignment_id and a.graded_at is not null;
  return new;
end;
$$;

create trigger submission_notify_graded
  after insert on public.submission
  for each row execute function public.notify_graded_on_submit();

-- 이의신청 답변 -----------------------------------------------------------------

create function public.notify_appeal_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.answer is not null and new.answer is distinct from old.answer then
    insert into public.notification (recipient_id, kind, appeal_assignment_id)
    values (new.student_id, 'appeal_answer', new.assignment_id);
  end if;
  return new;
end;
$$;

create trigger grade_appeal_notify_answer
  after update of answer on public.grade_appeal
  for each row execute function public.notify_appeal_answer();

-- 과목 공지 --------------------------------------------------------------------

create function public.notify_notice()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not new.is_notice or new.course_id is null or (tg_op = 'UPDATE' and old.is_notice) then
    return new;
  end if;

  -- 조교도 수강생이므로 함께 받는다.
  insert into public.notification (recipient_id, kind, post_id)
  select e.student_id, 'notice', new.id
  from public.enrollment e
  where e.course_id = new.course_id and e.student_id <> new.author_id
    and not exists (select 1 from public.notification n where n.post_id = new.id and n.recipient_id = e.student_id);
  return new;
end;
$$;

create trigger post_notify_notice
  after insert or update of is_notice on public.post
  for each row execute function public.notify_notice();

revoke execute on function public.notify_review(), public.notify_graded(), public.notify_graded_on_submit(),
  public.notify_appeal_answer(), public.notify_notice() from public, anon, authenticated;

-- 마감 임박 --------------------------------------------------------------------

-- 내가 수강하는 과목에서 `within` 안에 마감되는데 내가 아직 제출하지 않은 공개 과제. 마감이 가까운 순.
-- 읽는 사람의 권한(RLS)으로 읽으므로 볼 수 없는 과제는 나오지 않는다.
create function public.upcoming_deadlines(within interval default interval '24 hours')
returns table (assignment_id uuid, course_id uuid, course_name text, title text, due_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select a.id, a.course_id, c.name, a.title, a.due_at
  from public.assignment a
  join public.course c on c.id = a.course_id
  join public.enrollment e on e.course_id = a.course_id and e.student_id = (select auth.uid())
  where a.published
    and a.due_at > now() and a.due_at <= now() + within
    and not exists (
      select 1 from public.submission s where s.assignment_id = a.id and s.student_id = (select auth.uid())
    )
  order by a.due_at;
$$;

revoke execute on function public.upcoming_deadlines(interval) from public, anon;
grant execute on function public.upcoming_deadlines(interval) to authenticated;
