-- AI 강점·약점 요약 (#108)
--
-- 채점 완료된 제출물에 대해 리뷰(역할 가중치 포함)와 1차 검사 결과, 지금 버전 코드를 종합해 강점·약점을
-- 근거와 함께 요약한다. 제출물마다 최신 하나다. 작성자와 담당 교수·조교만 만들고 읽는다.
-- 서버 액션이 review_summary_state()로 만들 수 있는지 보고, AI를 부른 뒤 서버(secret key)가 저장한다.
-- 결과는 "입력 지문"(지금 버전, 리뷰 id와 수정 시각·위치, 1차 검사 결과)과 함께 남겨, 입력이 그대로면
-- 다시 만들지 않는다. 셀프 점검은 입력이 아니다 (그 학생만 보는 기록이므로).
-- 교수가 탈퇴해도 보관하지 않는다: 제출물과 함께 지워진다.

create table public.review_summary (
  submission_id uuid primary key references public.submission (id) on delete cascade,
  fingerprint text not null,
  -- [{ "text", "evidence": [{ "review_id" } | { "path", "start_line", "end_line" }] }, ...]
  strengths jsonb not null,
  weaknesses jsonb not null,
  -- 입력이 한도를 넘어 코드를 빼고 요약했으면 false
  code_included boolean not null,
  created_at timestamptz not null default now()
);

alter table public.review_summary enable row level security;

-- 쓰기는 서버(secret key)만 한다.
revoke all on public.review_summary from anon, authenticated;
grant select on public.review_summary to authenticated;

-- 작성자이거나 그 과목의 담당 교수·조교인가 (팀 과제가 생기면 팀원도 넣는다)
create function public.is_submission_author_or_staff(target_submission uuid)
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
      and (s.student_id = (select auth.uid()) or public.is_professor_or_assistant(a.course_id))
  );
$$;

revoke execute on function public.is_submission_author_or_staff(uuid) from public, anon;
grant execute on function public.is_submission_author_or_staff(uuid) to authenticated;

-- 다른 수강생은 볼 수 없다 (약점이 공개되지 않게).
create policy "작성자와 담당 교수·조교가 요약을 읽는다"
  on public.review_summary for select to authenticated
  using (public.is_submission_author_or_staff(submission_id));

-- 요약의 입력 지문: 입력이 바뀌면 달라진다. 리뷰와 1차 검사 결과는 요청한 사람이 볼 수 없는 것도 있으므로
-- (1차 검사는 교수·조교만 읽는다) 서버만 부른다.
create function public.review_summary_fingerprint(target_submission uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select md5(concat_ws('|',
    (select s.submitted_at::text from public.submission s where s.id = target_submission),
    (
      select string_agg(concat_ws(',', r.id, r.updated_at, r.version_submitted_at, r.path, r.start_line, r.end_line), ';' order by r.id)
      from public.review r
      where r.submission_id = target_submission
    ),
    (
      select concat_ws(',', f.submitted_at, f.criteria_version, f.status, f.checked_at)
      from public.first_check f
      where f.submission_id = target_submission
    )
  ));
$$;

revoke execute on function public.review_summary_fingerprint(uuid) from public, anon, authenticated;
grant execute on function public.review_summary_fingerprint(uuid) to service_role;

-- 지금 요청한 사람이 이 제출물의 요약을 만들 수 있는가. 앞선 조건부터 본다:
--   not_allowed: 작성자도 담당 교수·조교도 아니다 (없는 제출물 포함)
--   not_graded:  과제가 아직 채점 완료가 아니다
--   no_input:    리뷰도 1차 검사 결과도 없다
--   up_to_date:  지난 요약 뒤로 입력이 바뀌지 않았다
--   ready:       만들 수 있다
create function public.review_summary_state(target_submission uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not public.is_submission_author_or_staff(target_submission) then 'not_allowed'
    when not exists (
      select 1 from public.submission s
      join public.assignment a on a.id = s.assignment_id
      where s.id = target_submission and a.graded_at <= now()
    ) then 'not_graded'
    when not exists (select 1 from public.review where submission_id = target_submission)
      and not exists (select 1 from public.first_check where submission_id = target_submission and status = 'reviewed')
      then 'no_input'
    when exists (
      select 1 from public.review_summary
      where submission_id = target_submission and fingerprint = public.review_summary_fingerprint(target_submission)
    ) then 'up_to_date'
    else 'ready'
  end;
$$;

revoke execute on function public.review_summary_state(uuid) from public, anon;
grant execute on function public.review_summary_state(uuid) to authenticated;
