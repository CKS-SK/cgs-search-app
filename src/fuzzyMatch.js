/**
 * 경량 한글 퍼지 매칭 — 검색 결과가 0건일 때 "혹시 이걸 찾으셨나요?" 추천용
 *
 * 외부 라이브러리 없이 순수 JS로 가볍게 동작합니다.
 * - 한글은 자모 단위로 분해합니다. (휴면시아 ↔ 휴먼시아 → ㅎㅠㅁㅕㄴㅅㅣㅇㅏ ↔ ㅎㅠㅁㅓㄴㅅㅣㅇㅏ → 자모 1개 차이)
 * - 점수 = 0.8 × 자모 편집 유사도(Levenshtein, 대상의 아무 구간과 비교하는 semi-global) + 0.2 × 자모 bigram 재현율
 *   → 대상 이름이 길어도("호매실 휴먼시아 3단지") 검색어가 들어 있는 부분 구간과 비교하므로
 *     "휴면시아" 같은 일부 입력·오타도 정확히 잡아냅니다.
 * - 영문·숫자는 소문자 글자 그대로 비교합니다. (HDMl ↔ HDMI → l/i 1글자 차이)
 * - 무관한 검색어(zzzzz, 12345678)는 점수가 낮아 임계값(THRESHOLD) 아래로 떨어져 추천되지 않습니다.
 */

import { normalizeKoreanSearch } from './koreanSearch.js'

/** 한글 완성형 음절의 초성 19자 (유니코드 U+AC00~U+D7A3 순서) */
const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
/** 중성 21자 */
const JUNGSEONG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
/** 종성 28자 (0은 받침 없음) */
const JONGSEONG = [
  '',
  'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ',
  'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ',
  'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ',
  'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
]

/** 겹모음·겹받침은 한 글자 그대로 두고 비교합니다. (ㅘ, ㄳ 등) */
const SYLLABLE_START = 0xac00
const SYLLABLE_END = 0xd7a3

/** 문자열을 자모 토큰 배열로 분해합니다. (한글 음절 → 초성·중성·종성, 그 밖은 소문자 글자) */
export function decomposeToJamo(value) {
  const source = String(value ?? '').normalize('NFC').toLowerCase()
  const tokens = []
  for (const ch of source) {
    const code = ch.codePointAt(0)
    if (code >= SYLLABLE_START && code <= SYLLABLE_END) {
      const index = code - SYLLABLE_START
      const cho = Math.floor(index / 588)
      const jung = Math.floor((index % 588) / 28)
      const jong = index % 28
      tokens.push(CHOSEONG[cho])
      tokens.push(JUNGSEONG[jung])
      if (jong > 0) tokens.push(JONGSEONG[jong])
    } else if (ch.trim()) {
      tokens.push(ch)
    }
  }
  return tokens
}

/**
 * 검색어 자모 배열(q)이 대상 자모 배열(t)의 어느 구간과 가장 비슷한지,
 * 그 구간과의 최소 편집 거리(삽입·삭제·치환)를 구합니다. (semi-global Levenshtein)
 * 대상 앞뒤의 남는 글자는 비용 없이 무시합니다.
 */
function semiGlobalDistance(q, t) {
  const n = q.length
  const m = t.length
  if (!n) return 0
  if (!m) return n
  let prev = new Array(m + 1).fill(0) // q의 0글자는 대상 어느 위치에서든 비용 0으로 시작
  let curr = new Array(m + 1)
  for (let i = 1; i <= n; i += 1) {
    curr[0] = i
    const qc = q[i - 1]
    for (let j = 1; j <= m; j += 1) {
      const cost = qc === t[j - 1] ? 0 : 1
      const sub = prev[j - 1] + cost
      const del = prev[j] + 1
      const ins = curr[j - 1] + 1
      curr[j] = sub < del ? (sub < ins ? sub : ins) : del < ins ? del : ins
    }
    const swap = prev
    prev = curr
    curr = swap
  }
  let best = prev[0]
  for (let j = 1; j <= m; j += 1) {
    if (prev[j] < best) best = prev[j]
  }
  return best
}

/** 검색어 bigram(자모 두 글자) 중 대상 안에 있는 비율 (0~1) */
function bigramRecall(q, t) {
  if (q.length < 2) return t.includes(q[0]) ? 1 : 0
  const targetBigrams = new Set()
  for (let i = 0; i < t.length - 1; i += 1) targetBigrams.add(t[i] + t[i + 1])
  let hit = 0
  const total = q.length - 1
  for (let i = 0; i < total; i += 1) {
    if (targetBigrams.has(q[i] + q[i + 1])) hit += 1
  }
  return hit / total
}

/** 정규화된 검색어의 '글자 수' (자모 분해 전, 한글 음절 1자 = 1) */
export function fuzzyQueryLength(query) {
  return Array.from(normalizeKoreanSearch(query)).length
}

/**
 * 검색어와 대상 문자열 하나의 유사도 0~1.
 * 같은 문자열이 들어 있으면 1에 가깝고, 전혀 다르면 0에 가깝습니다.
 */
export function fuzzyScore(query, target) {
  const q = decomposeToJamo(normalizeKoreanSearch(query))
  const t = decomposeToJamo(normalizeKoreanSearch(target))
  if (!q.length || !t.length) return 0
  const distance = semiGlobalDistance(q, t)
  const editSim = Math.max(0, 1 - distance / q.length)
  const bigram = bigramRecall(q, t)
  return 0.8 * editSim + 0.2 * bigram
}

/** 추천으로 띄우는 최소 유사도 — 무관한 검색어에 엉뚱한 결과가 나오지 않게 */
export const FUZZY_THRESHOLD = 0.65

/**
 * 검색 결과가 0건일 때 비슷한 후보를 최대 limit(기본 3)개 돌려줍니다.
 * @param {string} query 사용자가 입력한 검색어
 * @param {Array} candidates 후보 목록
 * @param {(item: any) => Array<string>} getFields 후보에서 비교할 문자열 목록 (비교 전 정규화됩니다)
 * @param {{ limit?: number, threshold?: number }} [options]
 * @returns {Array<{ item: any, score: number }>} 유사도 높은 순 (같은 점수는 원래 순서)
 */
export function findFuzzySuggestions(query, candidates, getFields, options = {}) {
  const { limit = 3, threshold = FUZZY_THRESHOLD } = options
  const normalizedQuery = normalizeKoreanSearch(query)
  if (fuzzyQueryLength(normalizedQuery) < 2) return []
  const scored = []
  for (const item of candidates) {
    const fields = getFields(item) || []
    let best = 0
    for (const field of fields) {
      if (!field) continue
      const score = fuzzyScore(normalizedQuery, field)
      if (score > best) best = score
    }
    if (best >= threshold) scored.push({ item, score: best })
  }
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit)
}
