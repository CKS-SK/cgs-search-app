/**
 * 한글 초성 검색 공용 헬퍼
 *
 * - 일반 검색어(완성형 한글·영문·숫자): 지금처럼 소문자·공백/문장부호 무시 부분 일치
 *   ("WiFi 7" → "wifi7" 포함 여부)
 * - 초성만 있는 검색어(ㄹㅁㅋ, ㅇㅈㅊㄱㅎ, ㅅㅇ …): 대상 글자의 초성과 맞춰 봅니다.
 *   공백은 무시하므로 "ㄹㅁㅋㅎㅋ" 도 "리모컨 핫키" 에 걸립니다.
 * - 혼합 검색어(리모ㅋ, 인증ㅊㄱ, 공유ㄱ …): 글자마다 완성형은 그대로, 자음은 초성으로
 *   맞춰 봅니다. ("인증ㅊㄱ" → "인증초기화")
 * - 쌍자음(ㄲㄸㅃㅆㅉ)은 입력한 자음 그대로 맞춥니다. (까/따/빠/싸/짜 의 초성만 ㄲㄸㅃㅆㅉ)
 */

/** 한글 완성형 음절의 초성 19자 (유니코드 U+AC00~U+D7A3 순서) */
export const HANGUL_CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'

const CHOSEONG_SET = new Set(Array.from(HANGUL_CHOSEONG))
const SYLLABLE_START = 0xac00
const SYLLABLE_END = 0xd7a3
const SYLLABLE_STRIDE = 21 * 28 // 588

/** 검색 비교용 정규화: NFC + 소문자 + 공백/문장부호 제거 ("WiFi 7" = "wifi7") */
export function normalizeKoreanSearch(value) {
  return String(value ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

/** 한 글자가 한글 완성형 음절이면 그 초성(ㄱ~ㅎ)을, 아니면 빈 문자열을 돌려줍니다. */
function choseongOfChar(ch) {
  const code = ch.codePointAt(0)
  if (code < SYLLABLE_START || code > SYLLABLE_END) return ''
  return HANGUL_CHOSEONG[Math.floor((code - SYLLABLE_START) / SYLLABLE_STRIDE)]
}

/** 한 글자가 초성으로 쓸 수 있는 자음(ㄱㄲㄴ…ㅎ)인지 */
export function isChoseongChar(ch) {
  return CHOSEONG_SET.has(ch)
}

/**
 * 문자열에서 초성을 뽑습니다.
 * 한글 완성형 음절은 초성으로 바꾸고, 영문·숫자·기호는 글자 그대로 둡니다.
 * (예: "리모컨 핫키" → "ㄹㅁㅋㅎㅋ", "Air 인증초기화" → "Air ㅇㅈㅊㄱㅎ")
 */
export function getChoseong(str) {
  return Array.from(String(str ?? '').normalize('NFC'))
    .map((ch) => choseongOfChar(ch) || ch)
    .join('')
}

/** 검색어가 초성(자음)만으로 이루어졌는지 (공백·문장부호 무시) */
export function isChoseongOnlyQuery(query) {
  const token = normalizeKoreanSearch(query)
  if (!token) return false
  return Array.from(token).every(isChoseongChar)
}

function hasChoseongChar(chars) {
  return chars.some(isChoseongChar)
}

/**
 * 정규화된 대상 문자열 안에서 정규화된 토큰이 글자별로 이어서 맞는지 봅니다.
 * - 토큰 글자가 자음(ㄱ~ㅎ)이면 대상 글자의 초성과 비교 (대상 글자 자체가 같은 자음이어도 맞음)
 * - 그 밖의 글자는 소문자 그대로 비교
 */
function matchesChars(targetChars, targetChoseong, tokenChars) {
  const last = targetChars.length - tokenChars.length
  for (let start = 0; start <= last; start += 1) {
    let ok = true
    for (let offset = 0; offset < tokenChars.length; offset += 1) {
      const q = tokenChars[offset]
      const index = start + offset
      if (isChoseongChar(q)) {
        if (targetChoseong[index] !== q && targetChars[index] !== q) {
          ok = false
          break
        }
      } else if (targetChars[index] !== q) {
        ok = false
        break
      }
    }
    if (ok) return true
  }
  return false
}

function prepare(text) {
  const chars = Array.from(normalizeKoreanSearch(text))
  const choseong = chars.map((ch) => choseongOfChar(ch))
  return { chars, choseong }
}

/**
 * 한 덩어리 검색어(공백 없는 토큰)가 대상 문자열에 맞는지 봅니다.
 * 앞뒤 공백·문장부호는 무시합니다.
 */
export function matchesKoreanToken(text, token) {
  const normalizedToken = normalizeKoreanSearch(token)
  if (!normalizedToken) return true
  const normalizedText = normalizeKoreanSearch(text)
  if (!normalizedText) return false
  if (normalizedText.includes(normalizedToken)) return true
  const tokenChars = Array.from(normalizedToken)
  if (!hasChoseongChar(tokenChars)) return false
  const { chars, choseong } = prepare(normalizedText)
  return matchesChars(chars, choseong, tokenChars)
}

/**
 * 검색어가 대상 문자열(낱말 하나)의 맨 앞부터 맞는지 봅니다. (제조사명 접두어 검색용)
 * "삼성" → "삼성전자" ✓, "삼ㅅ" → "삼성전자" ✓, "ㅅㅅ" → "삼성전자" ✓
 */
export function matchesKoreanPrefix(text, token) {
  const normalizedToken = normalizeKoreanSearch(token)
  if (!normalizedToken) return true
  const normalizedText = normalizeKoreanSearch(text)
  if (!normalizedText) return false
  if (normalizedText.startsWith(normalizedToken)) return true
  const tokenChars = Array.from(normalizedToken)
  if (!hasChoseongChar(tokenChars)) return false
  const { chars, choseong } = prepare(normalizedText)
  if (tokenChars.length > chars.length) return false
  for (let offset = 0; offset < tokenChars.length; offset += 1) {
    const q = tokenChars[offset]
    if (isChoseongChar(q)) {
      if (choseong[offset] !== q && chars[offset] !== q) return false
    } else if (chars[offset] !== q) {
      return false
    }
  }
  return true
}

/**
 * 검색어 전체(공백으로 나눈 여러 토큰)가 모두 대상 문자열에 맞는지 봅니다.
 * 예) matchesKoreanQuery("리모컨 핫키", "ㄹㅁㅋ ㅎㅋ") → true
 */
export function matchesKoreanQuery(text, query) {
  const tokens = koreanSearchTokens(query)
  if (!tokens.length) return true
  return tokens.every((token) => matchesKoreanToken(text, token))
}

/** 검색어를 정규화된 토큰 배열로 나눕니다. (탭 공통) */
export function koreanSearchTokens(query) {
  return String(query ?? '')
    .trim()
    .split(/\s+/)
    .map(normalizeKoreanSearch)
    .filter(Boolean)
}
