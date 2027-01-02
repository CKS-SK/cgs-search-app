-- =====================================================================
--  ㅊㄱㅅ 자료검색 — 회원가입·관리자 승인(members) 설정 SQL
--  사용법: Supabase 대시보드 > 왼쪽 메뉴 SQL Editor > New query >
--          이 파일 내용 전체를 붙여넣고 [Run] 한 번만 누르면 됩니다.
--  여러 번 실행해도 안전하도록 작성했습니다(이미 있으면 건너뜀).
--
--  ⚠️ 실행 전 Supabase 대시보드에서 꼭 확인하세요 (2가지)
--    1) Authentication > Sign In / Providers > User Signups
--         [Allow new users to sign up] = ON   (회원가입 허용)
--    2) Authentication > Sign In / Providers > Email
--         [Confirm email] = OFF                (가입 즉시 로그인·승인 대기)
--
--  ※ 관리자 계정(vmfkznr@gmail.com)은 회원가입·별도 계정 생성 없이
--     기존 계정 그대로 로그인하며 is_admin()으로 즉시 관리자 권한을 받습니다.
--  ※ 110으로 시작하는 7자리 사번(^110[0-9]{4}$)은 가입 트리거에서 자동 승인됩니다
--     (approved_by = 'auto(110)'). 이 규칙은 회원 화면에 표시하지 않습니다.
--  ※ 이 파일을 실행한 뒤에는 schema.sql·search_logs.sql을 다시 실행하지 마세요.
--     (기존의 느슨한 정책으로 되돌아갑니다. 이 파일만 다시 실행하면 됩니다.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) 회원 프로필 표 (비밀번호는 저장하지 않음 — Supabase Auth가 해시로 관리)
-- ---------------------------------------------------------------------
create table if not exists public.user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  emp_id      text        not null unique check (char_length(btrim(emp_id)) > 0),
  name        text        not null,
  status      text        not null default 'pending'
              check (status in ('pending', 'approved', 'rejected', 'suspended')),
  role        text        not null default 'member'
              check (role in ('member', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  approved_at timestamptz,
  approved_by text
);

comment on table public.user_profiles is
  'ㅊㄱㅅ 회원 승인 정보(사번·이름·상태·권한). 비밀번호는 저장하지 않고 Supabase Auth가 해시로 관리합니다.';

create index if not exists user_profiles_status_idx
  on public.user_profiles (status);
create index if not exists user_profiles_created_at_idx
  on public.user_profiles (created_at desc);

-- 수정 시간 자동 갱신 (schema.sql 의 touch_updated_at 재사용)
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_profiles_touch_updated_at on public.user_profiles;
create trigger user_profiles_touch_updated_at
  before update on public.user_profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2) 권한 헬퍼 함수 (security definer — user_profiles RLS를 우회해 안전하게 판별)
--    - is_admin(): 관리자 이메일(vmfkznr@gmail.com)이거나 승인된 admin 프로필
--    - is_approved_member(): 관리자이거나 status = 'approved' 인 회원
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'vmfkznr@gmail.com'
    or exists (
      select 1
      from public.user_profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.status = 'approved'
    );
$$;

create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.user_profiles p
      where p.id = auth.uid()
        and p.status = 'approved'
    );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_approved_member() from public;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_approved_member() to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 3) auth.users 가입 트리거 — 사번 합성 이메일(@cgs-member.local) 또는
--    raw_user_meta_data.emp_id 가 있으면 status='pending' 프로필을 자동 생성
-- ---------------------------------------------------------------------
create or replace function public.handle_new_member_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email  text := lower(coalesce(new.email, ''));
  v_meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_emp_id text := upper(regexp_replace(coalesce(v_meta ->> 'emp_id', ''), '\s+', '', 'g'));
  v_name   text := btrim(coalesce(v_meta ->> 'name', ''));
  v_status text := 'pending';
  v_approved_at timestamptz := null;
  v_approved_by text := null;
begin
  -- 회원(사번 합성 이메일)이나 emp_id 메타데이터가 있는 가입만 프로필을 만듭니다.
  -- 관리자 이메일(vmfkznr@gmail.com)은 프로필 없이 is_admin()으로 바로 들어옵니다.
  if v_email not like '%@cgs-member.local' and v_emp_id = '' then
    return new;
  end if;

  if v_emp_id = '' then
    v_emp_id := upper(split_part(v_email, '@', 1));
  end if;
  if v_name = '' then
    v_name := v_emp_id;
  end if;

  -- 110으로 시작하는 7자리 사번은 자동 승인합니다. (이 규칙은 회원 화면에 노출하지 않습니다)
  if v_emp_id ~ '^110[0-9]{4}$' then
    v_status := 'approved';
    v_approved_at := now();
    v_approved_by := 'auto(110)';
  end if;

  begin
    insert into public.user_profiles (id, emp_id, name, status, role, approved_at, approved_by)
    values (new.id, v_emp_id, v_name, v_status, 'member', v_approved_at, v_approved_by)
    on conflict (id) do nothing;
  exception
    when unique_violation then
      -- 같은 사번이 이미 있으면 가입 자체를 막지 않고 조용히 넘어갑니다.
      null;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_member on auth.users;
create trigger on_auth_user_created_member
  after insert on auth.users
  for each row execute function public.handle_new_member_user();

