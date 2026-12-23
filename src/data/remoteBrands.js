import RAW from './remotePairingCodes.json'
import { matchesKoreanPrefix, matchesKoreanToken } from '../koreanSearch'

/**
 * Btv 리모컨 동조 코드 데이터 (315개 제조사)
 * 원천: data/remote-pairing-codes.source.csv  (제조사명, 영문명, 3자리코드, 4자리코드, 구분, 비고)
 * 서버 없이 번들에 들어가므로 검색은 즉시·오프라인으로 동작합니다.
 */

export const REMOTE_GROUPS = ['전체', '주요 대기업', '중소기업', '해외/직구']

/** 현장에서 자주 찾는 브랜드 — 한 손으로 바로 누를 수 있게 */
export const QUICK_BRANDS = [
  '삼성',
  'LG',
  '대우',
  '아남',
  '더함',
  '이노스',
  '샤오미',
  'TCL',
  '노브랜드',
  '하이메이드'
]

/** 검색 비교용 정규화: 소문자 + 공백/문장부호 제거 ("No Brand" = "nobrand") */
function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

/** 낱말 단위(공백·괄호·하이픈 등으로 나눈 뒤) — "삼성"이 "삼성전자"를 찾도록 접두어 비교에 씁니다. */
function splitWords(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

/**
 * 코드 검색용 낱말. 앞자리 0을 붙인 4자리 형태도 함께 넣어
 * "226" 으로도 "0226" 으로도 같은 코드를 찾을 수 있게 합니다.
 */
function codeWords(codes) {
  const list = []
  codes.forEach((code) => {
    list.push(String(code).toLowerCase())
    list.push(String(code).padStart(4, '0').toLowerCase())
  })
  return list
}

export const REMOTE_BRANDS = RAW.map((brand, index) => {
  const codes3 = brand.codes3 || []
  const codes4 = brand.codes4 || []
  const words = [
    ...splitWords(brand.name),
    ...splitWords(brand.en),
    ...splitWords(brand.group),
    ...splitWords(brand.note),
    ...codeWords([...codes3, ...codes4])
  ]
  return {
    id: `${index}-${brand.name}`,
    name: brand.name,
    en: brand.en || '',
    codes3,
    codes4,
    group: brand.group || '',
    note: brand.note || '',
    words: [...new Set(words)],
    textKey: normalizeKey([brand.name, brand.en, brand.group, brand.note, ...codes3, ...codes4].join(' '))
  }
})

export const REMOTE_COUNT = REMOTE_BRANDS.length

function tokensOf(query) {
  return String(query || '')
    .trim()
    .split(/\s+/)
    .map(normalizeKey)
    .filter(Boolean)
}

/**
 * 검색어(여러 단어)를 모두 만족하는 제조사를 남깁니다.
 * 1차: 낱말 접두어 일치(정확한 검색) → 결과가 없으면 2차: 글자 포함(느슨한 검색)
 * 초성(ㅅㅅ → 삼성)과 혼합(삼ㅅ → 삼성) 검색어도 같은 방식으로 맞춥니다.
 */
export function searchRemoteBrands(brands, query) {
  const tokens = tokensOf(query)
  if (!tokens.length) return { list: brands, loose: false }

  const strict = brands.filter((brand) =>
    tokens.every((token) => brand.words.some((word) => matchesKoreanPrefix(word, token)))
  )
  if (strict.length) return { list: strict, loose: false }

  const loose = brands.filter((brand) => tokens.every((token) => matchesKoreanToken(brand.textKey, token)))
  return { list: loose, loose: loose.length > 0 }
}
