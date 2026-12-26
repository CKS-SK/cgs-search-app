import { useEffect, useMemo, useRef, useState } from 'react'
import rnidData from './data/rnid.json'
import { RnidIcon, CloseIcon } from './icons'
import { useBackLayer } from './backNav'
import { matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'

/**
 * RNID 탭 — 아파트 이름(또는 초성)으로 아파트별 RNID 표를 찾아보는 화면.
 *
 * 자료는 `src/data/rnid.json` 의 항목(id, name, group, aliases, images)으로 관리하고,
 * 이미지는 `public/rnid/` 에 둡니다. (이미지 경로는 BASE_URL 기준)
 *
 * - 검색은 koreanSearch.js 의 matchesKoreanToken 으로 일반·부분·초성·혼합 검색을 지원합니다.
 *   (예: "휴먼시아", "호매실 7", "ㅎㅁㅅ", "ㅇㅇㅍㅋ", "ㅎㅁㅅ22")
 * - 카드를 누르면 전체 화면 보기(크게 보기)로 RNID 표를 원본 크기로 띄웁니다.
 *   여러 장인 아파트는 이전/다음 버튼으로 넘겨 봅니다.
 * - 뒤로가기: 크게 보기 → RNID 탭 → 검색 탭 순서로 한 단계씩 닫힙니다.
 *   (RNID 탭 → 검색 탭 전환은 App 의 useBackLayer(tab !== 'search') 가 맡습니다.)
 */

const RNID_ITEMS = Array.isArray(rnidData?.items) ? rnidData.items : []
const TOTAL_IMAGES = RNID_ITEMS.reduce((sum, item) => sum + (item.images?.length || 0), 0)
const UPDATED_AT = String(rnidData?.updatedAt || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1.$2.$3')

/** 자주 찾는 키워드 칩 (실제 자료 분포 + 초성 예시) */
const KEYWORD_CHIPS = ['휴먼시아', '아이파크', '푸르지오', '호매실', '정자', '세류', 'ㅎㅁㅅ', 'ㅇㅇㅍㅋ']

/** public 폴더 기준 이미지 경로를 배포 경로(BASE_URL)에 맞춰 돌려줍니다. */
function assetUrl(path) {
  return `${import.meta.env.BASE_URL}${String(path || '').replace(/^\/+/, '')}`
}

/** 검색 비교용 대상 문자열: 이름 + 지역 + 다른 이름(별칭) */
function itemHaystack(item) {
  return normalizeKoreanSearch([item.name, item.group, (item.aliases || []).join(' ')].join(' '))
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

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
)

export default function RnidTab() {
  const [query, setQuery] = useState('')
  // viewer = { itemId, index } | null
  const [viewer, setViewer] = useState(null)
  const inputRef = useRef(null)
  const stageRef = useRef(null)
  const keyword = query.trim()

  // 뒤로가기: 크게 보기가 열려 있으면 먼저 닫습니다.
  useBackLayer(Boolean(viewer), () => setViewer(null))

  const viewerItem = useMemo(
    () => (viewer ? RNID_ITEMS.find((item) => item.id === viewer.itemId) || null : null),
    [viewer]
  )
  const viewerImages = viewerItem?.images || []
  const viewerIndex = viewer ? Math.min(Math.max(viewer.index, 0), Math.max(viewerImages.length - 1, 0)) : 0

  const goViewer = (nextIndex) => {
    setViewer((prev) => {
      if (!prev) return prev
      const item = RNID_ITEMS.find((entry) => entry.id === prev.itemId)
      const total = item?.images?.length || 0
      if (nextIndex < 0 || nextIndex >= total) return prev
      return { ...prev, index: nextIndex }
    })
  }

  // 크게 보기: Esc 닫기, ←/→ 로 이전·다음, 배경 스크롤 잠금
  useEffect(() => {
    if (!viewer) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setViewer(null)
      if (event.key === 'ArrowLeft') goViewer(viewer.index - 1)
      if (event.key === 'ArrowRight') goViewer(viewer.index + 1)
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [viewer])

  // 다른 장으로 넘기면 표의 맨 위·왼쪽부터 보이게 되돌립니다.
  useEffect(() => {
    if (viewer && stageRef.current) {
      stageRef.current.scrollTop = 0
      stageRef.current.scrollLeft = 0
    }
  }, [viewer?.itemId, viewer?.index])

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const result = useMemo(() => {
    const normalized = tokens.map(normalizeKoreanSearch).filter(Boolean)
    if (!normalized.length) return { list: RNID_ITEMS, loose: false }
    const strict = RNID_ITEMS.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.every((token) => matchesKoreanToken(haystack, token))
    })
    if (strict.length || normalized.length < 2) return { list: strict, loose: false }
    const relaxed = RNID_ITEMS.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.some((token) => matchesKoreanToken(haystack, token))
    })
    return { list: relaxed, loose: true }
  }, [tokens])

  const resultImageCount = result.list.reduce((sum, item) => sum + (item.images?.length || 0), 0)

  return (
    <section className="pane">
      <div className="rnid-guide">
        <div className="rnid-guide-head">
          <span className="rnid-guide-tag">RNID</span>
          <strong>아파트별 RNID 조회</strong>
        </div>
        <p className="rnid-guide-foot">
          아파트 이름이나 초성(ㅎㅁㅅ)으로 검색해 RNID·설치위치 표를 바로 확인하세요.
          {UPDATED_AT ? ` · ${UPDATED_AT} 기준 ${RNID_ITEMS.length}곳` : ''}
        </p>
      </div>

      <form
        className="search-box"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          inputRef.current?.blur()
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
          placeholder="아파트 이름·초성 검색 (예: 휴먼시아, ㅎㅁㅅ)"
          aria-label="아파트 이름 검색"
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

      <div className="chip-block">
        <span className="chip-label">자주 찾는 키워드</span>
        <div className="chip-row">
          {KEYWORD_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={keyword === chip ? 'chip chip-active' : 'chip'}
              onClick={() => setQuery((prev) => (prev.trim() === chip ? '' : chip))}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="result-head">
        <span>
          {keyword
            ? `RNID 아파트 ${result.list.length}곳 · ${resultImageCount}장`
            : `RNID 아파트 ${RNID_ITEMS.length}곳 · ${TOTAL_IMAGES}장`}
          {keyword ? <em> · “{keyword}”</em> : null}
        </span>
        {result.loose ? <span className="loose">일부 단어만 맞는 결과예요</span> : null}
      </div>

      {result.list.length ? (
        <div className="rnid-list">
          {result.list.map((item) => {
            const count = item.images?.length || 0
            return (
              <article
                key={item.id}
                className="rnid-card"
                onClick={() => count && setViewer({ itemId: item.id, index: 0 })}
              >
                <button
                  type="button"
                  className="rnid-thumb"
                  onClick={(event) => {
                    event.stopPropagation()
                    if (count) setViewer({ itemId: item.id, index: 0 })
                  }}
                  aria-label={`${item.name} RNID 표 크게 보기`}
                >
                  <img src={assetUrl(item.images[0])} alt={`${item.name} RNID 표`} loading="lazy" />
                  {count > 1 ? <span className="rnid-count-badge">{count}장</span> : null}
                </button>

                <div className="rnid-card-main">
                  <h3 className="rnid-card-name">{highlight(item.name, tokens)}</h3>
                  <div className="rnid-card-meta">
                    <span className="rnid-group-pill">{highlight(item.group, tokens)}</span>
                    {count > 1 ? <span className="rnid-count-pill">{count}장</span> : null}
                  </div>
                  <span className="rnid-open-hint">눌러서 RNID 표 크게 보기</span>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="rnid-empty">
          <div className="rnid-empty-icon">
            <RnidIcon />
          </div>
          <p className="rnid-empty-title">“{keyword}”에 맞는 RNID 자료가 없어요.</p>
          <p className="small">
            아파트 이름 일부나 초성으로 다시 검색해 보세요. (예: 휴먼시아, ㅎㅁㅅ, 아이파크, ㅇㅇㅍㅋ)
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            검색어 지우기
          </button>
        </div>
      )}

      {viewer && viewerItem && viewerImages.length ? (
        <div
          className="viewer rnid-viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`${viewerItem.name} RNID 표 크게 보기`}
          onClick={() => setViewer(null)}
        >
          <div className="rnid-viewer-bar" onClick={(event) => event.stopPropagation()}>
            <div className="rnid-viewer-title">
              <strong>{viewerItem.name}</strong>
              <span>
                {viewerItem.group}
                {viewerImages.length > 1 ? ` · ${viewerIndex + 1} / ${viewerImages.length}` : ''}
              </span>
            </div>
            <button
              type="button"
              className="rnid-viewer-close"
              onClick={() => setViewer(null)}
              aria-label="닫기"
            >
              <CloseIcon />
            </button>
          </div>

          <div
            className="rnid-viewer-stage"
            ref={stageRef}
            onClick={(event) => {
              if (event.target === event.currentTarget) setViewer(null)
            }}
          >
            <img
              key={viewerImages[viewerIndex]}
              src={assetUrl(viewerImages[viewerIndex])}
              alt={`${viewerItem.name} RNID 표 ${viewerIndex + 1}${viewerImages.length > 1 ? ` (${viewerIndex + 1}/${viewerImages.length})` : ''}`}
            />
          </div>

          {viewerImages.length > 1 ? (
            <div className="rnid-viewer-nav" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                className="rnid-nav-btn"
                disabled={viewerIndex === 0}
                onClick={() => goViewer(viewerIndex - 1)}
                aria-label="이전 장"
              >
                ‹ 이전
              </button>
              <span className="rnid-nav-dots" aria-hidden="true">
                {viewerImages.map((path, index) => (
                  <i key={path} className={index === viewerIndex ? 'on' : ''} />
                ))}
              </span>
              <button
                type="button"
                className="rnid-nav-btn"
                disabled={viewerIndex === viewerImages.length - 1}
                onClick={() => goViewer(viewerIndex + 1)}
                aria-label="다음 장"
              >
                다음 ›
              </button>
            </div>
          ) : null}

          <span className="viewer-hint rnid-viewer-hint">표를 밀어서 볼 수 있어요 · 바깥을 누르면 닫혀요</span>
        </div>
      ) : null}
    </section>
  )
}
