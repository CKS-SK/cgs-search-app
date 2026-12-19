import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured, IMAGE_BUCKET, ITEMS_TABLE } from './supabaseClient'
import { DEMO_ITEMS } from './demoData'
import RemoteTab from './RemoteTab'
import BranchTab from './BranchTab'
import ContactTab from './ContactTab'
import InstallBanner from './InstallBanner'

const DEMO_STORAGE_KEY = 'cgs-demo-items-v1'
const MAX_UPLOAD_MB = 12
const LOGO_SRC = `${import.meta.env.BASE_URL}icon.png`

/* ------------------------------------------------------- 잠금(암호화) 자료 */

/** 잠긴 자료 본문 형식: 🔒LOCKED_V1:<base64(salt)>:<base64(iv)>:<base64(ciphertext)> */
const LOCKED_PREFIX = '🔒LOCKED_V1:'
const LOCK_PBKDF2_ITERATIONS = 150000
const LOCK_ERROR_MESSAGE = '비밀번호가 맞지 않아요.'

function isLockedItem(item) {
  return typeof item?.body === 'string' && item.body.startsWith(LOCKED_PREFIX)
}

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(text) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function lockSubtle() {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('이 브라우저에서는 잠금 기능을 사용할 수 없어요. HTTPS로 열어 주세요.')
  return subtle
}

