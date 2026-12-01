-- 팀 과제 (#112)
--
-- 과제에 같은 과목의 공개된 팀 추첨 글을 고르면 팀 과제다. 팀마다 제출물이 하나이고, 팀원 누구나
-- 마감 규칙대로 내고 다시 내고 지운다. 팀원 여부는 team_member를 그때그때 읽는다 (사본 없음): 교수가
-- 팀원을 옮기면 바로 새 팀 제출물에 접근한다. 이름만 더한 사람(guest)은 카드에 이름만 보이고 권한은 없다.
--
-- 제출물의 student_id는 팀 과제에서 "마지막으로 낸 사람"이다. 제출 이력에는 그 버전을 낸 사람을 남긴다.
-- 열람·제출·삭제, 셀프 점검 횟수와 결과, 강점·약점 요약, 알림의 "작성자"를 "작성자 또는 팀원"으로 넓힌다.
-- 셀프 점검 횟수는 팀 단위로 센다.
--
-- 탈퇴: 팀원이 탈퇴해도 팀 제출물은 남는다 (마지막으로 낸 사람이었으면 다른 팀원으로 바꾼다).
-- 로그인하는 팀원이 아무도 남지 않으면 제출물을 지운다.
--
-- 오류 코드: KH023 팀 추첨을 고를 수 없음 (다른 과목, 공개 전, 제출이 이미 있음)

-- 과제 → 팀 추첨 ------------------------------------------------------------------

-- 팀 과제에 쓰인 팀 추첨 글은 지울 수 없다 (no action: 과목째 지울 때는 함께 지워진다).
alter table public.assignment
  add column team_draw_post_id uuid references public.team_draw (post_id);

create index assignment_team_draw_post_id_idx on public.assignment (team_draw_post_id);

grant insert (team_draw_post_id), update (team_draw_post_id) on public.assignment to authenticated;

create function public.check_assignment_team_draw()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.team_draw_post_id is not distinct from old.team_draw_post_id then
    return new;
  end if;

  if tg_op = 'UPDATE' and exists (select 1 from public.submission where assignment_id = new.id) then
    raise exception '제출물이 있는 과제는 팀 과제 여부나 팀 추첨을 바꿀 수 없어요' using errcode = 'KH023';
  end if;

  if new.team_draw_post_id is not null and not exists (
    select 1 from public.team_draw
    where post_id = new.team_draw_post_id and course_id = new.course_id and status = 'published'
  ) then
    raise exception '같은 과목의 공개된 팀 추첨만 고를 수 있어요' using errcode = 'KH023';
  end if;
  return new;
end;
$$;

create trigger assignment_check_team_draw
  before insert or update on public.assignment
  for each row execute function public.check_assignment_team_draw();

-- 제출물 → 팀 -----------------------------------------------------------------

alter table public.submission
  add column team_no int check (team_no >= 1);

-- 개인 과제는 학생마다, 팀 과제는 팀마다 하나
alter table public.submission drop constraint submission_assignment_id_student_id_key;
create unique index submission_individual_key on public.submission (assignment_id, student_id) where team_no is null;
create unique index submission_team_key on public.submission (assignment_id, team_no) where team_no is not null;

-- 제출 이력: 그 버전을 낸 사람 (탈퇴하면 비운다)
alter table public.submission_history
  add column submitted_by uuid references public.profile (id) on delete set null;

update public.submission_history h
set submitted_by = s.student_id
from public.submission s
where s.id = h.submission_id;

-- 팀원 판단 ------------------------------------------------------------------------

-- 이 과제에서 내 팀 번호 (팀 과제가 아니거나 팀이 없으면 null)
create function public.my_team_no(target_assignment uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select tm.team_no
  from public.assignment a
  join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.user_id = (select auth.uid())
  where a.id = target_assignment;
$$;

revoke execute on function public.my_team_no(uuid) from public, anon;
grant execute on function public.my_team_no(uuid) to authenticated;

-- 이 제출물의 사람들(로그인하는 사용자): 개인 과제면 작성자, 팀 과제면 지금의 팀원
create function public.submission_member_ids(target_submission uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.student_id from public.submission s where s.id = target_submission and s.team_no is null
  union
  select tm.user_id
  from public.submission s
  join public.assignment a on a.id = s.assignment_id
  join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no
  where s.id = target_submission and s.team_no is not null and tm.user_id is not null;
$$;

revoke execute on function public.submission_member_ids(uuid) from public, anon, authenticated;

-- 내가 이 제출물의 작성자(팀 과제면 팀원)인가
create function public.is_submission_author(target_submission uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) in (select public.submission_member_ids(target_submission));
$$;

revoke execute on function public.is_submission_author(uuid) from public, anon;
grant execute on function public.is_submission_author(uuid) to authenticated;

-- 이 과제에서 내 제출물 (팀 과제면 우리 팀 제출물). 없으면 null
create function public.my_submission(target_assignment uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id
  from public.submission s
  join public.assignment a on a.id = s.assignment_id
  where s.assignment_id = target_assignment
    and (
      (a.team_draw_post_id is null and s.team_no is null and s.student_id = (select auth.uid()))
      or (a.team_draw_post_id is not null and s.team_no = public.my_team_no(target_assignment))
    );
$$;

revoke execute on function public.my_submission(uuid) from public, anon;
grant execute on function public.my_submission(uuid) to authenticated;

-- 이 제출물의 사람들을 작성자 카드에 보인다: 팀 과제면 팀원 전원(이름만 더한 사람 포함), 아니면 작성자.
-- 제출물을 볼 수 있는 사람에게만 돌려준다.
create function public.submission_team(target_submission uuid)
returns table (user_id uuid, name text, student_number text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.student_number
  from public.submission s
  join public.profile p on p.id = s.student_id
  where s.id = target_submission and s.team_no is null and public.can_view_submission(target_submission)
  union all
  (
    select tm.user_id, coalesce(p.name, tm.guest_name), p.student_number
    from public.submission s
    join public.assignment a on a.id = s.assignment_id
    join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no
    left join public.profile p on p.id = tm.user_id
    where s.id = target_submission and s.team_no is not null and public.can_view_submission(target_submission)
    order by p.student_number nulls last, 2
  );
$$;

revoke execute on function public.submission_team(uuid) from public, anon;
grant execute on function public.submission_team(uuid) to authenticated;

-- 이 사용자가 작성자(팀원)인 제출물. 프로필의 제출물 목록에 쓴다; 실제로 보이는 것은 RLS가 정한다.
create function public.member_submission_ids(target_user uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.submission s where s.team_no is null and s.student_id = target_user
  union
  select s.id
  from public.submission s
  join public.assignment a on a.id = s.assignment_id
  join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no and tm.user_id = target_user
  where s.team_no is not null;
$$;

revoke execute on function public.member_submission_ids(uuid) from public, anon;
grant execute on function public.member_submission_ids(uuid) to authenticated;

-- 열람·제출 ------------------------------------------------------------------------

create or replace function public.can_view_submission(target_submission uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.submission s
    join public.assignment a on a.id = s.assignment_id
    where s.id = target_submission
      and (
        -- 작성자 본인 (팀 과제면 팀원)
        public.is_submission_author(s.id)
        -- 그 과목의 담당 교수·조교는 마감 전에도 본다
        or public.is_professor_or_assistant(a.course_id)
        -- 공개 과제는 제출이 닫히고(지각 제출 마감 포함) 채점 완료되면(예약 시각이 지나면) 공개 범위에 따라
        or (
          a.published
          and now() >= a.closes_at
          and a.graded_at <= now()
          and (
            a.visibility = 'campus'
            or (a.visibility = 'course' and public.is_enrolled(a.course_id))
          )
        )
      )
  );
$$;

-- 팀 과제는 팀이 있는 수강생만 낸다.
create or replace function public.can_submit(target_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.assignment
    where id = target_assignment
      and published
      and public.is_enrolled(course_id)
      and now() < closes_at
      and (team_draw_post_id is null or public.my_team_no(id) is not null)
  );
$$;

create or replace function public.submit_files(target_assignment uuid, files jsonb)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 제출 이력을 몇 개까지 남길지
  history_keep constant int := 5;
  me uuid := (select auth.uid());
  prefix text := target_assignment::text || '/' || me::text || '/';
  team int;
  target_submission uuid;
  previous_at timestamptz;
  previous_by uuid;
  new_history uuid;
  removed text[];
  file_count int;
  found_count int;
  distinct_objects int;
  distinct_paths int;
  total_size bigint;
  in_my_folder boolean;
begin
  if not public.can_submit(target_assignment) then
    raise exception '이 과제에 제출할 수 없어요 (수강생이 아니거나 마감이 지났어요)'
      using errcode = 'KH003';
  end if;

  if jsonb_typeof(files) is distinct from 'array' or jsonb_array_length(files) = 0 then
    raise exception '제출할 파일이 없어요' using errcode = 'KH004';
  end if;

  -- 모든 항목이 내 폴더에 실제로 올라간 서로 다른 객체이고 경로도 겹치지 않아야 한다.
  select count(*), count(o.metadata ->> 'size'),
         count(distinct f.storage_path), count(distinct f.path),
         coalesce(sum((o.metadata ->> 'size')::bigint), 0),
         coalesce(bool_and(left(f.storage_path, length(prefix)) = prefix), false)
  into file_count, found_count, distinct_objects, distinct_paths, total_size, in_my_folder
  from jsonb_to_recordset(files) as f(path text, storage_path text)
  left join storage.objects o
    on o.bucket_id = 'submissions' and o.name = f.storage_path;

  if found_count < file_count or not in_my_folder
    or distinct_objects < file_count or distinct_paths < file_count
  then
    raise exception '올리지 않았거나 겹치는 파일은 제출할 수 없어요' using errcode = 'KH004';
  end if;

  if total_size > 20971520 then
    raise exception '제출물은 20MB를 넘을 수 없어요' using errcode = 'KH005';
  end if;

  team := public.my_team_no(target_assignment);

  -- 행을 먼저 만든 뒤 잠그고 읽어야, 동시에 들어온 첫 제출의 실제 제출 시각을 이력에 남긴다.
  if team is null then
    insert into public.submission (assignment_id, student_id)
    values (target_assignment, me)
    on conflict (assignment_id, student_id) where team_no is null do nothing;

    select id, submitted_at, student_id into target_submission, previous_at, previous_by
    from public.submission
    where assignment_id = target_assignment and student_id = me and team_no is null
    for update;
  else
    insert into public.submission (assignment_id, student_id, team_no)
    values (target_assignment, me, team)
    on conflict (assignment_id, team_no) where team_no is not null do nothing;

    select id, submitted_at, student_id into target_submission, previous_at, previous_by
    from public.submission
    where assignment_id = target_assignment and team_no = team
    for update;
  end if;

  -- 팀 과제에서는 마지막으로 낸 사람이 남는다.
  update public.submission set submitted_at = now(), student_id = me where id = target_submission;

  -- 이전 파일 묶음을 그것을 낸 사람과 함께 제출 이력으로 옮긴다.
  if exists (select 1 from public.submission_file where submission_id = target_submission) then
    insert into public.submission_history (submission_id, submitted_at, submitted_by)
    values (target_submission, previous_at, previous_by)
    returning id into new_history;

    insert into public.submission_history_file (history_id, path, size, storage_path, kind)
    select new_history, path, size, storage_path, kind
    from public.submission_file
    where submission_id = target_submission;

    delete from public.submission_file where submission_id = target_submission;
  end if;

  insert into public.submission_file (submission_id, path, size, storage_path, kind)
  select target_submission, f.path, (o.metadata ->> 'size')::bigint, f.storage_path,
         coalesce(f.kind, 'binary')
  from jsonb_to_recordset(files) as f(path text, storage_path text, kind public.file_kind)
  join storage.objects o on o.bucket_id = 'submissions' and o.name = f.storage_path;

  -- 최근 history_keep개보다 오래된 이력을 지운다. 같은 문장의 select는 지우기 전 파일 목록을 본다.
  with doomed as (
    select id from public.submission_history
    where submission_id = target_submission
    order by submitted_at desc, id desc
    offset history_keep
  ), gone as (
    delete from public.submission_history h using doomed d where h.id = d.id
  )
  select coalesce(array_agg(distinct f.storage_path), '{}') into removed
  from public.submission_history_file f
  join doomed d on d.id = f.history_id;

  return array(select p from unnest(removed) p where not public.is_submitted_object(p));
end;
$$;

-- 마감 전에 내(우리 팀) 제출물을 지운다. 제출 이력도 함께 지운다. 반환값: Storage에서 지울 storage_path
create or replace function public.delete_submission(target_assignment uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_submission uuid := public.my_submission(target_assignment);
  removed text[];
begin
  if not public.can_submit(target_assignment) then
    raise exception '마감이 지나서 제출물을 지울 수 없어요' using errcode = 'KH003';
  end if;

  -- 같은 순간의 재제출이 파일 목록을 바꾸지 못하게 제출물을 먼저 잠근다.
  perform 1 from public.submission where id = target_submission for update;

  select array(
    select storage_path from public.submission_file where submission_id = target_submission
    union
    select f.storage_path
    from public.submission_history_file f
    join public.submission_history h on h.id = f.history_id
    where h.submission_id = target_submission
  ) into removed;

  -- 파일 목록과 제출 이력은 외래 키로 함께 지워진다.
  delete from public.submission where id = target_submission;

  return removed;
end;
$$;

-- 셀프 점검: 팀 과제는 팀이 횟수를 함께 쓰고 결과를 팀원끼리 본다 ----------------------------------

alter table public.self_check_usage
  drop constraint self_check_usage_pkey,
  alter column student_id drop not null,
  add column team_no int check (team_no >= 1),
  add constraint self_check_usage_owner check ((team_no is null) <> (student_id is null));

create unique index self_check_usage_individual_key on public.self_check_usage (assignment_id, student_id) where team_no is null;
create unique index self_check_usage_team_key on public.self_check_usage (assignment_id, team_no) where team_no is not null;

drop policy "내 셀프 점검 횟수를 읽는다" on public.self_check_usage;
create policy "내(우리 팀) 셀프 점검 횟수를 읽는다"
  on public.self_check_usage for select to authenticated
  using (
    (team_no is null and student_id = (select auth.uid()))
    or (team_no is not null and team_no = public.my_team_no(assignment_id))
  );

drop policy "내 제출물의 셀프 점검 결과를 읽는다" on public.self_check;
create policy "내(우리 팀) 제출물의 셀프 점검 결과를 읽는다"
  on public.self_check for select to authenticated
  using (public.is_submission_author(submission_id));

create or replace function public.start_self_check(target_assignment uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  team int := public.my_team_no(target_assignment);
  now_used int;
begin
  if not public.can_submit(target_assignment)
    or not exists (select 1 from public.assignment where id = target_assignment and criteria_version > 0)
    or public.my_submission(target_assignment) is null
  then
    raise exception '이 과제에서는 셀프 점검을 쓸 수 없어요' using errcode = 'KH008';
  end if;

  if team is null then
    insert into public.self_check_usage as u (assignment_id, student_id, used)
    values (target_assignment, me, 1)
    on conflict (assignment_id, student_id) where team_no is null do update
      set used = u.used + 1
      where u.used < public.self_check_limit()
    returning used into now_used;
  else
    insert into public.self_check_usage as u (assignment_id, team_no, used)
    values (target_assignment, team, 1)
    on conflict (assignment_id, team_no) where team_no is not null do update
      set used = u.used + 1
      where u.used < public.self_check_limit()
    returning used into now_used;
  end if;

  if now_used is null then
    raise exception '셀프 점검 횟수를 다 썼어요' using errcode = 'KH009';
  end if;
  return public.self_check_limit() - now_used;
end;
$$;

-- 차감한 횟수 하나를 되돌린다 (팀 과제면 그 학생의 팀 횟수). 서버(secret key)만 부른다.
create or replace function public.refund_self_check(target_assignment uuid, target_student uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.self_check_usage u
  set used = used - 1
  where u.assignment_id = target_assignment and u.used > 0
    and (
      (u.team_no is null and u.student_id = target_student)
      or u.team_no = (
        select tm.team_no
        from public.assignment a
        join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.user_id = target_student
        where a.id = target_assignment
      )
    );
$$;

-- 강점·약점 요약과 알림의 "작성자" ------------------------------------------------------

create or replace function public.is_submission_author_or_staff(target_submission uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_submission_author(target_submission)
    or exists (
      select 1
      from public.submission s
      join public.assignment a on a.id = s.assignment_id
      where s.id = target_submission and public.is_professor_or_assistant(a.course_id)
    );
$$;

create or replace function public.notify_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notification (recipient_id, kind, review_id)
  select m, 'review', new.id
  from public.submission_member_ids(new.submission_id) m
  where m <> new.author_id;
  return new;
end;
$$;

create or replace function public.notify_graded()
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
    select m, 'graded', s.id, greatest(now(), new.graded_at)
    from public.submission s
    cross join lateral public.submission_member_ids(s.id) m
    where s.assignment_id = new.id
      and not exists (select 1 from public.notification n where n.submission_id = s.id and n.recipient_id = m and n.kind = 'graded');
  end if;
  return new;
end;
$$;

create or replace function public.notify_graded_on_submit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notification (recipient_id, kind, submission_id, created_at)
  select m, 'graded', new.id, greatest(now(), a.graded_at)
  from public.assignment a
  cross join lateral public.submission_member_ids(new.id) m
  where a.id = new.assignment_id and a.graded_at is not null;
  return new;
end;
$$;

-- 마감 임박: 팀 과제는 우리 팀이 아직 내지 않았을 때 (팀이 없으면 낼 수 없으니 빼고)
create or replace function public.upcoming_deadlines(within interval default interval '24 hours')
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
    and (a.team_draw_post_id is null or public.my_team_no(a.id) is not null)
    and public.my_submission(a.id) is null
  order by a.due_at;
$$;

-- 제출 현황 표: 팀 과제는 팀마다 한 줄 ---------------------------------------------------

create function public.team_submission_status(target_assignment uuid)
returns table (
  team_no int,
  -- [{ "user_id", "name", "student_number" }, ...] (이름만 더한 사람은 user_id가 null)
  members jsonb,
  submission_id uuid,
  submitted_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target_course uuid;
  draw uuid;
begin
  select course_id, team_draw_post_id into target_course, draw from public.assignment where id = target_assignment;

  if target_course is null or not public.is_professor_or_assistant(target_course) then
    raise exception '담당 교수와 조교만 제출 현황을 볼 수 있습니다' using errcode = '42501';
  end if;

  return query
    select t.team_no, t.members, s.id, s.submitted_at
    from (
      select tm.team_no,
             jsonb_agg(
               jsonb_build_object('user_id', tm.user_id, 'name', coalesce(p.name, tm.guest_name), 'student_number', p.student_number)
               order by p.student_number nulls last, coalesce(p.name, tm.guest_name)
             ) as members
      from public.team_member tm
      left join public.profile p on p.id = tm.user_id
      where tm.post_id = draw and tm.team_no is not null
      group by tm.team_no
    ) t
    left join public.submission s on s.assignment_id = target_assignment and s.team_no = t.team_no
    order by t.team_no;
end;
$$;

revoke execute on function public.team_submission_status(uuid) from public, anon;
grant execute on function public.team_submission_status(uuid) to authenticated;

-- 탈퇴 ----------------------------------------------------------------------------

-- 탈퇴하는 사람이 마지막으로 낸 팀 제출물은 다른 로그인 팀원 앞으로 옮겨 남긴다.
-- 그런 팀원이 없으면 그대로 두어 외래 키로 함께 지워진다.
create function public.keep_team_submissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.submission s
  set student_id = (
    select min(tm.user_id::text)::uuid
    from public.assignment a
    join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no
    where a.id = s.assignment_id and tm.user_id is not null and tm.user_id <> old.id
  )
  where s.student_id = old.id and s.team_no is not null
    and exists (
      select 1
      from public.assignment a
      join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no
      where a.id = s.assignment_id and tm.user_id is not null and tm.user_id <> old.id
    );
  return old;
end;
$$;

create trigger profile_keep_team_submissions
  before delete on public.profile
  for each row execute function public.keep_team_submissions();

revoke execute on function public.check_assignment_team_draw(), public.keep_team_submissions() from public, anon, authenticated;

-- 탈퇴 준비: 남는 팀 제출물(다른 로그인 팀원이 있는)이 쓰는 내 폴더의 파일은 지우지 않는다.
create or replace function public.prepare_withdrawal()
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if exists (
    select 1 from storage.objects o
    where o.bucket_id = 'submissions'
      and (storage.foldername(o.name))[2] = me::text
      and o.created_at > now() - interval '10 minutes'
      and not public.is_submitted_object(o.name)
      and not exists (select 1 from public.archived_submission_file f where f.storage_path = o.name)
      and not exists (select 1 from public.archived_submission_history_file f where f.storage_path = o.name)
  ) then
    raise exception '파일을 올리는 중이에요. 제출을 마친 뒤 다시 시도해 주세요.' using errcode = 'KH006';
  end if;

  return coalesce(
    (
      select array_agg(o.name order by o.name)
      from storage.objects o
      where o.bucket_id = 'submissions' and (storage.foldername(o.name))[2] = me::text
        and not exists (
          select 1
          from public.submission s
          join public.assignment a on a.id = s.assignment_id
          join public.team_member tm on tm.post_id = a.team_draw_post_id and tm.team_no = s.team_no
          where s.team_no is not null and tm.user_id is not null and tm.user_id <> me
            and (
              exists (select 1 from public.submission_file f where f.submission_id = s.id and f.storage_path = o.name)
              or exists (
                select 1 from public.submission_history_file f
                join public.submission_history h on h.id = f.history_id
                where h.submission_id = s.id and f.storage_path = o.name
              )
            )
        )
    ),
    '{}'
  );
end;
$$;
