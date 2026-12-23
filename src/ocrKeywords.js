/* ===================================================================
   관리자 자동 OCR — 사진 속 한글·영문 글자 추출 → 검색 키워드 정제
   - tesseract.js(무료 오픈소스, 클라이언트 실행)는 이 모듈의
     recognizeImageKeywords() 안에서만 동적 import 합니다.
     → 일반 사용자 화면(검색·리모컨·RNID·정책·지점·연락처) 번들에는 포함되지 않음.
   - OCR 원문에서 검색에 쓸 만한 토큰(IP·전화번호·모델명·한글 단어)만 골라 냅니다.
   =================================================================== */

export const OCR_MAX_KEYWORDS = 180
export const OCR_MAX_TOTAL_CHARS = 4500
export const OCR_FAIL_MESSAGE = '글자 자동 추출에 실패했습니다. 직접 키워드를 입력해 주세요.'
export const OCR_SKIP_MESSAGE = '잠금 자료는 보안을 위해 자동 글자 추출을 건너뜁니다.'

const HANGUL_RE = /[\uAC00-\uD7A3]/
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/
const PHONE_RE = /^(?:0\d{1,2}-?\d{3,4}-?\d{4}|1[5-9]\d{2}-?\d{4})$/
const ALLOWED_TOKEN_RE = /^[가-힣A-Za-z0-9][가-힣A-Za-z0-9._+#-]*$/
const EDGE_TRIM_RE = /^[._\-+#/]+|[._\-+#/]+$/g

// 두 글자만 남는 영문 토큰은 OCR 잡음(YH, AL 등)일 때가 많아, 실제로 자주 쓰는 것만 허용합니다.
const SHORT_ALPHA_ALLOW = new Set(['tv', 'ip', 'pc', 'cm', 'id', 'hd', 'kb', 'mb', 'gb', 'hz', 'ms', 'no', 'ok'])

// 조사·접속사·서술어·화면 설명용으로 반복되는 말 — 검색 키워드로 가치가 낮아 뺍니다.
const STOPWORDS = new Set([
  '및', '또는', '그리고', '하지만', '그러나', '경우', '대한', '통해', '따라', '위해',
  '때문', '각각', '모든', '다른', '같은', '같이', '함께', '에서', '에게', '으로', '까지',
  '부터', '보다', '처럼', '하며', '하면', '하고', '한다', '된다', '있는', '없는', '하는',
  '되는', '위한', '관한', '관련', '이러한', '그러한', '어떤', '여기', '이것', '그것', '저것',
  '이때', '그때', '다시', '먼저', '다음', '이전', '아래', '상단', '하단', '좌측', '우측',
  '가운데', '중앙', '합니다', '있습니다', '입니다', '됩니다', '없습니다', '하세요', '주세요',
  '바랍니다', '하시기', '있으며', '하며', '되며', '이며', '에는', '에도', '에서도', '으로는',
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'are', 'was', 'were', 'you', 'your',
  'not', 'but', 'all', 'can', 'will', 'has', 'have', 'been', 'into', 'than', 'then', 'when',
  'where', 'which', 'who', 'how', 'its', 'our', 'out', 'use', 'using', 'http', 'https', 'www'
])

/** 토큰 종류별 가중치 — IP·전화·모델명처럼 검색에 확실한 토큰을 앞에 둡니다. */
function typeBonus(token) {
  if (IPV4_RE.test(token)) return token.split('.').every((part) => Number(part) <= 255) ? 6 : -1
  if (PHONE_RE.test(token)) return 6
  if (HANGUL_RE.test(token)) return 2.4
  const hasLetter = /[A-Za-z]/.test(token)
  const hasDigit = /\d/.test(token)
  if (hasLetter && hasDigit) return 3.2 // WiFi7, 2Pair500M, STB2 …
  if (hasLetter) return 1.6 // STB, CPE, HGW, admin, HDCP …
  return 0.6 // 숫자만 (3~6자리)
}

/** 검색 키워드로 쓸 만한 토큰인지 판단합니다. */
export function isValidOcrKeyword(token) {
  if (!token) return false
  const length = Array.from(token).length
  if (length < 2 || length > 32) return false
  if (!ALLOWED_TOKEN_RE.test(token)) return false
  const lower = token.toLowerCase()
  if (STOPWORDS.has(lower)) return false
  if (typeBonus(token) < 0) return false

  if (HANGUL_RE.test(token)) {
    const hangulCount = (token.match(/[\uAC00-\uD7A3]/g) || []).length
    // 한 글자 한글은 잡음(조사 조각 등)으로 봅니다.
    if (hangulCount < 2) return length > 2 && /[A-Za-z0-9]/.test(token) && hangulCount >= 1
    return true
  }

  if (IPV4_RE.test(token) || PHONE_RE.test(token)) return true

  const core = lower.replace(/[^a-z0-9]/g, '')
  if (!core) return false

  if (!/[a-z]/.test(core)) {
    // 숫자만 있는 토큰은 3~6자리 코드·수치만 남깁니다 (예: 106, 1600)
    return /^\d{3,6}$/.test(core)
  }

  // 영문 포함 토큰이 두 글자뿐이면 흔히 쓰는 약어만 남깁니다 (tv, ip, pc…).
  if (length === 2 && !SHORT_ALPHA_ALLOW.has(lower)) return false

  // 같은 글자만 반복되는 깨진 조각(xxxx, aaa 등)은 제외합니다.
  if (new Set(core).size < 2) return false
  return true
}

/** 같은 키를 가진 표기 중 화면에 보여 주기 좋은 형태를 고릅니다. (WiFi7 > wifi7 > WIFI7) */
function displayScore(token) {
  let score = 0
  if (/[a-z]/.test(token)) score += 1
  if (/[A-Z]/.test(token)) score += 0.5
  return score
}

/**
 * OCR 원문에서 검색용 키워드를 뽑아 냅니다.
 * - 중복 제거(대소문자 무시), 잡음 토큰 제거
 * - 개수(OCR_MAX_KEYWORDS)와 총 길이(OCR_MAX_TOTAL_CHARS) 상한
 * - 반환 순서는 원문에 처음 나온 순서
 */
export function extractOcrKeywords(rawText, { max = OCR_MAX_KEYWORDS, maxChars = OCR_MAX_TOTAL_CHARS } = {}) {
  const text = String(rawText || '').normalize('NFKC')
  if (!text.trim()) return []

  // 공백·문장부호·도형 기호 기준으로 잘라 냅니다. (하이픈·점·+·# 은 코드 안에서 유지)
  const chunks = text.split(/[\s,;:|/()[\]{}<>"'`~!?·•…※→←↑↓▶◀■□●○◎★☆✓✔©®™=*^\\]+/)

  const found = new Map()
  let order = 0
  for (const chunk of chunks) {
    const token = chunk.replace(EDGE_TRIM_RE, '')
    if (!isValidOcrKeyword(token)) continue
    const key = token.toLowerCase()
    const existing = found.get(key)
    if (existing) {
      existing.count += 1
      if (displayScore(token) > displayScore(existing.token)) existing.token = token
    } else {
      found.set(key, { token, count: 1, index: order++ })
    }
  }

  if (!found.size) return []

  const ranked = Array.from(found.values()).map((entry) => ({
    ...entry,
    score: typeBonus(entry.token) + Math.min(entry.count, 5) * 1.2 + Math.min(Array.from(entry.token).length, 14) * 0.15
  }))
  ranked.sort((a, b) => b.score - a.score || a.index - b.index)

  const chosen = []
  let totalChars = 0
  for (const entry of ranked) {
    if (chosen.length >= max) break
    const nextTotal = totalChars + entry.token.length
    if (nextTotal > maxChars) continue
    chosen.push(entry)
    totalChars = nextTotal
  }
  chosen.sort((a, b) => a.index - b.index)
  return chosen.map((entry) => entry.token)
}

/** 직접 입력한 태그 + 자동 추출 키워드 → 중복 제거해 합칩니다. 직접 입력이 항상 앞에 옵니다. */
export function mergeTags(manualTags, autoKeywords, { max = OCR_MAX_KEYWORDS } = {}) {
  const out = []
  const seen = new Set()
  const push = (value) => {
    const clean = String(value || '')
      .replace(/[\u0000-\u001f]/g, ' ')
      .replace(/^#+/, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!clean) return
    const key = clean.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    out.push(clean)
  }
  for (const tag of manualTags || []) push(tag)
  for (const tag of autoKeywords || []) push(tag)
  return out.slice(0, max)
}

/* ------------------------------------------------------- tesseract.js 지연 로딩 */

let activeRunId = 0
let activeWorker = null

/** 진행 중인 OCR을 중단합니다. (사진을 바꾸거나 잠금 비밀번호를 입력했을 때) */
export function cancelOcr() {
  activeRunId += 1
  const worker = activeWorker
  activeWorker = null
  if (worker) {
    try {
      worker.terminate()
    } catch (error) {
      /* 이미 끝난 작업이면 무시합니다 */
    }
  }
}

/**
 * 사진(File·Blob·URL·data URL)에서 글자를 읽어 키워드를 돌려줍니다.
 * 실패하면 예외를 던지고, 취소되면 null을 돌려줍니다.
 * tesseract.js 와 학습 데이터(wasm·traineddata)는 이 함수가 처음 불릴 때만 내려받습니다.
 */
export async function recognizeImageKeywords(source, { onProgress } = {}) {
  const runId = ++activeRunId
  let worker = null
  try {
    const module = await import('tesseract.js')
    const createWorker = module?.createWorker || module?.default?.createWorker
    if (typeof createWorker !== 'function') throw new Error('OCR 모듈을 불러오지 못했어요.')
    if (runId !== activeRunId) return null

    worker = await createWorker('kor+eng', 1, {
      logger: (message) => {
        if (runId !== activeRunId || typeof onProgress !== 'function') return
        const status = String(message?.status || '')
        const raw = typeof message?.progress === 'number' ? message.progress : null
        const progress = raw === null ? null : Math.max(0, Math.min(100, Math.round(raw * 100)))
        onProgress({ status, progress })
      },
      errorHandler: (error) => {
        console.warn('[OCR]', error)
      }
    })
    if (runId !== activeRunId) {
      try {
        await worker.terminate()
      } catch (error) {
        /* 무시 */
      }
      return null
    }
    activeWorker = worker

    const { data } = await worker.recognize(source)
    if (runId !== activeRunId) return null
    const text = String(data?.text || '')
    return {
      text,
      keywords: extractOcrKeywords(text),
      confidence: typeof data?.confidence === 'number' ? data.confidence : null
    }
  } catch (error) {
    if (runId !== activeRunId) return null // 취소로 인한 실패는 조용히 넘어갑니다
    throw error
  } finally {
    if (worker) {
      if (activeWorker === worker) activeWorker = null
      try {
        await worker.terminate()
      } catch (error) {
        /* 무시 */
      }
    }
  }
}
