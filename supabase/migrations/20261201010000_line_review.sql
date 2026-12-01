-- 줄 리뷰 (#106)
--
-- 리뷰에 선택 항목인 위치(제출 버전, 파일 경로, 시작 줄, 끝 줄)를 더한다. 위치가 없으면 일반 리뷰다.
-- 열람·쓰기·고치기·지우기 규칙은 일반 리뷰와 같다 (정책을 새로 만들지 않는다).
--
-- 제출 버전은 그 파일 묶음을 제출한 시각으로 가리킨다 (AI 검토 결과의 submitted_at과 같은 방식).
-- 지금 제출물은 submission.submitted_at, 제출 이력은 submission_history.submitted_at이다.
-- 재제출하면 지금 파일 묶음이 같은 시각을 가진 제출 이력이 되므로, 줄 리뷰는 고치지 않아도
-- 그대로 "이전 버전"을 가리킨다.

alter table public.review
  add column version_submitted_at timestamptz,
  add column path text,
  add column start_line int,
  add column end_line int,
  -- 위치는 네 항목이 모두 있거나 모두 없다.
  add constraint review_location_complete check (
    (version_submitted_at is null and path is null and start_line is null and end_line is null)
    or (version_submitted_at is not null and path is not null and start_line is not null and end_line is not null)
  ),
  add constraint review_location_lines check (start_line >= 1 and end_line >= start_line);

-- 위치는 쓸 때만 정한다. 고칠 수 있는 건 여전히 본문뿐이다.
grant insert (version_submitted_at, path, start_line, end_line) on public.review to authenticated;

-- 위치는 그 버전에 실제로 있는 텍스트 파일이어야 한다. 파일 끝을 넘는 줄 범위는 파일 내용을
-- 읽어야 알 수 있으므로 (내용은 Storage에 있다) 리뷰를 쓰는 Server Action이 확인한다.
create function public.check_review_location()
returns trigger
language plpgsql
-- 제출 버전을 찾을 뿐 아무것도 드러내지 않는다. 볼 수 없는 제출물이면 어차피 RLS가 막는다.
security definer
set search_path = ''
as $$
begin
  if new.version_submitted_at is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.submission s
    join public.submission_file f on f.submission_id = s.id
    where s.id = new.submission_id
      and s.submitted_at = new.version_submitted_at
      and f.path = new.path and f.kind = 'text'
  ) and not exists (
    select 1
    from public.submission_history h
    join public.submission_history_file f on f.history_id = h.id
    where h.submission_id = new.submission_id
      and h.submitted_at = new.version_submitted_at
      and f.path = new.path and f.kind = 'text'
  ) then
    raise exception '그 제출 버전에 없는 텍스트 파일에는 줄 리뷰를 쓸 수 없어요' using errcode = 'KH022';
  end if;

  return new;
end;
$$;

create trigger review_check_location
  before insert on public.review
  for each row execute function public.check_review_location();

-- 제출 이력이 보관 개수를 넘어 지워지면 그 버전의 줄 리뷰는 위치만 잃고 일반 리뷰로 남는다.
create function public.clear_review_locations()
returns trigger
language plpgsql
-- 다른 사람이 쓴 리뷰도 고쳐야 한다 (본문 외 열은 누구도 고칠 수 없다).
security definer
set search_path = ''
as $$
begin
  update public.review
  set version_submitted_at = null, path = null, start_line = null, end_line = null
  where submission_id = old.submission_id and version_submitted_at = old.submitted_at
    -- 제출물째 지워질 때(삭제·탈퇴)는 리뷰도 함께 지워지므로 건드리지 않는다.
    and exists (select 1 from public.submission s where s.id = old.submission_id);
  return old;
end;
$$;

create trigger submission_history_clear_review_locations
  after delete on public.submission_history
  for each row execute function public.clear_review_locations();

-- 위치를 비우는 것은 리뷰를 고친 것이 아니다 ("고침" 표시를 붙이지 않는다).
create or replace function public.touch_review_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.body is distinct from old.body then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger review_touch_updated_at on public.review;
create trigger review_touch_updated_at
  before update on public.review
  for each row execute function public.touch_review_updated_at();

revoke execute on function public.check_review_location(), public.clear_review_locations(),
  public.touch_review_updated_at() from public, anon, authenticated;
