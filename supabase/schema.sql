-- =====================================================================
--  ㅊㄱㅅ 자료검색 — Supabase 설정 SQL
--  사용법: Supabase 대시보드 > 왼쪽 메뉴 SQL Editor > New query >
--          이 파일 내용 전체를 붙여넣고 [Run] 한 번만 누르면 됩니다.
--  여러 번 실행해도 안전하도록 작성했습니다(이미 있으면 건너뜀).
-- =====================================================================

-- 1) 확장 기능 (UUID 생성, 부분 문자열 검색 인덱스)
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ---------------------------------------------------------------------
-- 2) 자료 테이블
-- ---------------------------------------------------------------------
create table if not exists public.knowledge_items (
  id          uuid primary key default gen_random_uuid(),
  title       text        not null,
  tags        text[]      not null default '{}',
  body        text        not null default '',
  image_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.knowledge_items is '앱에 등록되는 공개 자료(제목/키워드/본문/사진)';

-- 검색 속도를 위한 인덱스
create index if not exists knowledge_items_created_at_idx
  on public.knowledge_items (created_at desc);

create index if not exists knowledge_items_title_trgm_idx
  on public.knowledge_items using gin (title gin_trgm_ops);

create index if not exists knowledge_items_body_trgm_idx
  on public.knowledge_items using gin (body gin_trgm_ops);

create index if not exists knowledge_items_tags_idx
  on public.knowledge_items using gin (tags);

-- 수정 시간 자동 갱신
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists knowledge_items_touch_updated_at on public.knowledge_items;
create trigger knowledge_items_touch_updated_at
  before update on public.knowledge_items
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 3) 접근 권한 (RLS)
--    - 누구나(anon): 조회만 가능  → 로그인 없이 검색
--    - 로그인한 관리자(authenticated): 추가/수정/삭제 가능
-- ---------------------------------------------------------------------
alter table public.knowledge_items enable row level security;

grant select on public.knowledge_items to anon, authenticated;
grant insert, update, delete on public.knowledge_items to authenticated;

drop policy if exists "kb_items_public_read" on public.knowledge_items;
create policy "kb_items_public_read"
  on public.knowledge_items for select
  to anon, authenticated
  using (true);

drop policy if exists "kb_items_admin_insert" on public.knowledge_items;
create policy "kb_items_admin_insert"
  on public.knowledge_items for insert
  to authenticated
  with check (true);

drop policy if exists "kb_items_admin_update" on public.knowledge_items;
create policy "kb_items_admin_update"
  on public.knowledge_items for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "kb_items_admin_delete" on public.knowledge_items;
create policy "kb_items_admin_delete"
  on public.knowledge_items for delete
  to authenticated
  using (true);

-- ---------------------------------------------------------------------
-- 4) 사진 저장소 버킷 (공개 읽기)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kb-images', 'kb-images', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 10485760,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "kb_images_public_read" on storage.objects;
create policy "kb_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'kb-images');

drop policy if exists "kb_images_admin_insert" on storage.objects;
create policy "kb_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'kb-images');

drop policy if exists "kb_images_admin_update" on storage.objects;
create policy "kb_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'kb-images')
  with check (bucket_id = 'kb-images');

drop policy if exists "kb_images_admin_delete" on storage.objects;
create policy "kb_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'kb-images');

-- ---------------------------------------------------------------------
-- 5) (선택) 첫 자료 2건 넣어 보기 — 화면이 비어 있을 때 테스트용
--    필요 없으면 이 부분은 지우거나 실행하지 않아도 됩니다.
-- ---------------------------------------------------------------------
insert into public.knowledge_items (title, tags, body, image_url)
select * from (
  values
    ('샘플: WiFi 7 공유기 정리',
     array['WiFi7', '공유기', '네트워크'],
     '이 글은 샘플 자료입니다. 관리자 탭에서 수정하거나 삭제해 주세요. WiFi 7은 6GHz 대역과 320MHz 채널을 써서 속도가 빠릅니다.',
     null),
    ('샘플: 현장 설치 체크리스트',
     array['설치', '체크리스트'],
     '1. 회선 확인 2. 공유기 연결 3. 관리자 페이지 설정 4. WiFi 이름·비밀번호 설정 5. 속도 측정',
     null)
) as seed(title, tags, body, image_url)
where not exists (select 1 from public.knowledge_items);

-- =====================================================================
--  ⚠️ 마지막으로 꼭 확인하세요 (보안)
--  이 앱은 "로그인한 사람은 자료를 쓸 수 있다"는 구조입니다.
--  따라서 Supabase > Authentication > Sign In / Providers 에서
--  [Allow new users to sign up](회원가입 허용) 을 반드시 꺼 주세요.
--  관리자 계정은 Authentication > Users > Add user 로 직접 만듭니다.
--  (README_출시가이드.md 3-5단계 참고)
-- =====================================================================
