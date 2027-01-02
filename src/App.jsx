import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured, ITEMS_TABLE, MEMBER_PROFILES_TABLE, setRememberLogin, isMissingTableError } from './supabaseClient'
import {
  isAdminEmail,
  loginIdentifierToEmail,
  normalizeEmpId,
  isValidEmpId,
  isValidPassword,
  isAutoApproveEmpId,
  empIdToEmail,
  translateAuthError,
  statusLabel
} from './authUtils'
import { isLockedItem, decryptLockedBody, LOCK_ERROR_MESSAGE, formatDate, readDemoItems } from './itemUtils'
import {
  SearchIcon,
  RemoteIcon,
  BranchIcon,
  ContactIcon,
  RnidIcon,
  PolicyIcon,
  CloseIcon,
  GearIcon,
  UserIcon,
  TabSearchIcon,
  TabRemoteIcon,
  TabRnidIcon,
  TabPolicyIcon,
  TabBranchIcon,
  TabContactIcon,
} from './icons'
import InstallBanner from './InstallBanner'
import AuthGate from './AuthGate'
import PasswordChangeForm from './PasswordChangeForm'
import SplashScreen, { shouldShowSplash } from './SplashScreen'
import { useBackLayer, closeLayersOutsideScope, TabScopeContext } from './backNav'
import { matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'
import { findFuzzySuggestions, fuzzyQueryLength } from './fuzzyMatch'
import { logSearchEvent } from './searchLog'
import { HOLIDAYS, getActiveHolidayId } from './holidays'
import { getHolidayBackdropSvg, getHolidayIconSvg, SANTA_HAT } from './holidayArtSvg'
import { hapticTap } from './haptic'
import ZoomableImageViewer from './ZoomableImageViewer'
import {
  loadTab,
  getLoadedTab,
  preloadTab,
  scheduleIdlePreload,
  isLowDataNetwork,
} from './tabPreload'

/**
 * 탭별로 나눈 청크(RemoteTab·RnidTab 등)를 그려 주는 자리 (v58)
 * - 유휴 프리페치나 탭 버튼 터치로 이미 받아 둔 모듈이면 대기 없이 곧바로 그립니다. ("불러오는 중…" 0회)
 * - 아직 받지 않았을 때만 "불러오는 중…"을 보여 주고 청크를 받는 대로 그립니다.
 */
const TabModule = memo(function TabModule({ id, ...props }) {
  const [mod, setMod] = useState(() => {
    try {
      return getLoadedTab(id)
    } catch {
      return null
    }
  })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (mod || failed) return undefined
    let alive = true
    loadTab(id).then(
      (loadedModule) => {
        if (alive) setMod(loadedModule)
      },
      () => {
        if (alive) setFailed(true)
      }
    )
    return () => {
      alive = false
    }
  }, [id, mod, failed])

  if (failed) {
    return (
      <div className="empty">
        <p className="empty-title">화면을 불러오지 못했어요</p>
        <p className="small">잠시 후 다시 시도해 주세요.</p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setFailed(false)
            preloadTab(id)
          }}
        >
          다시 시도
        </button>
      </div>
    )
  }

  const Component = mod?.default
  if (!Component) return <div className="empty">불러오는 중…</div>
  return <Component {...props} />
})

const LOGO_SRC = `${import.meta.env.BASE_URL}icon.png`
const ITEMS_CACHE_KEY = 'cgs-items-cache-v1'

/** 좌우 스와이프로 오가는 하단 탭 순서 (탭바와 같은 순서) */
const TAB_ORDER = ['search', 'remote', 'rnid', 'policy', 'branch', 'contact']

/** 탭 버튼을 누르기 시작하는 순간 그 탭의 청크를 즉시 받기 시작합니다. (v58) */
const preloadProps = (id) => ({
  onPointerDown: () => preloadTab(id),
  onTouchStart: () => preloadTab(id),
  onFocus: () => preloadTab(id)
})

/** 새로고침 뒤에도 보던 탭으로 돌아오기 위해 기억해 두는 값 (탭을 닫으면 사라지는 sessionStorage) */
const TAB_STORAGE_KEY = 'cgs_last_tab_v1'
const VALID_TABS = ['search', 'remote', 'rnid', 'policy', 'branch', 'contact', 'admin']

/**
 * 첫 화면에 보여 줄 탭을 정합니다.
 * 1) 주소 해시(#rnid 등)가 있으면 그 탭, 2) 없으면 이 탭 세션에서 마지막에 보던 탭,
 * 3) 둘 다 없으면 검색(첫 화면). 목록에 없는 값은 무시합니다.
 */
function readInitialTab() {
  try {
    const fromHash = window.location.hash.replace(/^#/, '').trim()
    if (VALID_TABS.includes(fromHash)) return fromHash
  } catch {
    /* 해시를 읽지 못하면 저장된 탭으로 판단합니다 */
  }
  try {
    const saved = window.sessionStorage.getItem(TAB_STORAGE_KEY)
    if (saved && VALID_TABS.includes(saved)) return saved
  } catch {
    /* 저장소를 쓸 수 없으면 첫 화면으로 시작합니다 */
  }
  return 'search'
}

/** 지금 탭에 맞게 주소 해시를 고칩니다. (history.replaceState 라서 뒤로가기 기록은 그대로 유지됩니다) */
function syncTabHash(tab) {
  try {
    const { pathname, search, hash } = window.location
    const nextHash = tab === 'search' ? '' : `#${tab}`
    if (hash === nextHash) return
    const current = window.history.state
    const state = current && typeof current === 'object' ? current : null
    window.history.replaceState(state, '', `${pathname}${search}${nextHash}`)
  } catch {
    /* 주소를 바꾸지 못해도 탭은 그대로 동작합니다 */
  }
}

/* ---------------------------------------------------- 좌우 스와이프 감지 */

// 입력칸·지도·뷰어·탭바 안에서 시작한 터치는 스와이프로 보지 않습니다.
const SWIPE_BLOCK_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '.map',
  '[id*="map"]',
  'iframe',
  'canvas',
  '.viewer',
  '[role="dialog"]',
  '.tabbar',
].join(', ')

