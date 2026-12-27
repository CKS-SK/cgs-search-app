import { createClient } from '@supabase/supabase-js'

/**
 * .env 파일의 두 값을 읽습니다.
 * 값이 비어 있으면 앱은 "데모 모드"로 동작합니다. (예시 자료로 화면만 미리 보기)
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    })
  : null

/** 이미지를 올리는 공개 스토리지 버킷 이름 (supabase/schema.sql 에서 만듭니다) */
export const IMAGE_BUCKET = 'kb-images'

/** 자료 테이블 이름 */
export const ITEMS_TABLE = 'knowledge_items'

/** 검색어 통계(익명 검색 기록) 테이블 이름 — supabase/search_logs.sql 에서 만듭니다 */
export const SEARCH_LOGS_TABLE = 'search_logs'
