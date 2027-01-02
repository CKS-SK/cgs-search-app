/**
 * 정책 탭 월별 필터 — 정책 항목에서 'YY년 M월' 표기를 찾아 월 키(YYYY-MM)로 모읍니다.
 *
 * - 정책 항목의 제목·부제·요약·키워드·태그와 날짜(date·updatedAt 등)에서
 *   `26년 12월`, `27년 1월` 같은 표기와 `2026-12-23` 같은 날짜를 모두 인식합니다.
 * - 월 정보가 하나도 없는 항목은 policies.json 의 updatedAt 달에 속한 것으로 봅니다.
 * - 새 달 자료(`27년 1월`)를 policies.json 에 추가하면 별도 설정 없이 칩이 자동으로 생깁니다.
 */

/** 연·월 → 'YYYY-MM' 키. 두 자리 연도(26)는 2000년대로 읽습니다. */
export function monthKeyFromYearMonth(year, month) {
  const y = Number(year)
  const m = Number(month)
  if (!Number.isFinite(y) || !Number.isFinite(m)) return null
  const fullYear = y < 100 ? 2000 + y : y
  if (fullYear < 2000 || fullYear > 2099 || m < 1 || m > 12) return null
  return `${fullYear}-${String(m).padStart(2, '0')}`
}

/** '2026-12' → '26년 12월' */
export function monthLabel(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(key || ''))
  if (!match) return ''
  return `${match[1].slice(2)}년 ${Number(match[2])}월`
}

/** '2026-12-23' · '2026.12.23' · '2026-12' → '2026-12' */
export function monthKeyFromDate(value) {
  const text = String(value || '').trim()
  const match = /^(\d{4})[-./](\d{1,2})(?:[-./]\d{1,2})?/.exec(text)
  if (!match) return null
  return monthKeyFromYearMonth(match[1], match[2])
}

const YEAR_MONTH_PATTERN = /(^|[^\d])(\d{2,4})\s*년\s*(\d{1,2})\s*월/g

/** 정책 항목 하나에 들어 있는 모든 월 키(중복 제거, 등장 순서 유지) */
export function policyMonthKeys(policy) {
  if (!policy || typeof policy !== 'object') return []
  const keys = new Set()
  const parts = [
    policy.title,
    policy.subtitle,
    policy.summary,
    policy.keywords,
    ...(Array.isArray(policy.tags) ? policy.tags : []),
    policy.month,
    policy.period,
    policy.updatedAt,
    policy.updated_at,
    policy.createdAt,
    policy.created_at,
    policy.date,
  ]
  for (const part of parts) {
    if (!part) continue
    const text = String(part)
    YEAR_MONTH_PATTERN.lastIndex = 0
    let match
    while ((match = YEAR_MONTH_PATTERN.exec(text))) {
      const key = monthKeyFromYearMonth(match[2], match[3])
      if (key) keys.add(key)
    }
    const dateKey = monthKeyFromDate(text)
    if (dateKey) keys.add(dateKey)
  }
  return [...keys]
}

/** 항목의 월 키 — 월 표기가 전혀 없으면 updatedAt 달로 보정합니다. */
export function policyMonthKeysWithFallback(policy, fallbackUpdatedAt = '') {
  const keys = policyMonthKeys(policy)
  if (keys.length) return keys
  const fallback = monthKeyFromDate(fallbackUpdatedAt)
  return fallback ? [fallback] : []
}

/** 정책 목록에서 월별 칩 목록을 만듭니다. 최신 월이 앞({ key, label, count }). */
export function collectPolicyMonths(policies, fallbackUpdatedAt = '') {
  const list = Array.isArray(policies) ? policies : []
  const counts = new Map()
  for (const policy of list) {
    for (const key of policyMonthKeysWithFallback(policy, fallbackUpdatedAt)) {
      counts.set(key, (counts.get(key) || 0) + 1)
    }
  }
  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
    .map(([key, count]) => ({ key, label: monthLabel(key), count }))
}
