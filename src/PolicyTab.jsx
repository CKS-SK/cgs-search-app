import { useEffect, useMemo, useRef, useState } from 'react'
import policiesData from './data/policies.json'
import { PolicyIcon, CloseIcon } from './icons'
import { useBackLayer } from './backNav'
import { matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'
import { logSearchEvent } from './searchLog'
import { collectPolicyMonths, policyMonthKeysWithFallback } from './policyMonths'
import ZoomableImageViewer from './ZoomableImageViewer'

/**
 * 정책 탭 — 월별 업무 정책 자료를 키워드로 찾아보는 화면.
 *
 * 자료는 `src/data/policies.json` 에 월별 항목(id, title, subtitle, date, image,
 * tags, keywords, summary)으로 계속 추가합니다. 이미지는 `public/policies/` 에 두고
 * `image` 에 `policies/파일명` 처럼 적으면 Vite 의 BASE_URL 기준으로 불러옵니다.
 *
 * 카드나 이미지를 누르면 전체 화면으로 이미지를 크게 봅니다.
 * 뒤로가기: 크게 보기 → 정책 탭 → 검색 탭 순서로 한 단계씩 닫힙니다.
 * (정책 탭 → 검색 탭 전환은 App 의 useBackLayer(tab !== 'search') 가 맡습니다.)
 */

const POLICIES = Array.isArray(policiesData?.policies) ? policiesData.policies : []
/** 월 표기가 없는 항목을 보정할 기준 달 (policies.json 의 updatedAt) */
const POLICIES_UPDATED_AT = policiesData?.updatedAt || ''
/** 월별 필터 칩 목록 — 자료에 있는 월이 자동으로 생기고 최신 월이 앞에 옵니다. */
const POLICY_MONTHS = collectPolicyMonths(POLICIES, POLICIES_UPDATED_AT)

/** public 폴더 기준 이미지 경로를 배포 경로(BASE_URL)에 맞춰 돌려줍니다. */
function assetUrl(path) {
  return `${import.meta.env.BASE_URL}${String(path || '').replace(/^\/+/, '')}`
}

/** 검색 비교용 정규화: 소문자 + 공백/문장부호 제거 ("Cable 60" = "cable60") */
function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

/** 제목·부제·태그·요약·키워드를 한 문자열로 합쳐 검색합니다. */
function policyHaystack(policy) {
  return normalize(
    [
      policy.title,
      policy.subtitle,
      (policy.tags || []).join(' '),
      policy.summary,
      policy.keywords,
    ].join(' ')
  )
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 검색어를 <mark> 로 감싸 돌려줍니다. (공백은 무시하고 찾습니다) */
function highlight(text, tokens) {
  const source = String(text || '')
  const list = (tokens || []).filter(Boolean)
  if (!list.length) return source
  const pattern = [...list]
    .sort((a, b) => b.length - a.length)
    .map((token) => Array.from(token).map(escapeRegExp).join('\\s*'))
    .join('|')
  if (!pattern) return source
  const splitter = new RegExp(`(${pattern})`, 'gi')
  const tester = new RegExp(`^(?:${pattern})$`, 'i')
  return source
    .split(splitter)
    .map((part, index) => (part && tester.test(part) ? <mark key={index}>{part}</mark> : part))
}

/** "2026-12-23" → "2026.12.23" */
function formatPolicyDate(value) {
  const text = String(value || '').trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  return match ? `${match[1]}.${match[2]}.${match[3]}` : text
}

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
)

export default function PolicyTab() {
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState('all')
  const [viewer, setViewer] = useState(null)
  const inputRef = useRef(null)
  const suppressSubmitRef = useRef(false)
  const keyword = query.trim()
  const activeMonth = month === 'all' ? null : POLICY_MONTHS.find((item) => item.key === month) || null

  // 뒤로가기: 크게 보기가 열려 있으면 먼저 닫습니다. (탭을 떠나면 App 이 숨겨 둔 탭의 레이어를 정리합니다)
  useBackLayer(Boolean(viewer), () => setViewer(null))

  useEffect(() => {
    if (!viewer) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setViewer(null)
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [viewer])

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const result = useMemo(() => {
    const normalized = tokens.map(normalizeKoreanSearch).filter(Boolean)
    const byMonth =
      month === 'all'
        ? POLICIES
        : POLICIES.filter((policy) =>
            policyMonthKeysWithFallback(policy, POLICIES_UPDATED_AT).includes(month)
          )
    if (!normalized.length) return byMonth
    return byMonth.filter((policy) => {
      const haystack = policyHaystack(policy)
      return normalized.every((token) => matchesKoreanToken(haystack, token))
    })
  }, [tokens, month])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수를 익명으로 조용히 기록합니다.
  useEffect(() => {
    logSearchEvent({ tab: 'policy', query, resultCount: result.length })
  }, [query, result.length])

  return (
    <section className="pane">
      <div className="policy-guide">
        <div className="policy-guide-head">
          <span className="policy-guide-tag">정책</span>
          <strong>정책 안내</strong>
        </div>
        <p className="policy-guide-foot">월별 정책 자료를 한곳에서 바로 확인하는 메뉴예요.</p>
      </div>

      <form
        className="search-box"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          inputRef.current?.blur()
          // 한글 IME 조합을 끝내는 Enter 라면 열지 않습니다.
          if (suppressSubmitRef.current) return
          // v57 — 검색어가 있을 때 Enter 를 누르면 첫 번째 정책 결과의 이미지 뷰어를 엽니다.
          if (!keyword) return
          const first = result[0]
          if (first?.image) setViewer(first)
        }}
      >
        <span className="search-icon">
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            const native = event.nativeEvent || {}
            // 한글 IME 조합 중(조합 확정용 Enter)에는 첫 결과를 열지 않습니다.
            if (native.isComposing || native.keyCode === 229 || event.keyCode === 229) {
              suppressSubmitRef.current = true
              window.setTimeout(() => {
                suppressSubmitRef.current = false
              }, 350)
            }
          }}
          placeholder="키워드로 정책 자료 검색 (예: 12월, 스텐다드)"
          aria-label="정책 검색"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck="false"
        />
        {query ? (
          <button type="button" className="clear-btn" onClick={() => setQuery('')} aria-label="검색어 지우기">
            <CloseIcon />
          </button>
        ) : null}
      </form>

      {POLICY_MONTHS.length ? (
        <div className="policy-month-row" role="group" aria-label="월별 정책 필터">
          <button
            type="button"
            className={month === 'all' ? 'chip policy-month-chip chip-active' : 'chip policy-month-chip'}
            aria-pressed={month === 'all'}
            onClick={() => setMonth('all')}
          >
            전체
          </button>
          {POLICY_MONTHS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={month === item.key ? 'chip policy-month-chip chip-active' : 'chip policy-month-chip'}
              aria-pressed={month === item.key}
              onClick={() => setMonth((prev) => (prev === item.key ? 'all' : item.key))}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="result-head">
        <span>
          정책 자료 {result.length}건
          {activeMonth ? <em> · {activeMonth.label}</em> : null}
          {keyword ? <em> · “{keyword}”</em> : null}
        </span>
      </div>

      {result.length ? (
        <div className="policy-list">
          {result.map((policy) => (
            <article
              key={policy.id}
              className="policy-card"
              onClick={() => policy.image && setViewer(policy)}
            >
              <div className="policy-card-head">
                <div className="policy-card-titles">
                  <h3 className="policy-card-title">{highlight(policy.title, tokens)}</h3>
                  {policy.subtitle ? (
                    <p className="policy-card-subtitle">{highlight(policy.subtitle, tokens)}</p>
                  ) : null}
                </div>
                {policy.date ? (
                  <span className="policy-card-date">{formatPolicyDate(policy.date)}</span>
                ) : null}
              </div>

              {policy.image ? (
                <button
                  type="button"
                  className="policy-thumb"
                  onClick={(event) => {
                    event.stopPropagation()
                    setViewer(policy)
                  }}
                  aria-label={`${policy.title} 정책 이미지 크게 보기`}
                >
                  <img src={assetUrl(policy.image)} alt={`${policy.title} 정책 이미지`} loading="lazy" decoding="async" />
                  <span className="policy-thumb-hint">눌러서 크게 보기</span>
                </button>
              ) : null}

              {policy.summary ? (
                <p className="policy-summary">{highlight(policy.summary, tokens)}</p>
              ) : null}
              {/* 카드의 #해시태그 줄은 숨깁니다. 태그는 policyHaystack 검색에 계속 쓰입니다. */}
            </article>
          ))}
        </div>
      ) : (
        <div className="policy-empty">
          <div className="policy-empty-icon">
            <PolicyIcon />
          </div>
          <p className="policy-empty-title">
            {keyword && activeMonth
              ? `“${keyword}” · ${activeMonth.label}에 맞는 정책 자료가 없어요.`
              : keyword
                ? `“${keyword}”에 맞는 정책 자료가 없어요.`
                : activeMonth
                  ? `${activeMonth.label} 정책 자료가 아직 없어요.`
                  : '등록된 정책 자료가 아직 없어요.'}
          </p>
          <p className="small">
            {keyword || activeMonth
              ? '다른 키워드나 다른 달을 선택해 보세요.'
              : '정책 자료가 등록되면 이곳에서 바로 확인할 수 있습니다.'}
          </p>
          {keyword ? (
            <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
              검색어 지우기
            </button>
          ) : null}
          {activeMonth ? (
            <button type="button" className="btn btn-ghost" onClick={() => setMonth('all')}>
              전체 보기
            </button>
          ) : null}
        </div>
      )}

      {viewer ? (
        <ZoomableImageViewer
          className="policy-viewer"
          src={assetUrl(viewer.image)}
          alt={`${viewer.title} 정책 이미지 크게 보기`}
          dialogLabel={`${viewer.title} 정책 이미지 크게 보기`}
          onClose={() => setViewer(null)}
          hint="화면을 누르면 닫혀요"
        />
      ) : null}
    </section>
  )
}
