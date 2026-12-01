-- 비공개 GitHub 저장소 (#113)
--
-- 학생이 프로필에서 GitHub 계정을 연결하면(GitHub App, Contents: Read-only) 그 사용자 액세스 토큰과
-- 갱신 토큰을 서버 키로 암호화해 여기 둔다. 이 테이블은 서버(secret key)만 읽고 쓴다: 브라우저용
-- 권한(anon, authenticated)은 하나도 없다. 연결 여부와 GitHub 아이디만 my_github_login()으로 본인에게 보인다.
-- 끊거나 탈퇴하면 행을 지운다 (GitHub 쪽 권한 취소는 서버가 먼저 한다).

create table public.github_connection (
  user_id uuid primary key references public.profile (id) on delete cascade,
  github_login text not null,
  -- AES-256-GCM, 서버 키(GITHUB_TOKEN_KEY)로 암호화한 값 (iv.tag.암호문, base64)
  access_token text not null,
  refresh_token text,
  access_expires_at timestamptz,
  refresh_expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.github_connection enable row level security;
revoke all on public.github_connection from anon, authenticated;

-- 내 GitHub 연결의 아이디 (연결하지 않았으면 null). 토큰은 돌려주지 않는다.
create function public.my_github_login()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select github_login from public.github_connection where user_id = (select auth.uid());
$$;

revoke execute on function public.my_github_login() from public, anon;
grant execute on function public.my_github_login() to authenticated;