-- 이미 가입해 대기 중인 110 사번 회원도 자동 승인 기준에 맞춥니다. (여러 번 실행해도 안전)
update public.user_profiles
   set status = 'approved',
       approved_at = coalesce(approved_at, now()),
       approved_by = coalesce(approved_by, 'auto(110)')
 where status = 'pending'
   and emp_id ~ '^110[0-9]{4}$';

-- ---------------------------------------------------------------------
-- 4) 회원 프로필 RLS
--    - 본인: 자기 행만 조회
--    - 관리자: 전체 조회·수정(승인/거절/정지/복구)·삭제
--    - INSERT는 가입 트리거(security definer)만 수행 (클라이언트 직접 INSERT 불가)
-- ---------------------------------------------------------------------
alter table public.user_profiles enable row level security;

revoke all on public.user_profiles from anon;
grant select, update, delete on public.user_profiles to authenticated;
grant all on public.user_profiles to service_role;

drop policy if exists "user_profiles_select_own" on public.user_profiles;
create policy "user_profiles_select_own"
  on public.user_profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "user_profiles_admin_select" on public.user_profiles;
create policy "user_profiles_admin_select"
  on public.user_profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists "user_profiles_admin_update" on public.user_profiles;
create policy "user_profiles_admin_update"
  on public.user_profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "user_profiles_admin_delete" on public.user_profiles;
create policy "user_profiles_admin_delete"
  on public.user_profiles for delete
  to authenticated
  using (public.is_admin());

-- 관리자 본인 행 보호 가드: 본인 계정을 삭제·정지·강등하지 못하게 막습니다.
create or replace function public.protect_own_admin_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and old.id = auth.uid() then
    if tg_op = 'DELETE' then
      raise exception '본인 관리자 계정은 삭제할 수 없어요.';
    end if;
    if new.status <> 'approved' or new.role <> 'admin' then
      raise exception '본인 관리자 계정은 정지하거나 권한을 뺄 수 없어요.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists user_profiles_protect_own_admin on public.user_profiles;
create trigger user_profiles_protect_own_admin
  before update or delete on public.user_profiles
  for each row execute function public.protect_own_admin_profile();

-- ---------------------------------------------------------------------
-- 5) knowledge_items RLS 강화 — 승인된 회원은 읽기만, 쓰기는 관리자만
-- ---------------------------------------------------------------------
alter table public.knowledge_items enable row level security;

revoke all on public.knowledge_items from anon;
grant select on public.knowledge_items to authenticated;
grant insert, update, delete on public.knowledge_items to authenticated;

drop policy if exists "kb_items_public_read" on public.knowledge_items;
drop policy if exists "kb_items_member_read" on public.knowledge_items;
create policy "kb_items_member_read"
  on public.knowledge_items for select
  to authenticated
  using (public.is_approved_member());

drop policy if exists "kb_items_admin_insert" on public.knowledge_items;
create policy "kb_items_admin_insert"
  on public.knowledge_items for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "kb_items_admin_update" on public.knowledge_items;
create policy "kb_items_admin_update"
  on public.knowledge_items for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "kb_items_admin_delete" on public.knowledge_items;
create policy "kb_items_admin_delete"
  on public.knowledge_items for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- 6) kb-images 사진 저장소 쓰기 정책 강화 — 쓰기는 관리자만 (읽기는 공개 유지)
-- ---------------------------------------------------------------------
drop policy if exists "kb_images_admin_insert" on storage.objects;
create policy "kb_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'kb-images' and public.is_admin());

drop policy if exists "kb_images_admin_update" on storage.objects;
create policy "kb_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'kb-images' and public.is_admin())
  with check (bucket_id = 'kb-images' and public.is_admin());

drop policy if exists "kb_images_admin_delete" on storage.objects;
create policy "kb_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'kb-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- 7) search_logs RLS 강화 — 기록(INSERT)은 승인된 회원, 읽기·삭제는 관리자만
-- ---------------------------------------------------------------------
alter table public.search_logs enable row level security;

revoke all on public.search_logs from anon;
revoke all on sequence public.search_logs_id_seq from anon;
grant insert on public.search_logs to authenticated;
grant select, delete on public.search_logs to authenticated;
grant usage, select on sequence public.search_logs_id_seq to authenticated;
revoke update on public.search_logs from authenticated;

drop policy if exists "Anyone can insert search logs" on public.search_logs;
drop policy if exists "Approved members can insert search logs" on public.search_logs;
create policy "Approved members can insert search logs"
  on public.search_logs for insert
  to authenticated
  with check (
    public.is_approved_member()
    and char_length(trim(query)) between 1 and 60
    and tab in ('search', 'remote', 'rnid', 'policy', 'branch', 'contact')
    and result_count >= 0
  );

drop policy if exists "Admin can read search logs" on public.search_logs;
create policy "Admin can read search logs"
  on public.search_logs for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can delete search logs" on public.search_logs;
create policy "Admin can delete search logs"
  on public.search_logs for delete
  to authenticated
  using (public.is_admin());

-- 8) 새 표·함수·정책을 API(PostgREST)가 바로 알아보도록 스키마 캐시를 새로 고칩니다.
notify pgrst, 'reload schema';