/** PBKDF2(SHA-256)로 비밀번호에서 AES-GCM 256 키를 만듭니다. */
async function deriveLockKey(password, salt) {
  const subtle = lockSubtle()
  const material = await subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: LOCK_PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

/** { body, imageDataUrl } 를 비밀번호로 암호화해 body 컬럼에 넣을 문자열로 돌려줍니다. */
async function encryptLockedPayload(payload, password) {
  const subtle = lockSubtle()
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveLockKey(password, salt)
  const plain = new TextEncoder().encode(JSON.stringify(payload))
  const cipher = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
  return `${LOCKED_PREFIX}${bytesToBase64(salt)}:${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipher))}`
}

/** 잠긴 body 문자열을 비밀번호로 풀어 { body, imageDataUrl } 를 돌려줍니다. */
async function decryptLockedBody(body, password) {
  const parts = String(body || '').slice(LOCKED_PREFIX.length).split(':')
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error('잠긴 자료 형식이 올바르지 않아요.')
  }
  const subtle = lockSubtle()
  const [saltB64, ivB64, cipherB64] = parts
  const key = await deriveLockKey(password, base64ToBytes(saltB64))
  let plain
  try {
    plain = await subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(ivB64) },
      key,
      base64ToBytes(cipherB64)
    )
  } catch (error) {
    throw new Error(LOCK_ERROR_MESSAGE)
  }
  let parsed
  try {
    parsed = JSON.parse(new TextDecoder().decode(plain))
  } catch (error) {
    throw new Error('잠긴 자료를 읽지 못했어요.')
  }
  if (typeof parsed === 'string') return { body: parsed, imageDataUrl: null }
  return {
    body: typeof parsed?.body === 'string' ? parsed.body : '',
    imageDataUrl: typeof parsed?.imageDataUrl === 'string' ? parsed.imageDataUrl : null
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

function splitTags(value) {
  return String(value || '')
    .split(/[,\n#]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .filter((tag, index, list) => list.indexOf(tag) === index)
    .slice(0, 20)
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

function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

function storagePathFromPublicUrl(url) {
  if (!url) return null
  const marker = `/object/public/${IMAGE_BUCKET}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0])
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('사진을 읽지 못했어요.'))
    reader.readAsDataURL(blob)
  })
}

/** 폰에서 찍은 큰 사진을 앱에 올리기 좋게 줄이고 압축합니다 */
async function compressImage(file, maxSize = 1600, quality = 0.82) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('이미지를 읽지 못했어요. 다른 사진으로 시도해 주세요.'))
      element.src = objectUrl
    })
    const width0 = image.naturalWidth || image.width
    const height0 = image.naturalHeight || image.height
    if (!width0 || !height0) throw new Error('이미지 크기를 확인하지 못했어요.')
    const scale = Math.min(1, maxSize / Math.max(width0, height0))
    const width = Math.max(1, Math.round(width0 * scale))
    const height = Math.max(1, Math.round(height0 * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('이미지를 처리하지 못했어요.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob) throw new Error('이미지를 변환하지 못했어요.')
    return blob
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function translateAuthError(message) {
  const text = String(message || '')
  if (/invalid login credentials/i.test(text)) return '이메일 또는 비밀번호가 맞지 않아요.'
  if (/email not confirmed/i.test(text)) return '이메일 인증이 아직 안 됐어요. Supabase에서 계정을 확인해 주세요.'
  if (/failed to fetch|network/i.test(text)) return '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'
  return text || '로그인하지 못했어요.'
}

function readDemoItems() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    /* 저장된 값이 깨졌으면 기본 데모 자료를 씁니다 */
  }
  return DEMO_ITEMS
}

function writeDemoItems(list) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* 저장 공간이 부족하면 화면에는 남지만 다음 실행 때 사라질 수 있습니다 */
  }
}

function emptyForm() {
  return { id: null, title: '', tags: '', body: '', image_url: null, lockPassword: '', lockedOriginal: null }
}

/* ------------------------------------------------------------- 아이콘 */

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
)

const AdminIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2 4.5 6.4v5.1c0 4.3 3.1 7.6 7.5 9.3 4.4-1.7 7.5-5 7.5-9.3V6.4L12 3.2Z" />
    <path d="M9.2 12.2 11.3 14.3 15 10.6" />
  </svg>
)

const RemoteIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="7.5" y="2.5" width="9" height="19" rx="3" />
    <circle cx="12" cy="6.6" r="1.5" />
    <path d="M10 11h4M10 14h4M10 17h4" />
  </svg>
)

const BranchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
)

const ContactIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.2 3.8 9.8 8.5 8 10.6c1 2.3 3.1 4.4 5.4 5.4l2.1-1.8 4.7 2.6-.9 3.2c-.2.7-.9 1.1-1.6 1C10.6 20 4 13.4 3 6.3c-.1-.7.3-1.4 1-1.6l3.2-.9Z" />
  </svg>
)

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

const ImageIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <circle cx="8.5" cy="10" r="1.6" />
    <path d="m4 17 4.6-4.4 3.3 3.1L15.4 12l4.6 5" />
  </svg>
)

/* ---------------------------------------------------------------- 카드 */

function ItemCard({ item, tokens, onTagClick, onOpenImage, unlocked, onUnlocked }) {
  const locked = isLockedItem(item)
  const revealed = locked ? unlocked : null
  const [expanded, setExpanded] = useState(false)
  const [unlockOpen, setUnlockOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState('')
  const body = locked ? (revealed ? revealed.body || '' : '') : item.body || ''
  const imageSrc = locked ? (revealed ? revealed.imageDataUrl || null : null) : item.image_url || null
  const longBody = body.length > 150
  const showFull = expanded || !longBody || Boolean(revealed)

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
          <img src={imageSrc} alt={item.title} loading="lazy" />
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

        {(item.tags || []).length ? (
          <div className="tag-row">
            {(item.tags || []).map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag"
                onClick={(event) => {
                  event.stopPropagation()
                  onTagClick(tag)
                }}
              >
                #{tag}
              </button>
            ))}
          </div>
        ) : null}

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
            <img src={imageSrc} alt={`${item.title} 사진`} />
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
  const inputRef = useRef(null)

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
    const normalized = tokens.map(normalize).filter(Boolean)
    if (!normalized.length) return { list: base, loose: false }
    const strict = base.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.every((token) => haystack.includes(token))
    })
    if (strict.length || normalized.length < 2) return { list: strict, loose: false }
    const relaxed = base.filter((item) => {
      const haystack = itemHaystack(item)
      return normalized.some((token) => haystack.includes(token))
    })
    return { list: relaxed, loose: true }
  }, [items, tokens, activeTag])

  const popularTags = useMemo(() => {
    const counts = new Map()
    items.forEach((item) => {
      ;(item.tags || []).forEach((tag) => {
        const key = String(tag || '').trim()
        if (key) counts.set(key, (counts.get(key) || 0) + 1)
      })
    })
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
      .slice(0, 10)
      .map(([tag]) => tag)
  }, [items])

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

  const applyTag = (tag) => {
    setActiveTag((current) => (current === tag ? '' : tag))
    inputRef.current?.focus()
  }

  return (
    <section className="pane">
      <form
        className="search-box"
        onSubmit={(event) => {
          event.preventDefault()
          inputRef.current?.blur()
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

      {popularTags.length ? (
        <div className="chip-block">
          <span className="chip-label">인기 키워드</span>
          <div className="chip-row">
            {activeTag ? (
              <button type="button" className="chip chip-active" onClick={() => setActiveTag('')}>
                #{activeTag} ✕
              </button>
            ) : null}
            {popularTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={activeTag === tag ? 'chip chip-active' : 'chip'}
                onClick={() => applyTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      ) : null}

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
          {result.list.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              tokens={tokens}
              onTagClick={applyTag}
              onOpenImage={setViewer}
              unlocked={unlockedMap[item.id] || null}
              onUnlocked={handleUnlocked}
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
          {activeTag ? (
            <button type="button" className="btn btn-ghost" onClick={() => setActiveTag('')}>
              필터 해제
            </button>
          ) : null}
        </div>
      ) : null}

      {viewer ? (
        <div className="viewer" onClick={() => setViewer(null)} role="dialog" aria-modal="true">
          <button type="button" className="viewer-close" onClick={() => setViewer(null)} aria-label="닫기">
            <CloseIcon />
          </button>
          <img src={viewer} alt="자료 사진 크게 보기" onClick={(event) => event.stopPropagation()} />
          <span className="viewer-hint">화면을 누르면 닫혀요</span>
        </div>
      ) : null}
    </section>
  )
}

/* ----------------------------------------------------------- 관리자 탭 */

function AdminTab({ items, session, loading, onSignIn, onSignOut, onRefresh, showToast }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [viewer, setViewer] = useState(null)
  const fileRef = useRef(null)
  const formRef = useRef(null)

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

  useEffect(() => () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  async function handleLogin(event) {
    event.preventDefault()
    setAuthBusy(true)
    try {
      await onSignIn(email, password)
      setPassword('')
      showToast('로그인했어요.')
    } catch (error) {
      showToast(error?.message || '로그인하지 못했어요.', 'error')
    } finally {
      setAuthBusy(false)
    }
  }

  function resetForm() {
    setForm(emptyForm())
    setPreview('')
    if (fileRef.current) fileRef.current.value = ''
  }

  function handlePickFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('이미지 파일만 올릴 수 있어요.', 'error')
      event.target.value = ''
      return
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      showToast(`사진은 ${MAX_UPLOAD_MB}MB 이하만 올릴 수 있어요.`, 'error')
      event.target.value = ''
      return
    }
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(file))
  }

  function startEdit(item) {
    if (isLockedItem(item)) {
      setForm({
        id: item.id,
        title: item.title || '',
        tags: (item.tags || []).join(', '),
        body: '',
        image_url: null,
        lockPassword: '',
        lockedOriginal: item.body
      })
      setPreview('')
    } else {
      setForm({
        id: item.id,
        title: item.title || '',
        tags: (item.tags || []).join(', '),
        body: item.body || '',
        image_url: item.image_url || null,
        lockPassword: '',
        lockedOriginal: null
      })
      setPreview(item.image_url || '')
    }
    if (fileRef.current) fileRef.current.value = ''
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const title = form.title.trim()
    if (!title) {
      showToast('제목을 입력해 주세요.', 'error')
      return
    }
    const lockPassword = form.lockPassword
    const wasLocked = Boolean(form.lockedOriginal)
    setSaving(true)
    try {
      const file = fileRef.current?.files?.[0]
      let payload

      if (lockPassword) {
        // 잠금 자료: 본문과 사진을 비밀번호로 암호화해 body 컬럼에만 넣습니다 (공개 저장소·image_url 에는 남기지 않음)
        let imageDataUrl = null
        if (file) {
          const blob = await compressImage(file, 1600, 0.82)
          imageDataUrl = await blobToDataUrl(blob)
        } else if (preview && preview.startsWith('data:')) {
          imageDataUrl = preview
        } else if (preview && preview.startsWith('blob:')) {
          const blob = await (await fetch(preview)).blob()
          imageDataUrl = await blobToDataUrl(blob)
        } else if (form.image_url) {
          try {
            const response = await fetch(form.image_url)
            if (response.ok) imageDataUrl = await blobToDataUrl(await response.blob())
          } catch (fetchError) {
            /* 기존 사진을 읽지 못하면 사진 없이 잠급니다 */
          }
        }
        const lockedBody = await encryptLockedPayload(
          { body: form.body.trim(), imageDataUrl },
          lockPassword
        )
        payload = {
          title,
          tags: splitTags(form.tags),
          body: lockedBody,
          image_url: null
        }
      } else if (wasLocked) {
        // 잠긴 자료를 비밀번호 없이 수정하면 제목·키워드만 바꾸고 기존 암호문은 그대로 둡니다.
        payload = {
          title,
          tags: splitTags(form.tags),
          body: form.lockedOriginal,
          image_url: null
        }
      } else {
        let imageUrl = form.image_url
        if (file) {
          const blob = await compressImage(file, isSupabaseConfigured ? 1600 : 1000, 0.82)
          if (isSupabaseConfigured) {
            const path = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
            const { error: uploadError } = await supabase.storage
              .from(IMAGE_BUCKET)
              .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
            if (uploadError) throw new Error(`사진 업로드에 실패했어요: ${uploadError.message}`)
            const { data: publicUrl } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
            imageUrl = publicUrl?.publicUrl || null
          } else {
            imageUrl = await blobToDataUrl(blob)
          }
        }
        payload = {
          title,
          tags: splitTags(form.tags),
          body: form.body.trim(),
          image_url: imageUrl || null
        }
      }

      if (form.id) {
        if (isSupabaseConfigured) {
          const { error } = await supabase.from(ITEMS_TABLE).update(payload).eq('id', form.id)
          if (error) throw error
          const oldPath = storagePathFromPublicUrl(form.image_url)
          const newPath = storagePathFromPublicUrl(payload.image_url)
          if (oldPath && oldPath !== newPath) {
            await supabase.storage.from(IMAGE_BUCKET).remove([oldPath])
          }
        } else {
          const list = readDemoItems().map((item) =>
            item.id === form.id ? { ...item, ...payload } : item
          )
          writeDemoItems(list)
        }
        showToast('자료를 수정했어요.')
      } else {
        if (isSupabaseConfigured) {
          const { error } = await supabase.from(ITEMS_TABLE).insert(payload)
          if (error) throw error
        } else {
          const list = [
            { id: `demo-${Date.now()}`, created_at: new Date().toISOString(), ...payload },
            ...readDemoItems()
          ]
          writeDemoItems(list)
        }
        showToast(lockPassword ? '자료를 잠금 등록했어요.' : '자료를 등록했어요.')
      }

      resetForm()
      await onRefresh()
    } catch (error) {
      showToast(error?.message || '저장하는 중에 문제가 생겼어요.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`“${item.title}” 자료를 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return
    setBusyId(item.id)
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.from(ITEMS_TABLE).delete().eq('id', item.id)
        if (error) throw error
        const path = storagePathFromPublicUrl(item.image_url)
        if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path])
      } else {
        writeDemoItems(readDemoItems().filter((entry) => entry.id !== item.id))
      }
      if (form.id === item.id) resetForm()
      showToast('삭제했어요.')
      await onRefresh()
    } catch (error) {
      showToast(error?.message || '삭제하지 못했어요.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (!session) {
    return (
      <section className="pane">
        <div className="login-card">
          <div className="login-head">
            <div className="login-badge">
              <AdminIcon />
            </div>
            <h2>관리자 로그인</h2>
            <p className="small">자료를 등록·수정·삭제할 수 있는 관리자 전용 화면이에요.</p>
          </div>

          <form onSubmit={handleLogin} className="stack">
            <label className="field">
              <span>이메일</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                autoComplete="username"
                inputMode="email"
                required
              />
            </label>
            <label className="field">
              <span>비밀번호</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isSupabaseConfigured ? '비밀번호' : '데모 모드에서는 아무 값이나 괜찮아요'}
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={authBusy}>
              {authBusy ? '로그인 중…' : '로그인'}
            </button>
          </form>

          <p className="hint">
            {isSupabaseConfigured
              ? '관리자 계정은 Supabase > Authentication > Users 에서 직접 만들어 주세요. (README 3-5단계)'
              : '지금은 데모 모드예요. 아무 이메일/비밀번호로 로그인해 등록 화면을 미리 써 볼 수 있고, 등록한 자료는 이 브라우저에만 저장돼요.'}
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="pane">
      <div className="admin-head">
        <div>
          <p className="admin-who">{session.user?.email || '관리자'} 님</p>
          <p className="small">등록된 자료 {items.length}건</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onSignOut}>
          로그아웃
        </button>
      </div>

      <form ref={formRef} className="editor" onSubmit={handleSubmit}>
        <div className="editor-head">
          <h2>{form.id ? '자료 수정' : '새 자료 등록'}</h2>
          {form.id ? (
            <button type="button" className="link-btn" onClick={resetForm}>
              새 자료로 바꾸기
            </button>
          ) : null}
        </div>

        <label className="field">
          <span>제목 *</span>
          <input
            type="text"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="예: WiFi 7 공유기 설치 정리"
            maxLength={120}
            required
          />
        </label>

        <label className="field">
          <span>키워드 (쉼표로 구분)</span>
          <input
            type="text"
            value={form.tags}
            onChange={(event) => setForm({ ...form, tags: event.target.value })}
            placeholder="예: WiFi7, 공유기, 설치"
          />
          {form.tags.trim() ? (
            <span className="tag-preview">
              {splitTags(form.tags).map((tag) => (
                <span key={tag} className="tag tag-static">
                  #{tag}
                </span>
              ))}
            </span>
          ) : null}
        </label>

        <label className="field">
          <span>본문</span>
          <textarea
            value={form.body}
            onChange={(event) => setForm({ ...form, body: event.target.value })}
            placeholder={
              form.lockedOriginal
                ? '잠긴 자료예요. 잠금을 새로 걸려면 본문을 다시 입력하고 새 열람 비밀번호를 넣어 주세요.'
                : '자료 내용을 붙여넣거나 입력하세요. 검색은 제목·키워드·본문 전체에서 찾아요.'
            }
            rows={7}
          />
        </label>

        <label className="field">
          <span>열람 비밀번호 (선택)</span>
          <input
            type="text"
            value={form.lockPassword}
            onChange={(event) => setForm({ ...form, lockPassword: event.target.value })}
            placeholder="비워 두면 누구나 볼 수 있어요"
            autoComplete="off"
            spellCheck="false"
          />
          <span className="field-help">
            비밀번호를 넣으면 본문과 사진을 암호화해 잠가요. 검색은 제목·키워드로만 되고, 비밀번호를 아는 사람만 열람할 수 있어요.
            {form.lockedOriginal ? ' (지금 잠긴 자료 — 비워 두면 기존 내용 그대로 유지)' : ''}
          </span>
        </label>

        <div className="field">
          <span>사진 (선택)</span>
          <div className="upload-row">
            <div className="upload-preview">
              {preview ? <img src={preview} alt="올릴 사진 미리보기" /> : <ImageIcon />}
            </div>
            <div className="upload-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePickFile}
                id="photo-input"
                className="file-input"
              />
              <label htmlFor="photo-input" className="btn btn-ghost">
                사진 선택
              </label>
              {preview ? (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
                    setPreview('')
                    setForm({ ...form, image_url: null })
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                >
                  사진 빼기
                </button>
              ) : null}
              <p className="small">큰 사진은 자동으로 줄여서 올려요 (최대 {MAX_UPLOAD_MB}MB)</p>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '저장 중…' : form.id ? '수정 저장' : '등록하기'}
        </button>
      </form>

      <div className="admin-list-head">
        <h2>등록된 자료</h2>
        <button type="button" className="link-btn" onClick={onRefresh} disabled={loading}>
          새로고침
        </button>
      </div>

      {loading ? (
        <div className="skeleton-list">
          <div className="skeleton" />
        </div>
      ) : items.length ? (
        <ul className="admin-list">
          {items.map((item) => (
            <li key={item.id} className="admin-item">
              <button
                type="button"
                className="admin-thumb"
                onClick={() => (item.image_url ? setViewer(item.image_url) : null)}
                aria-label={item.image_url ? '사진 크게 보기' : '사진 없음'}
              >
                {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <ImageIcon />}
              </button>
              <div className="admin-item-main">
                <p className="admin-item-title">
                  {isLockedItem(item) ? '🔒 ' : ''}
                  {item.title}
                </p>
                <p className="small">
                  {(item.tags || []).map((tag) => `#${tag}`).join(' ')} {formatDate(item.created_at)}
                </p>
              </div>
              <div className="admin-item-actions">
                <button type="button" className="link-btn" onClick={() => startEdit(item)}>
                  수정
                </button>
                <button
                  type="button"
                  className="link-btn danger"
                  onClick={() => handleDelete(item)}
                  disabled={busyId === item.id}
                >
                  {busyId === item.id ? '삭제 중…' : '삭제'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty small">아직 등록된 자료가 없어요. 위에서 첫 자료를 등록해 보세요.</p>
      )}

      {viewer ? (
        <div className="viewer" onClick={() => setViewer(null)} role="dialog" aria-modal="true">
          <button type="button" className="viewer-close" onClick={() => setViewer(null)} aria-label="닫기">
            <CloseIcon />
          </button>
          <img src={viewer} alt="자료 사진 크게 보기" onClick={(event) => event.stopPropagation()} />
        </div>
      ) : null}
    </section>
  )
}

/* ----------------------------------------------------------------- App */

export default function App() {
  const [tab, setTab] = useState('search')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [session, setSession] = useState(null)
  const [toast, setToast] = useState(null)
  const [bannerHidden, setBannerHidden] = useState(false)
  const toastTimer = useRef(null)

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3400)
  }, [])

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
  }, [])

  const loadItems = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setItems(readDemoItems())
      setLoadError('')
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from(ITEMS_TABLE)
      .select('id, title, tags, body, image_url, created_at')
      .order('created_at', { ascending: false })
      .limit(1000)
    if (error) {
      setLoadError(error.message)
    } else {
      setItems(Array.isArray(data) ? data : [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setSession(data?.session ?? null)
    })
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
    })
    return () => {
      alive = false
      subscription?.subscription?.unsubscribe?.()
    }
  }, [])

  const signIn = useCallback(async (emailValue, passwordValue) => {
    const email = String(emailValue || '').trim()
    if (!email) throw new Error('이메일을 입력해 주세요.')
    if (!isSupabaseConfigured) {
      setSession({ user: { email }, demo: true })
      return
    }
    if (!passwordValue) throw new Error('비밀번호를 입력해 주세요.')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: passwordValue })
    if (error) throw new Error(translateAuthError(error.message))
    setSession(data?.session ?? null)
  }, [])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    setSession(null)
    showToast('로그아웃했어요.')
  }, [showToast])

  const handleAppInstalled = useCallback(() => {
    showToast('앱이 설치됐어요. 홈 화면의 ㅊㄱㅅ 아이콘으로 바로 열 수 있어요.')
  }, [showToast])

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <img src={LOGO_SRC} alt="" className="brand-logo" />
          <div>
            <h1>ㅊㄱㅅ 자료검색</h1>
            <p>자료·리모컨 코드·지점 주소·연락처를 바로 찾아요</p>
          </div>
        </div>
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
        {tab === 'search' ? (
          <SearchTab items={items} loading={loading} loadError={loadError} onRetry={loadItems} />
        ) : tab === 'remote' ? (
          <RemoteTab showToast={showToast} />
        ) : tab === 'branch' ? (
          <BranchTab showToast={showToast} />
        ) : tab === 'contact' ? (
          <ContactTab showToast={showToast} />
        ) : (
          <AdminTab
            items={items}
            session={session}
            loading={loading}
            onSignIn={signIn}
            onSignOut={signOut}
            onRefresh={loadItems}
            showToast={showToast}
          />
        )}
      </main>

      <nav className="tabbar" aria-label="주요 화면">
        <button
          type="button"
          className={tab === 'search' ? 'tab active' : 'tab'}
          onClick={() => setTab('search')}
          aria-current={tab === 'search' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <SearchIcon />
          </span>
          검색
        </button>
        <button
          type="button"
          className={tab === 'remote' ? 'tab active' : 'tab'}
          onClick={() => setTab('remote')}
          aria-current={tab === 'remote' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <RemoteIcon />
          </span>
          리모컨 코드
        </button>
        <button
          type="button"
          className={tab === 'branch' ? 'tab active' : 'tab'}
          onClick={() => setTab('branch')}
          aria-current={tab === 'branch' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <BranchIcon />
          </span>
          지점 안내
        </button>
        <button
          type="button"
          className={tab === 'contact' ? 'tab active' : 'tab'}
          onClick={() => setTab('contact')}
          aria-current={tab === 'contact' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <ContactIcon />
          </span>
          연락처
        </button>
        <button
          type="button"
          className={tab === 'admin' ? 'tab active' : 'tab'}
          onClick={() => setTab('admin')}
          aria-current={tab === 'admin' ? 'page' : undefined}
        >
          <span className="tab-icon">
            <AdminIcon />
          </span>
          관리자
        </button>
      </nav>

      {toast ? (
        <div className={toast.tone === 'error' ? 'toast toast-error' : 'toast'} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  )
}