/** 터치 시작 지점이 입력칸·지도·가로 스크롤 영역이면 스와이프를 쓰지 않습니다. */
function isSwipeBlockedTarget(target) {
  if (!(target instanceof Element)) return false
  if (target.closest(SWIPE_BLOCK_SELECTOR)) return true
  let el = target.parentElement
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflowX = window.getComputedStyle(el).overflowX
      if (overflowX === 'auto' || overflowX === 'scroll') return true
    }
    el = el.parentElement
  }
  return false
}

/** 전체 화면 이미지 뷰어·모달·다이얼로그가 열려 있으면 스와이프를 무시합니다. */
function isSwipeSuppressed() {
  if (document.body.classList.contains('no-scroll')) return true
  if (document.querySelector('[role="dialog"], .viewer')) return true
  return false
}

/* ---------------------------------------------------- 검색 자료 로컬 캐시 */

/** 앱을 열자마자 지난번 자료를 바로 보여 주기 위한 localStorage 캐시 */
function readItemsCache() {
  try {
    const raw = localStorage.getItem(ITEMS_CACHE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((item) => item && typeof item === 'object' && item.id != null)
    ) {
      return parsed
    }
  } catch {
    /* 캐시가 깨졌거나 localStorage를 쓸 수 없으면 빈 목록으로 시작합니다 */
  }
  return []
}

function writeItemsCache(list) {
  try {
    localStorage.setItem(ITEMS_CACHE_KEY, JSON.stringify(list))
  } catch {
    /* 저장 공간이 부족하면 캐시 없이 화면에만 보여 줍니다 */
  }
}

/* ---------------------------------------------------------------- 유틸 */

/** 검색 비교용 정규화: 소문자 + 공백/문장부호 제거 ("WiFi 7" = "wifi7") */
function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

