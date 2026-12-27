import { supabase, isSupabaseConfigured, SEARCH_LOGS_TABLE } from './supabaseClient'

/**
 * 검색어 통계 기록 — 6개 탭의 검색어를 익명으로 Supabase `search_logs` 표에 남깁니다.
 *
 * - 기록하는 값은 검색어(query)·탭(tab)·결과 수(result_count)·시각(기본값 now)뿐입니다.
 *   이름·전화번호·IP·기기 ID 같은 개인정보는 절대 보내지 않습니다.
 * - 타이핑 도중의 중간 글자("ㅎ", "휴", "휴먼")가 줄줄이 쌓이지 않도록 1.5초 디바운스합니다.
 * - 같은 탭에서 직전에 기록한 것과 같은 검색어(대소문자·공백 차이만 있는 것 포함)는 다시 보내지 않습니다.
 * - 표가 아직 없거나 네트워크가 끊겨도 콘솔 경고 없이 조용히 무시해 일반 사용자 화면에 영향이 없습니다.
 */

const DEBOUNCE_MS = 1500
const MAX_QUERY_LENGTH = 60
const VALID_TABS = new Set(['search', 'remote', 'rnid', 'policy', 'branch', 'contact'])

let timer = null
let pending = null
const lastLoggedKey = new Map()
let tableMissing = false

/** 비교용 정규화: 앞뒤 공백 제거, 연속 공백 하나로, 소문자 */
function normalizeForCompare(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

/** 저장용 검색어: 앞뒤·연속 공백 정리 후 60자(유니코드 문자 기준)까지 */
function cleanQuery(value) {
  const text = String(value || '').trim().replace(/\s+/g, ' ')
  return Array.from(text).slice(0, MAX_QUERY_LENGTH).join('')
}

function keyOf(tab, normalized) {
  return `${tab}::${normalized}`
}

/** 그 탭에 대기 중인(아직 안 보낸) 기록이 있으면 취소합니다. */
function cancelPending(tab) {
  if (pending && pending.tab === tab) {
    if (timer) clearTimeout(timer)
    timer = null
    pending = null
  }
}

/** 표가 아직 만들어지지 않았을 때의 오류인지 (PostgREST 404 PGRST205 / PostgreSQL 42P01) */
function isMissingTableError(error) {
  if (!error) return false
  const code = String(error.code || '')
  const message = String(error.message || '')
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /could not find the table|relation .*does not exist/i.test(message)
  )
}

function flush(payload) {
  if (!supabase || tableMissing) return
  try {
    // supabase-js 쿼리 빌더는 then 을 호출하는 순간 요청을 보냅니다. (fire-and-forget)
    Promise.resolve(supabase.from(SEARCH_LOGS_TABLE).insert(payload))
      .then((result) => {
        // 표가 없으면 이번 실행(세션) 동안은 더 보내지 않아 404 요청이 반복되지 않게 합니다.
        if (result && isMissingTableError(result.error)) tableMissing = true
      })
      .catch(() => {
        /* 네트워크 오류 등은 조용히 무시 */
      })
  } catch {
    /* 어떤 오류도 화면에 드러내지 않습니다 */
  }
}

/**
 * 검색어가 바뀔 때마다 호출합니다. (탭 안의 검색 입력칸과 결과 개수가 바뀌면)
 * 빈 검색어를 넘기면 그 탭의 "직전 기록" 상태만 초기화하고 아무것도 기록하지 않습니다.
 *
 * @param {{ tab: string, query: string, resultCount?: number }} event
 */
export function logSearchEvent({ tab, query, resultCount = 0 }) {
  if (!isSupabaseConfigured || !supabase) return
  if (!VALID_TABS.has(tab)) return

  const cleaned = cleanQuery(query)
  const normalized = normalizeForCompare(cleaned)

  // 빈 검색어(지우기·탭 이동·초기 상태)는 기록하지 않습니다.
  if (!normalized) {
    cancelPending(tab)
    lastLoggedKey.delete(tab)
    return
  }

  const key = keyOf(tab, normalized)
  // 직전에 보낸 검색어와 같으면 중복 전송하지 않습니다 (결과 수만 바뀐 경우 포함).
  if (lastLoggedKey.get(tab) === key) {
    cancelPending(tab)
    return
  }

  const count = Math.max(0, Math.round(Number(resultCount) || 0))
  const payload = {
    tab,
    query: cleaned,
    result_count: count
  }
  if (!payload.query) return

  pending = { ...payload, key }
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    const next = pending
    pending = null
    if (!next) return
    const { key: nextKey, ...row } = next
    if (lastLoggedKey.get(row.tab) === nextKey) return
    lastLoggedKey.set(row.tab, nextKey)
    flush(row)
  }, DEBOUNCE_MS)
}
