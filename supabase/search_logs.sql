-- =====================================================================
--  ㅊㄱㅅ 자료검색 — 검색어 통계(search_logs) 기록표 설정 SQL
--  사용법: Supabase 대시보드 > 왼쪽 메뉴 SQL Editor > New query >
--          이 파일 내용 전체를 붙여넣고 [Run] 한 번만 누르면 됩니다.
--  여러 번 실행해도 안전하도록 작성했습니다(이미 있으면 건너뜀).
-- =====================================================================
--  기록 내용: 검색어(query)·탭(tab)·결과 수(result_count)·시각(created_at)만 익명 저장
--            이름·전화번호·IP·기기 ID 같은 개인정보는 기록하지 않습니다.
--  권한(RLS)
--    - 누구나(anon, authenticated): INSERT만 가능 (읽기·수정·삭제 불가)
--    - 로그인한 관리자(authenticated): SELECT·DELETE만 가능 (수정 불가)
-- =====================================================================

-- 1) 검색어 기록표
create table if not exists public.search_logs (
  id bigint generated always as identity primary key,
  query text not null check (char_length(trim(query)) between 1 and 60),
  tab text not null check (tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')),
  result_count integer not null default 0 check (result_count >= 0),
  created_at timestamptz not null default now()
);

comment on table public.search_logs is 'ㅊㄱㅅ 앱 6개 탭의 익명 검색어 기록(검색어·탭·결과 수·시각)';

create index if not exists idx_search_logs_created_at on public.search_logs (created_at desc);
create index if not exists idx_search_logs_tab_created on public.search_logs (tab, created_at desc);

-- 2) 표 접근 권한 — 필요한 것만 최소로 허용
grant insert on public.search_logs to anon, authenticated;
grant select, delete on public.search_logs to authenticated;
grant usage, select on sequence public.search_logs_id_seq to anon, authenticated;

revoke select, delete, update on public.search_logs from anon;
revoke update on public.search_logs from authenticated;

-- 3) 행 수준 보안(RLS)
alter table public.search_logs enable row level security;

-- 누구나 익명으로 검색어 INSERT만 가능 (읽기/수정/삭제 불가)
drop policy if exists "Anyone can insert search logs" on public.search_logs;
create policy "Anyone can insert search logs"
  on public.search_logs for insert
  to anon, authenticated
  with check (
    char_length(trim(query)) between 1 and 60
    and tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')
    and result_count >= 0
  );

-- 읽기·삭제는 로그인된 관리자 계정(authenticated, 회원가입 차단 상태)만 가능
drop policy if exists "Admin can read search logs" on public.search_logs;
create policy "Admin can read search logs"
  on public.search_logs for select
  to authenticated
  using (true);

drop policy if exists "Admin can delete search logs" on public.search_logs;
create policy "Admin can delete search logs"
  on public.search_logs for delete
  to authenticated
  using (true);

-- 4) 새 표를 API(PostgREST)가 바로 알아보도록 스키마 캐시를 새로 고칩니다.
notify pgrst, 'reload schema';
