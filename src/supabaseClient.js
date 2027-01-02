import { createClient } from '@supabase/supabase-js'

/**
 * .env 파일의 두 값을 읽습니다.
 * 값이 비어 있으면 앱은 "데모 모드"로 동작합니다. (예시 자료로 화면만 미리 보기)
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20

/**
 * 자동 로그인 설정 — 로그인 화면의 '자동 로그인' 체크박스가 이 값을 정합니다.
 *   - 'true'(기본): localStorage에 세션 저장 → 브라우저를 닫아도 로그인 유지
 *   - 'false': sessionStorage에 세션 저장 → 브라우저를 닫으면 로그아웃
 * 세션 토큰(supabase-js가 만든 값)은 이 어댑터를 거쳐 둘 중 한 곳에만 저장됩니다.
 */
const AUTH_REMEMBER_KEY = 'cgs_auth_remember_v1'

function isRememberLogin() {
  try {
    return localStorage.getItem(AUTH_REMEMBER_KEY) !== 'false'
  } catch {
    return true
  }
}

/** 로그인(또는 가입)을 시도하기 전에 '자동 로그인' 선택을 저장합니다. */
export function setRememberLogin(remember) {
  try {
    localStorage.setItem(AUTH_REMEMBER_KEY, remember ? 'true' : 'false')
  } catch {
    /* 저장소를 쓸 수 없으면 기본(자동 로그인) 값으로 동작합니다 */
  }
}

/** 자동 로그인 여부에 따라 localStorage / sessionStorage를 오가는 저장소 어댑터 */
const authStorage = {
  getItem(key) {
    try {
      if (isRememberLogin()) return localStorage.getItem(key) ?? sessionStorage.getItem(key)
      return sessionStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key, value) {
    try {
      if (isRememberLogin()) {
        localStorage.setItem(key, value)
        sessionStorage.removeItem(key)
      } else {
        sessionStorage.setItem(key, value)
        localStorage.removeItem(key)
      }
    } catch {
      /* 저장 공간이 없으면 세션은 이번 화면에서만 유지됩니다 */
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key)
      sessionStorage.removeItem(key)
    } catch {
      /* 무시 */
    }
  }
}

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storage: authStorage
      }
    })
  : null

/** 이미지를 올리는 공개 스토리지 버킷 이름 (supabase/schema.sql 에서 만듭니다) */
export const IMAGE_BUCKET = 'kb-images'

/** 자료 테이블 이름 */
export const ITEMS_TABLE = 'knowledge_items'

/** 검색어 통계(익명 검색 기록) 테이블 이름 — supabase/search_logs.sql 에서 만듭니다 */
export const SEARCH_LOGS_TABLE = 'search_logs'

/** 회원 승인 정보 테이블 이름 — supabase/members.sql 에서 만듭니다 */
export const MEMBER_PROFILES_TABLE = 'user_profiles'

/** 표가 아직 만들어지지 않았을 때의 오류인지 (PostgREST 404 PGRST205 / PostgreSQL 42P01) */
export function isMissingTableError(error) {
  if (!error) return false
  const code = String(error.code || '')
  const message = String(error.message || '')
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /could not find the table|relation .*does not exist/i.test(message)
  )
}