/** 잠긴 자료는 암호문을 빼고 제목·키워드로만 검색되게 합니다. */
function itemHaystack(item) {
  const body = isLockedItem(item) ? '' : item.body
  return normalize([item.title, (item.tags || []).join(' '), body].join(' '))
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * 검색어를 <mark> 로 감싸 돌려줍니다.
 * 검색과 같은 기준으로 보이도록 글자 사이 공백은 무시합니다.
 * (예: "wifi7" 로 찾아도 본문의 "WiFi 7" 이 강조됨)
 */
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

/**
 * 주소 끝에 붙은 마침표·쉼표·짝이 맞지 않는 괄호 같은 문장부호를 링크에서 떼어 냅니다.
 * (예: "...install.do." → 주소 + ".")
 */
function splitUrlPunctuation(url) {
  let core = url
  let tail = ''
  const pairs = { ')': '(', ']': '[', '}': '{' }
  for (;;) {
    const last = core.slice(-1)
    if (!last) break
    if ('.,;:!?…\'"”’'.includes(last)) {
      core = core.slice(0, -1)
      tail = last + tail
      continue
    }
    if (pairs[last]) {
      const opened = core.split(pairs[last]).length - 1
      const closed = core.split(last).length - 1
      if (closed > opened) {
        core = core.slice(0, -1)
        tail = last + tail
        continue
      }
    }
    break
  }
  return [core, tail]
}

// 본문에서 http:// 또는 https:// 로 시작하는 주소만 골라냅니다.
const URL_PATTERN = /https?:\/\/[^\s<>"'`]+/gi

/**
 * 본문을 그리면서 http(s) 주소는 새 창으로 열리는 링크로, 나머지 글은 평소처럼
 * 검색어 강조를 적용해 돌려줍니다.
 * 카드에 클릭 이벤트가 생겨도 링크를 누를 때 카드가 접히지 않도록 전파를 막습니다.
 */
function renderRich(text, tokens) {
  const source = String(text || '')
  if (!source) return null

  const nodes = []
  const pattern = new RegExp(URL_PATTERN.source, 'gi')
  let cursor = 0
  let match

  while ((match = pattern.exec(source)) !== null) {
    const before = source.slice(cursor, match.index)
    if (before) nodes.push(<span key={`t${nodes.length}`}>{highlight(before, tokens)}</span>)

    const [href, tail] = splitUrlPunctuation(match[0])
    if (href) {
      nodes.push(
        <a
          key={`a${nodes.length}`}
          className="body-link"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
        >
          {href}
        </a>
      )
    }
    if (tail) nodes.push(<span key={`t${nodes.length}`}>{tail}</span>)

    cursor = match.index + match[0].length
  }

  const remaining = source.slice(cursor)
  if (remaining) nodes.push(<span key={`t${nodes.length}`}>{highlight(remaining, tokens)}</span>)

  return nodes
}

/* ---------------------------------------------------------------- 카드 */

function ItemCard({ item, tokens, onOpenImage, unlocked, onUnlocked, openRequest = 0 }) {
  const locked = isLockedItem(item)
  const revealed = locked ? unlocked : null
  const [expanded, setExpanded] = useState(false)
  const [unlockOpen, setUnlockOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState('')
  const cardRef = useRef(null)
  const handledOpenRef = useRef(openRequest)
  // 뒤로가기: 비밀번호 입력칸 → 접기 → 원래 카드 순서로 되돌아가게 합니다.
  useBackLayer(unlockOpen, () => setUnlockOpen(false))
  useBackLayer(expanded, () => setExpanded(false))
  const body = locked ? (revealed ? revealed.body || '' : '') : item.body || ''
  const imageSrc = locked ? (revealed ? revealed.imageDataUrl || null : null) : item.image_url || null
  const longBody = body.length > 150
  const showFull = expanded || !longBody || Boolean(revealed)

  // v57 — 검색창에서 Enter 를 누르면 첫 번째 카드가 바로 열립니다.
  // 잠긴 자료(미해제)는 잠금 해제 입력칸, 사진이 있는 자료는 이미지 뷰어,
  // 긴 본문은 펼치기로 열고 카드를 화면 가운데로 가져옵니다.
  useEffect(() => {
    if (!openRequest || handledOpenRef.current === openRequest) return
    handledOpenRef.current = openRequest
    if (cardRef.current?.scrollIntoView) {
      cardRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    if (locked && !revealed) {
      setUnlockOpen(true)
      return
    }
    if (locked && revealed) {
      if (revealed.imageDataUrl) onOpenImage(revealed.imageDataUrl)
      return
    }
    if (item.image_url) {
      onOpenImage(item.image_url)
      return
    }
    if (longBody) setExpanded(true)
  }, [openRequest, locked, revealed, item.image_url, longBody, onOpenImage])

  async function handleUnlock(event) {
    event.preventDefault()
    if (!password) {
      setUnlockError('비밀번호를 입력해 주세요.')
      return
    }
    setUnlocking(true)
    setUnlockError('')
    try {
      const content = await decryptLockedBody(item.body, password)
      onUnlocked(item.id, content)
      setPassword('')
      setUnlockOpen(false)
    } catch (error) {
      setUnlockError(error?.message || LOCK_ERROR_MESSAGE)
    } finally {
      setUnlocking(false)
    }
  }

  return (
    <article
      ref={cardRef}
      className={locked && !revealed ? 'card card-locked' : 'card'}
      onClick={() => {
        if (locked && !revealed) setUnlockOpen(true)
      }}
    >
      {!locked && imageSrc ? (
        <button
          type="button"
          className="card-thumb"
          onClick={() => onOpenImage(imageSrc)}
          aria-label={`${item.title} 사진 크게 보기`}
        >
          <img src={imageSrc} alt={item.title} loading="lazy" decoding="async" />
        </button>
      ) : null}

      {locked && !revealed ? (
        <div className="card-thumb card-lock-thumb" aria-hidden="true">
          🔒
        </div>
      ) : null}

      <div className="card-main">
        <div className="card-title-row">
          <h3 className="card-title">{highlight(item.title, tokens)}</h3>
          {locked ? (
            revealed ? (
              <span className="lock-badge lock-badge-open">🔓 열람됨</span>
            ) : (
              <span className="lock-badge">🔒 비밀번호 필요</span>
            )
          ) : null}
        </div>

        {locked && !revealed ? (
          unlockOpen ? (
            <form className="lock-form" onSubmit={handleUnlock} onClick={(event) => event.stopPropagation()}>
              <div className="lock-input-row">
                <input
                  type="password"
                  className="lock-input"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="열람 비밀번호"
                  aria-label="열람 비밀번호"
                  autoComplete="off"
                  autoFocus
                />
                <button type="submit" className="btn btn-primary lock-submit" disabled={unlocking}>
                  {unlocking ? '확인 중…' : '열람'}
                </button>
              </div>
              {unlockError ? (
                <p className="lock-error" role="alert">
                  {unlockError}
                </p>
              ) : null}
            </form>
          ) : (
            <button
              type="button"
              className="lock-hint"
              onClick={(event) => {
                event.stopPropagation()
                setUnlockOpen(true)
              }}
            >
              🔒 잠긴 자료예요. 눌러서 비밀번호를 입력하면 열람할 수 있어요.
            </button>
          )
        ) : null}

        {body ? (
          <p className={showFull ? 'card-body' : 'card-body clamped'}>{renderRich(body, tokens)}</p>
        ) : null}

        {locked && revealed && imageSrc ? (
          <button
            type="button"
            className="locked-image"
            onClick={(event) => {
              event.stopPropagation()
              onOpenImage(imageSrc)
            }}
            aria-label={`${item.title} 사진 크게 보기`}
          >
            <img src={imageSrc} alt={`${item.title} 사진`} loading="lazy" decoding="async" />
            <span className="locked-image-hint">눌러서 크게 보기</span>
          </button>
        ) : null}

        <div className="card-foot">
          {longBody && !revealed ? (
            <button type="button" className="link-btn" onClick={() => setExpanded((value) => !value)}>
              {expanded ? '접기' : '더보기'}
            </button>
          ) : (
            <span />
          )}
          <span className="date">{formatDate(item.created_at)}</span>
        </div>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------- 검색 탭 */

function SearchTab({ items, loading, loadError, onRetry }) {
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState('')
  const [viewer, setViewer] = useState(null)
  const [unlockedMap, setUnlockedMap] = useState({})
  const [openRequest, setOpenRequest] = useState(0)
  const inputRef = useRef(null)
  const suppressSubmitRef = useRef(false)

  // 뒤로가기: 사진 크게 보기가 열려 있으면 먼저 닫습니다. (탭을 떠나면 App 이 숨겨 둔 탭의 레이어를 정리합니다)
  useBackLayer(Boolean(viewer), () => setViewer(null))

  const handleUnlocked = useCallback((id, content) => {
    setUnlockedMap((previous) => ({ ...previous, [id]: content }))
  }, [])

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const result = useMemo(() => {
    let base = items
    if (activeTag) {
      base = base.filter((item) =>
        (item.tags || []).some((tag) => tag.toLowerCase() === activeTag.toLowerCase())
      )
    }
    if (!tokens.length) return { list: base, loose: false }
    const normalized = tokens.map(normalizeKoreanSearch).filter(Boolean)
    if (!normalized.length) return { list: base, loose: false }
    // 제목·태그·본문(초성 "ㄹㅁㅋ"·혼합 "인증ㅊㄱ" 포함)은 matchesKoreanToken 이 맞춰 봅니다.
    const strict = base.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.every((token) => matchesKoreanToken(haystack, token))
    })
    if (strict.length || normalized.length < 2) return { list: strict, loose: false }
    const relaxed = base.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.some((token) => matchesKoreanToken(haystack, token))
    })
    return { list: relaxed, loose: true }
  }, [items, tokens, activeTag])

  // 결과가 0건일 때만 제목·태그(잠금 자료도 제목·태그는 평문)에서 비슷한 자료를 최대 3건 추천합니다.
  const suggestions = useMemo(() => {
    if (loading || result.list.length || fuzzyQueryLength(query) < 2) return []
    return findFuzzySuggestions(query, items, (item) => [item.title, ...(item.tags || [])], { limit: 3 })
  }, [query, items, result.list.length, loading])

  /** 추천 자료를 누르면 검색어를 그 제목으로 바꿔 바로 보여 줍니다. */
  function applySuggestion(item) {
    hapticTap()
    setQuery(item.title)
    setActiveTag('')
    inputRef.current?.blur()
  }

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

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수를 익명으로 조용히 기록합니다.
  useEffect(() => {
    if (loading) return
    logSearchEvent({ tab: 'search', query, resultCount: result.list.length })
  }, [query, result.list.length, loading])

  return (
    <section className="pane">
      <form
        className="search-box"
        onSubmit={(event) => {
          event.preventDefault()
          inputRef.current?.blur()
          // 한글 IME 조합을 끝내는 Enter 라면 열지 않습니다.
          if (suppressSubmitRef.current) return
          // 검색어가 비어 있으면 Enter 로도 아무것도 열지 않습니다.
          if (!query.trim()) return
          const first = result.list[0]
          if (!first) return
          hapticTap()
          setOpenRequest((value) => value + 1)
        }}
        role="search"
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
          placeholder="키워드로 자료를 찾아보세요 (예: WiFi7 공유기)"
          aria-label="자료 검색"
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

      <div className="result-head">
        <span>
          {loading ? '자료를 불러오는 중…' : `자료 ${result.list.length}건`}
          {!loading && query.trim() ? <em> · “{query.trim()}”</em> : null}
        </span>
        {result.loose ? <span className="loose">일부 단어만 맞는 결과예요</span> : null}
      </div>

      {loadError ? (
        <div className="notice notice-error">
          <p>자료를 불러오지 못했어요.</p>
          <p className="small">{loadError}</p>
          <button type="button" className="btn btn-ghost" onClick={onRetry}>
            다시 시도
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="skeleton-list">
          {[0, 1, 2].map((key) => (
            <div className="skeleton" key={key} />
          ))}
        </div>
      ) : result.list.length ? (
        <div className="card-list">
          {result.list.map((item, index) => (
            <ItemCard
              key={item.id}
              item={item}
              tokens={tokens}
              onOpenImage={setViewer}
              unlocked={unlockedMap[item.id] || null}
              onUnlocked={handleUnlocked}
              openRequest={index === 0 ? openRequest : 0}
            />
          ))}
        </div>
      ) : !loadError ? (
        <div className="empty">
          <div className="empty-icon">
            <SearchIcon />
          </div>
          <p className="empty-title">찾는 자료가 없어요</p>
          <p className="small">
            {activeTag && tokens.length
              ? '키워드를 줄이거나 인기 키워드 필터를 해제해 보세요.'
              : activeTag
                ? '다른 키워드로 찾아보거나 필터를 해제해 보세요.'
                : '다른 키워드로 다시 검색해 보세요. (예: 설치, 요금, 공유기)'}
          </p>
          {suggestions.length ? (
            <div className="fuzzy-suggest" role="group" aria-label="비슷한 자료 추천">
              <p className="fuzzy-suggest-title">혹시 이 자료를 찾으셨나요?</p>
              <div className="fuzzy-suggest-list">
                {suggestions.map(({ item }) => (
                  <button
                    key={item.id}
                    type="button"
                    className="fuzzy-suggest-item"
                    onClick={() => applySuggestion(item)}
                  >
                    <span className="fuzzy-suggest-name">{item.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {activeTag ? (
            <button type="button" className="btn btn-ghost" onClick={() => setActiveTag('')}>
              필터 해제
            </button>
          ) : null}
        </div>
      ) : null}

      {viewer ? (
        <ZoomableImageViewer
          src={viewer}
          alt="자료 사진 크게 보기"
          onClose={() => setViewer(null)}
          hint="화면을 누르면 닫혀요"
        />
      ) : null}
    </section>
  )
}

/* ------------------------------------------------------------ 상단 시계 */

const CLOCK_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 현재 시각을 '2026년 12월 24일 (목)' + '01:20:05'(24시간제)로 나눠 돌려줍니다. */
function formatClock(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return {
    date: `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${CLOCK_WEEKDAYS[date.getDay()]})`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
  }
}

/** 상단 헤더 아래 한 줄로 표시하는 실시간 날짜·시간 (기기 로컬 시간, 1초마다 갱신) */
function HeaderClock({ holiday }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const { date, time } = formatClock(now)
  return (
    <div className="header-clock" role="timer" aria-label="현재 날짜와 시간">
      <span className="header-clock-date">{date}</span>
      <span className="header-clock-time">{time}</span>
      {holiday ? <span className="header-clock-greeting">· {holiday.greeting}</span> : null}
    </div>
  )
}

/** 기념일 테마 — 지금 시각(기기 로컬 시간) 기준으로 정해지고, 날짜가 바뀌면 자동으로 따라 바뀝니다. */
function useHolidayTheme() {
  const [holidayId, setHolidayId] = useState(() => getActiveHolidayId(new Date()))

  useEffect(() => {
    const sync = () =>
      setHolidayId((prev) => {
        const next = getActiveHolidayId(new Date())
        return next === prev ? prev : next
      })
    // 자정을 넘겨 날짜가 바뀌거나, 폰 화면을 다시 켰을 때도 바로 맞춥니다.
    const timer = setInterval(sync, 30000)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return holidayId && HOLIDAYS[holidayId] ? HOLIDAYS[holidayId] : null
}

/* ----------------------------------------------------------------- App */

// 탭을 오갈 때 검색 탭이 다시 그려지지 않도록 메모합니다. (Keep-Alive 재전환 즉시 반응)
const MemoSearchTab = memo(SearchTab)

export default function App() {
  const [tab, setTab] = useState(readInitialTab)
  const [slideDir, setSlideDir] = useState('from-right')
  // v58 — 한 번 연 탭은 언마운트하지 않고 숨겨 두는 Keep-Alive 목록 (관리자 탭은 기존처럼 열 때마다 마운트/해제)
  const [visitedTabs, setVisitedTabs] = useState(() => (tab === 'admin' ? [] : [tab]))
  const visibleTabs = useMemo(() => {
    if (tab === 'admin' || visitedTabs.includes(tab)) return visitedTabs
    // 새로 연 탭은 이번 렌더에서 바로 그려야 반응이 빠르므로 렌더 목록에 즉시 넣고, 아래 효과에서 상태로 확정합니다.
    return [...visitedTabs, tab]
  }, [visitedTabs, tab])
  const [initialCachedItems] = useState(() => (isSupabaseConfigured ? readItemsCache() : []))
  const [items, setItems] = useState(initialCachedItems)
  const [loading, setLoading] = useState(initialCachedItems.length === 0)
  const [loadError, setLoadError] = useState('')
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [profile, setProfile] = useState(null)
  const [membershipReady, setMembershipReady] = useState(!isSupabaseConfigured)
  const [profileError, setProfileError] = useState('')
  const [profileMissingTable, setProfileMissingTable] = useState(false)
  const [profileReloadKey, setProfileReloadKey] = useState(0)
  const signedUpAutoRef = useRef(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [bannerHidden, setBannerHidden] = useState(false)
  const [showSplash, setShowSplash] = useState(() => shouldShowSplash())
  const handleSplashDone = useCallback(() => setShowSplash(false), [])
  const toastTimer = useRef(null)
  const holiday = useHolidayTheme()

  // 로그인·승인 상태 (데모 모드는 로그인 없이 예전처럼 전체 화면을 씁니다)
  const demoMode = !isSupabaseConfigured
  const userId = session?.user?.id || null
  const adminByEmail = isAdminEmail(session?.user?.email)
  const isAdmin =
    !demoMode && (adminByEmail || (profile?.role === 'admin' && profile?.status === 'approved'))
  const canUseApp =
    demoMode ||
    (Boolean(session) && (isAdmin || (membershipReady && profile?.status === 'approved')))
  // 새로고침으로 'admin' 탭을 되살린 직후에는 로그인 세션·회원 정보를 읽기 전까지
  // 관리자 여부를 확정할 수 없으므로, 확인이 끝난 뒤에만 비관리자를 검색 탭으로 보냅니다.
  const adminAuthKnown = demoMode || (authReady && membershipReady)

  // 뒤로가기: 검색 탭이 아닌 탭(리모컨 코드·RNID·지점 안내·연락처·정책·관리자)에서 누르면 검색 탭으로 돌아갑니다.
  useBackLayer(tab !== 'search', () => setTab('search'))
  // 뒤로가기: 내 정보 시트가 열려 있으면 먼저 닫습니다.
  useBackLayer(accountOpen, () => setAccountOpen(false))

  // 탭이 바뀔 때마다(탭바·스와이프·뒤로가기 모두) 마지막 탭을 세션에 저장하고 주소 해시를 맞춥니다.
  // history.replaceState 로 주소만 바꾸므로 useBackLayer 가 쌓은 뒤로가기 기록은 그대로 유지됩니다.
  useEffect(() => {
    try {
      window.sessionStorage.setItem(TAB_STORAGE_KEY, tab)
    } catch {
      /* 저장을 못 해도 이번 화면은 그대로 동작합니다 */
    }
    syncTabHash(tab)
  }, [tab])

  // 일반 회원은 관리자 탭에 절대 들어갈 수 없습니다. (로그인·권한 확인이 끝난 뒤에만 판정)
  useEffect(() => {
    if (tab === 'admin' && !isAdmin && adminAuthKnown && !demoMode) setTab('search')
  }, [tab, isAdmin, adminAuthKnown, demoMode])

  const tabRef = useRef(tab)
  tabRef.current = tab

  // 방문한 탭 목록을 상태로 확정합니다. (이미 목록에 있으면 그대로 둡니다)
  useEffect(() => {
    if (visibleTabs !== visitedTabs) setVisitedTabs(visibleTabs)
  }, [visibleTabs, visitedTabs])

  // v58 — 탭별 스크롤 위치를 기억해 두었다가 돌아왔을 때 그 자리로 되돌립니다.
  // 숨긴 탭은 display:none 이 되어 문서 높이가 바뀌므로, 스크롤 이벤트가 일어날 때마다 지금 탭 위치를 기록합니다.
  const scrollByTabRef = useRef({})
  useEffect(() => {
    const onScroll = () => {
      const current = tabRef.current
      if (current === 'admin') return
      scrollByTabRef.current[current] = window.scrollY || window.pageYOffset || 0
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // 탭이 바뀐 직후(그리기 전)에 스크롤 위치를 되돌리고, 새 화면이 옆에서 살짝 밀려 들어오는 전환을 재생합니다.
  // 전환은 transform·opacity 만 200ms 동안 GPU 합성으로 재생하고 끝나면 흔적을 남기지 않습니다.
  const firstPaneRef = useRef(true)
  useLayoutEffect(() => {
    // 숨겨 둔 탭에서 열려 있던 펼침·지도·뷰어 레이어는 탭을 떠나는 순간 닫아 뒤로가기 기록을 정리합니다.
    closeLayersOutsideScope(tab)

    if (!firstPaneRef.current) {
      // 처음 여는 탭은 맨 위(0)부터, 전에 보던 탭은 그때 보던 스크롤 자리로 되돌립니다.
      const saved = scrollByTabRef.current[tab]
      window.scrollTo(0, Math.max(0, saved === undefined ? 0 : saved))

      const reduce =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const pane = document.querySelector(`.app-main .tab-pane[data-tab="${tab}"]`)
      if (pane && !reduce && typeof pane.animate === 'function') {
        const from = slideDir === 'from-left' ? 'translate3d(-16px, 0, 0)' : 'translate3d(16px, 0, 0)'
        pane.animate(
          [
            { opacity: 0, transform: from },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 200, easing: 'ease-out' }
        )
      }
    }
    firstPaneRef.current = false
  }, [tab, slideDir])

  // v58 — 로그인해 앱 화면이 뜨면 유휴 시간에 탭별 청크를 미리 받아 둡니다.
  // (절전 모드(saveData)·2G 에서는 건너뛰고, 탭 버튼을 누르는 순간에는 그때그때 받습니다)
  useEffect(() => {
    if (!canUseApp) return undefined
    if (isLowDataNetwork()) return undefined
    const ids = ['rnid', 'remote', 'policy', 'branch', 'contact']
    if (isAdmin || demoMode) ids.push('admin')
    return scheduleIdlePreload(ids)
  }, [canUseApp, isAdmin, demoMode])

  // 뒤로가기로 이동한 기록의 주소가 지금 탭과 다른 해시를 가지고 있으면(예: 권한 확인 중 닫힌 관리자 탭 기록) 한 번 더 맞춥니다.
  useEffect(() => {
    const onPop = () => {
      window.setTimeout(() => syncTabHash(tabRef.current), 0)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** 탭을 바꾸면서 새 화면이 어느 쪽에서 들어오는지 정해 슬라이드 느낌을 냅니다. */
  const selectTab = useCallback(
    (next) => {
      const current = tabRef.current
      if (current === next) return
      if (next === 'admin' && !isAdmin && !demoMode) return
      hapticTap()
      const from = TAB_ORDER.indexOf(current)
      const to = TAB_ORDER.indexOf(next)
      setSlideDir(from !== -1 && to !== -1 && to < from ? 'from-left' : 'from-right')
      setTab(next)
    },
    [isAdmin, demoMode]
  )

  // 좌우 스와이프(드래그)로 하단 탭 이동 — 왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭.
  useEffect(() => {
    let start = null

    const onTouchStart = (event) => {
      start = null
      if (event.touches.length !== 1) return
      if (tabRef.current === 'admin' || isSwipeSuppressed()) return
      if (isSwipeBlockedTarget(event.target)) return
      const touch = event.touches[0]
      start = { x: touch.clientX, y: touch.clientY, id: touch.identifier }
    }

    const onTouchMove = (event) => {
      if (!start) return
      // 핀치 줌 등 멀티터치나 도중에 열린 뷰어 → 이번 스와이프를 취소합니다.
      if (event.touches.length !== 1 || isSwipeSuppressed()) start = null
    }

    const onTouchEnd = (event) => {
      if (!start) return
      const gesture = start
      start = null
      if (event.touches.length > 0) return
      if (tabRef.current === 'admin' || isSwipeSuppressed()) return
      const touch =
        Array.from(event.changedTouches).find((item) => item.identifier === gesture.id) ||
        event.changedTouches[0]
      if (!touch) return
      const dx = touch.clientX - gesture.x
      const dy = touch.clientY - gesture.y
      // 짧은 터치나 세로 스크롤이 우세한 이동은 탭을 바꾸지 않습니다.
      if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.4) return
      const index = TAB_ORDER.indexOf(tabRef.current)
      if (index === -1) return
      const nextIndex = dx < 0 ? index + 1 : index - 1
      if (nextIndex < 0 || nextIndex >= TAB_ORDER.length) return
      selectTab(TAB_ORDER[nextIndex])
    }

    const onTouchCancel = () => {
      start = null
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: true })
    document.addEventListener('touchend', onTouchEnd, { passive: true })
    document.addEventListener('touchcancel', onTouchCancel, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [selectTab])

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3400)
  }, [])

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
  }, [])

  const loadItems = useCallback(async ({ background = false } = {}) => {
    if (!isSupabaseConfigured) {
      setItems(readDemoItems())
      setLoadError('')
      setLoading(false)
      return
    }
    if (!background) setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from(ITEMS_TABLE)
      .select('id, title, tags, body, image_url, created_at')
      .order('created_at', { ascending: false })
      .limit(1000)
    if (error) {
      if (background) {
        // 캐시로 이미 화면을 보여 주는 중이면 저장된 자료를 그대로 두고 토스트로만 알립니다.
        showToast('최신 자료를 불러오지 못했어요. 저장된 자료를 보여드려요.', 'error')
      } else {
        setLoadError(error.message)
      }
    } else {
      const list = Array.isArray(data) ? data : []
      setItems(list)
      writeItemsCache(list)
      setLoadError('')
    }
    setLoading(false)
  }, [showToast])

  const refreshItems = useCallback(() => loadItems(), [loadItems])

  useEffect(() => {
    // 승인된 회원·관리자로 들어왔을 때만 자료를 불러옵니다. (RLS: 승인 회원만 조회)
    if (!canUseApp) return
    // 캐시가 있으면 화면을 바로 띄우고, 최신 자료는 뒤에서 조용히 다시 받아 옵니다.
    loadItems({ background: initialCachedItems.length > 0 })
  }, [canUseApp, loadItems, initialCachedItems.length])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let alive = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return
        setSession(data?.session ?? null)
        setAuthReady(true)
      })
      .catch(() => {
        if (alive) setAuthReady(true)
      })
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      setAuthReady(true)
    })
    return () => {
      alive = false
      subscription?.subscription?.unsubscribe?.()
    }
  }, [])

  // 로그인한 회원의 승인 정보(user_profiles)를 불러옵니다.
  // 관리자 이메일(vmfkznr@gmail.com)은 표가 아직 없어도 즉시 들어올 수 있게 건너뜁니다.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    if (!userId) {
      setProfile(null)
      setProfileError('')
      setProfileMissingTable(false)
      setMembershipReady(true)
      return undefined
    }
    if (adminByEmail) {
      setProfile(null)
      setProfileError('')
      setProfileMissingTable(false)
      setMembershipReady(true)
      return undefined
    }
    let alive = true
    setMembershipReady(false)
    setProfileError('')
    ;(async () => {
      let lastError = null
      // 가입 직후 트리거가 프로필을 만드는 순간과 겹칠 수 있어 잠깐씩 재시도합니다.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const { data, error } = await supabase
          .from(MEMBER_PROFILES_TABLE)
          .select('id, emp_id, name, status, role, created_at, approved_at, approved_by')
          .eq('id', userId)
          .maybeSingle()
        if (!alive) return
        if (error) {
          lastError = error
          break
        }
        if (data) {
          setProfile(data)
          setProfileMissingTable(false)
          setMembershipReady(true)
          // 110 사번 자동 승인으로 가입한 직후라면 대기 화면 없이 바로 앱으로 들어오며 안내합니다.
          if (
            signedUpAutoRef.current &&
            data.status === 'approved' &&
            data.approved_by === 'auto(110)'
          ) {
            signedUpAutoRef.current = false
            showToast('가입 및 자동 승인됐어요!')
          }
          return
        }
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 450))
      }
      if (!alive) return
      setProfile(null)
      if (lastError) {
        if (isMissingTableError(lastError)) setProfileMissingTable(true)
        else setProfileError(lastError.message || '회원 정보를 확인하지 못했어요.')
      }
      setMembershipReady(true)
    })()
    return () => {
      alive = false
    }
  }, [userId, adminByEmail, profileReloadKey, showToast])

  const signIn = useCallback(async (identifier, passwordValue, remember = true) => {
    if (!isSupabaseConfigured) {
      const email = String(identifier || '').trim()
      if (!email) throw new Error('아이디를 입력해 주세요.')
      setSession({ user: { id: 'demo', email, user_metadata: {} }, demo: true })
      return
    }
    const email = loginIdentifierToEmail(identifier)
    if (!passwordValue) throw new Error('비밀번호를 입력해 주세요.')
    setRememberLogin(Boolean(remember))
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: passwordValue
    })
    if (error) throw new Error(translateAuthError(error.message, 'login'))
    setSession(data?.session ?? null)
  }, [])

  /** 회원가입: 이름·사번·비밀번호로 신청 → 승인 대기(pending) 상태가 됩니다. */
  const signUp = useCallback(async ({ name, empId, password }) => {
    if (!isSupabaseConfigured) throw new Error('지금은 데모 모드라 회원가입을 쓸 수 없어요.')
    const cleanName = String(name || '').trim()
    const normalized = normalizeEmpId(empId)
    if (!cleanName) throw new Error('이름을 입력해 주세요.')
    if (cleanName.length > 30) throw new Error('이름은 30자 이하로 입력해 주세요.')
    if (!normalized) throw new Error('아이디(사번)를 입력해 주세요.')
    if (!isValidEmpId(normalized)) {
      throw new Error('아이디(사번)는 영문·숫자·하이픈(-)·밑줄(_)만 입력할 수 있어요.')
    }
    if (!isValidPassword(password)) throw new Error('비밀번호는 6자 이상으로 정해 주세요.')

    setRememberLogin(true)
    const { data, error } = await supabase.auth.signUp({
      email: empIdToEmail(normalized),
      password,
      options: { data: { name: cleanName, emp_id: normalized } }
    })
    if (error) throw new Error(translateAuthError(error.message, 'signup'))
    // 이메일 확인(Confirm email)이 켜져 있으면 이미 가입된 이메일에 identities가 빈 배열로 옵니다.
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('이미 가입 신청된 사번이에요.')
    }
    if (data?.session) {
      setSession(data.session)
      // 실제 승인 여부는 DB 트리거가 정하고, 여기서는 가입 직후 안내 토스트 판별에만 씁니다.
      signedUpAutoRef.current = isAutoApproveEmpId(normalized)
      return { pending: true }
    }
    // 세션이 없으면 이메일 확인 설정(Confirm email)이 켜져 있을 수 있습니다.
    return { needsConfirm: true }
  }, [])

  const refreshMembership = useCallback(() => {
    setProfileReloadKey((value) => value + 1)
  }, [])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    signedUpAutoRef.current = false
    setSession(null)
    setProfile(null)
    setProfileError('')
    setProfileMissingTable(false)
    setMembershipReady(true)
    setAccountOpen(false)
    setTab('search')
    setItems([])
    setLoading(true)
    try {
      localStorage.removeItem(ITEMS_CACHE_KEY)
    } catch {
      /* 무시 */
    }
    showToast('로그아웃했어요.')
  }, [showToast])

  const handleAppInstalled = useCallback(() => {
    showToast('앱이 설치됐어요. 홈 화면의 ㅊㄱㅅ 아이콘으로 바로 열 수 있어요.')
  }, [showToast])

  // 비로그인 또는 미승인(대기·거절·정지) 상태면 로그인·회원가입 화면만 보여 주고 앱 본문은 감춥니다.
  if (!demoMode && !canUseApp) {
    return (
      <>
        {showSplash ? <SplashScreen onDone={handleSplashDone} /> : null}
        <AuthGate
          booting={!authReady}
          session={session}
          profile={profile}
          checking={Boolean(session) && !membershipReady}
          profileError={profileError}
          missingTable={profileMissingTable}
          onSignIn={signIn}
          onSignUp={signUp}
          onRefresh={refreshMembership}
          onSignOut={signOut}
        />
      </>
    )
  }

  return (
    <>
      {showSplash ? <SplashScreen onDone={handleSplashDone} /> : null}
      <div className="app">
      <header
        className={`app-header${holiday ? ` is-holiday theme-${holiday.id}` : ''}`}
        data-holiday={holiday ? holiday.id : 'none'}
      >
        {holiday ? (
          <div
            className="holiday-backdrop"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: getHolidayBackdropSvg(holiday.id) }}
          />
        ) : null}
        <div className="brand">
          <div className="brand-logo-wrap">
            <img src={LOGO_SRC} alt="" className="brand-logo" />
            {holiday?.id === 'christmas' ? (
              <span
                className="holiday-santa"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: SANTA_HAT }}
              />
            ) : null}
          </div>
          <div className="brand-text">
            <h1>ㅊㄱㅅ 자료검색</h1>
            <p>검색 · 리모컨 · RNID · 정책 · 지점 · 연락처</p>
          </div>
          {holiday ? (
            <div
              className="holiday-art"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: getHolidayIconSvg(holiday.id) }}
            />
          ) : null}
          {isAdmin || demoMode ? (
            <button
              type="button"
              className={tab === 'admin' ? 'admin-entry active' : 'admin-entry'}
              onClick={() => selectTab(tab === 'admin' ? 'search' : 'admin')}
              aria-label="관리자"
              title="관리자"
              aria-pressed={tab === 'admin'}
              {...preloadProps('admin')}
            >
              <span className="admin-entry-label" aria-hidden="true">
                관리자
              </span>
              <span className="admin-entry-circle" aria-hidden="true">
                <GearIcon />
              </span>
            </button>
          ) : (
            <button
              type="button"
              className={accountOpen ? 'admin-entry active' : 'admin-entry'}
              onClick={() => {
                hapticTap()
                setAccountOpen((value) => !value)
              }}
              aria-label="내 정보"
              title="내 정보"
              aria-haspopup="dialog"
              aria-expanded={accountOpen}
            >
              <span className="admin-entry-label" aria-hidden="true">
                내 정보
              </span>
              <span className="admin-entry-circle" aria-hidden="true">
                <UserIcon />
              </span>
            </button>
          )}
        </div>
        <HeaderClock holiday={holiday} />
      </header>

      <InstallBanner onInstalled={handleAppInstalled} />

      {!isSupabaseConfigured && !bannerHidden ? (
        <div className="demo-banner" role="status">
          <div>
            <strong>데모 모드로 보고 있어요</strong>
            <p>예시 자료로 화면을 미리 확인하는 중이에요. 실제 앱으로 만들려면 README_출시가이드.md 3~4단계(Supabase 연결)를 따라 해 주세요.</p>
          </div>
          <button type="button" className="banner-close" onClick={() => setBannerHidden(true)} aria-label="안내 닫기">
            <CloseIcon />
          </button>
        </div>
      ) : null}

      <main className="app-main">
        {/* v58 — 한 번 연 탭은 hidden 으로만 숨겨 두고(Keep-Alive) 다시 누르면 그대로 보여 줍니다.
            관리자 탭은 권한 확인·보안을 위해 기존처럼 이때만 마운트하고, 다른 탭으로 가면 해제합니다. */}
        {TAB_ORDER.map((id) => {
          if (!visibleTabs.includes(id)) return null
          const isActive = tab === id
          return (
            <div
              key={id}
              className="tab-pane"
              data-tab={id}
              hidden={!isActive}
              aria-hidden={isActive ? undefined : 'true'}
            >
              <TabScopeContext.Provider value={id}>
                {id === 'search' ? (
                  <MemoSearchTab
                    items={items}
                    loading={loading}
                    loadError={loadError}
                    onRetry={refreshItems}
                  />
                ) : id === 'remote' ? (
                  <TabModule id="remote" />
                ) : id === 'branch' ? (
                  <TabModule id="branch" showToast={showToast} />
                ) : id === 'contact' ? (
                  <TabModule id="contact" showToast={showToast} />
                ) : id === 'rnid' ? (
                  <TabModule id="rnid" showToast={showToast} />
                ) : (
                  <TabModule id="policy" />
                )}
              </TabScopeContext.Provider>
            </div>
          )
        })}
        {tab === 'admin' ? (
          <div className="tab-pane" data-tab="admin">
            {isAdmin || demoMode ? (
              <TabScopeContext.Provider value="admin">
                <TabModule
                  id="admin"
                  items={items}
                  session={session}
                  loading={loading}
                  onSignIn={signIn}
                  onSignOut={signOut}
                  onRefresh={refreshItems}
                  showToast={showToast}
                />
              </TabScopeContext.Provider>
            ) : (
              /* 관리자 권한 확인 중이거나 비관리자라 검색 탭으로 이동하는 순간에는 관리자 화면을 그리지 않습니다 */
              <div className="empty">불러오는 중…</div>
            )}
          </div>
        ) : null}
      </main>

      <nav className="tabbar" aria-label="주요 화면">
        <button
          type="button"
          className={tab === 'search' ? 'tab active' : 'tab'}
          onClick={() => selectTab('search')}
          aria-current={tab === 'search' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <TabSearchIcon />
          </span>
          검색
        </button>
        <button
          type="button"
          className={tab === 'remote' ? 'tab active' : 'tab'}
          onClick={() => selectTab('remote')}
          aria-current={tab === 'remote' ? 'page' : undefined}
          {...preloadProps('remote')}
        >
          <span className="tab-icon">
            <TabRemoteIcon />
          </span>
          리모컨 코드
        </button>
        <button
          type="button"
          className={tab === 'rnid' ? 'tab active' : 'tab'}
          onClick={() => selectTab('rnid')}
          aria-current={tab === 'rnid' ? 'page' : undefined}
          {...preloadProps('rnid')}
        >
          <span className="tab-icon">
            <TabRnidIcon />
          </span>
          RNID
        </button>
        <button
          type="button"
          className={tab === 'policy' ? 'tab active' : 'tab'}
          onClick={() => selectTab('policy')}
          aria-current={tab === 'policy' ? 'page' : undefined}
          {...preloadProps('policy')}
        >
          <span className="tab-icon">
            <TabPolicyIcon />
          </span>
          정책
        </button>
        <button
          type="button"
          className={tab === 'branch' ? 'tab active' : 'tab'}
          onClick={() => selectTab('branch')}
          aria-current={tab === 'branch' ? 'page' : undefined}
          {...preloadProps('branch')}
        >
          <span className="tab-icon">
            <TabBranchIcon />
          </span>
          지점 안내
        </button>
        <button
          type="button"
          className={tab === 'contact' ? 'tab active' : 'tab'}
          onClick={() => selectTab('contact')}
          aria-current={tab === 'contact' ? 'page' : undefined}
          {...preloadProps('contact')}
        >
          <span className="tab-icon">
            <TabContactIcon />
          </span>
          연락처
        </button>
      </nav>

      {accountOpen && !isAdmin ? (
        <div
          className="account-backdrop"
          role="presentation"
          onClick={() => setAccountOpen(false)}
        >
          <div
            className="account-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="내 정보"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="account-sheet-handle" aria-hidden="true" />
            <div className="account-sheet-head">
              <span className="account-sheet-avatar" aria-hidden="true">
                <UserIcon />
              </span>
              <div>
                <p className="account-sheet-name">
                  {profile?.name || session?.user?.user_metadata?.name || '회원'}
                </p>
                <p className="small">
                  아이디(사번) {profile?.emp_id || session?.user?.user_metadata?.emp_id || '-'}
                </p>
              </div>
            </div>
            <div className="account-sheet-row">
              <span className="small">회원 상태</span>
              <span className={`member-badge status-${profile?.status || 'approved'}`}>
                {statusLabel(profile?.status || 'approved')}
              </span>
            </div>
            {/* v57 — 비밀번호 변경(버튼을 누르면 새 비밀번호 입력칸이 펼쳐집니다) */}
            <PasswordChangeForm />
            <button type="button" className="btn btn-ghost account-logout" onClick={signOut}>
              로그아웃
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setAccountOpen(false)}>
              닫기
            </button>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className={toast.tone === 'error' ? 'toast toast-error' : 'toast'} role="status">
          {toast.message}
        </div>
      ) : null}
      </div>
    </>
  )
}
