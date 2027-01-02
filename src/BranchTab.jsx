import { useEffect, useMemo, useRef, useState } from 'react'
import BRANCH_DATA from './data/branches.json'
import { useBackLayer } from './backNav'
import { matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'
import { logSearchEvent } from './searchLog'
import { hapticSuccess, hapticError } from './haptic'

/**
 * 홈앤서비스(SK브로드밴드) 전국 지점 안내 (지점 74곳 + 본사 1곳)
 * 원천: https://www.homenservice.com/html/Contact/contact3.html
 * 서버 없이 번들에 들어가므로 검색과 지도 링크는 즉시·오프라인으로 동작합니다.
 * (지도 그림은 OpenStreetMap embed 를 인터넷으로 불러옵니다)
 */

const SIDO_ALL = '전체'
const SIDOS = BRANCH_DATA.sidos

/** 검색 비교용 정규화: 소문자 + 공백/문장부호 제거 ("1600-0211" = "16000211") */
function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

const BRANCHES = BRANCH_DATA.branches.map((branch) => ({
  ...branch,
  haystack: normalizeKey(
    [branch.name, branch.addr, branch.area, branch.tel, branch.fax, branch.sidos.join(' ')].join(' ')
  )
}))

export const BRANCH_COUNT = BRANCHES.length

const SIDO_COUNTS = SIDOS.map((name) => ({
  name,
  count: BRANCHES.filter((branch) => branch.sidos.includes(name)).length
}))

/* ------------------------------------------------------------- 아이콘 */

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
)

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8.5" y="8.5" width="11" height="12" rx="2" />
    <path d="M15.5 8.5V5.5a1.5 1.5 0 0 0-1.5-1.5H6a1.5 1.5 0 0 0-1.5 1.5V15a1.5 1.5 0 0 0 1.5 1.5h2.5" />
  </svg>
)

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.2 3.8 9.8 8.5 8 10.6c1 2.3 3.1 4.4 5.4 5.4l2.1-1.8 4.7 2.6-.9 3.2c-.2.7-.9 1.1-1.6 1C10.6 20 4 13.4 3 6.3c-.1-.7.3-1.4 1-1.6l3.2-.9Z" />
  </svg>
)

const PinIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
)

const NaverIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 19V5h4.2l5.6 8.2V5H19v14h-4.2l-5.6-8.2V19H5Z" />
  </svg>
)

/* -------------------------------------------------------------- 복사 */

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 아래 예전 방식으로 한 번 더 시도합니다 */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

/* ----------------------------------------------------------- 검색 강조 */

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 검색어를 <mark> 로 감싸 돌려줍니다. (공백은 무시하고 맞춰 봅니다) */
function mark(text, tokens) {
  const source = String(text || '')
  const list = [...new Set((tokens || []).filter(Boolean))].sort((a, b) => b.length - a.length)
  if (!list.length) return source
  const pattern = list
    .map((token) => escapeRegExp(token).replace(/\s+/g, '\\s*'))
    .join('|')
  if (!pattern) return source
  const splitter = new RegExp(`(${pattern})`, 'gi')
  const tester = new RegExp(`^(?:${pattern})$`, 'i')
  return source
    .split(splitter)
    .map((part, index) => (part && tester.test(part) ? <mark key={index}>{part}</mark> : part))
}

/* ---------------------------------------------------------- 지도 주소 */

function mapUrls(branch) {
  const name = branch.name
  const lat = branch.lat
  const lng = branch.lng
  const deltaLng = 0.008
  const deltaLat = 0.005
  const bbox = [lng - deltaLng, lat - deltaLat, lng + deltaLng, lat + deltaLat].map((n) => n.toFixed(5)).join('%2C')
  return {
    naver: `https://map.naver.com/p/search/${encodeURIComponent(`${name} ${branch.addr}`)}`,
    kakao: `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lng}`,
    kakaoTo: `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`,
    osmEmbed: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`,
    osmPage: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`
  }
}

/* --------------------------------------------------------------- 카드 */

function BranchCard({ branch, tokens, open, onToggleMap, onCopy }) {
  const urls = useMemo(() => mapUrls(branch), [branch])

  return (
    <article className="branch-card">
      <div className="branch-card-top">
        <h3 className="branch-name">
          <span className="branch-pin">
            <PinIcon />
          </span>
          {mark(branch.name, tokens)}
        </h3>
        <div className="branch-badges">
          {branch.sidos.map((sido) => (
            <span key={sido} className="branch-sido">
              {sido}
            </span>
          ))}
        </div>
      </div>

      <div className="branch-addr-row">
        <p className="branch-addr">{mark(branch.addr, tokens)}</p>
        <button type="button" className="branch-copy" onClick={() => onCopy(branch.addr)} aria-label={`${branch.name} 주소 복사`}>
          <span className="branch-copy-icon">
            <CopyIcon />
          </span>
          주소 복사
        </button>
      </div>

      <dl className="branch-meta">
        <div className="branch-meta-row">
          <dt>관할구역</dt>
          <dd>{mark(branch.area, tokens)}</dd>
        </div>
        <div className="branch-meta-row">
          <dt>전화</dt>
          <dd>
            {branch.tel ? (
              <a className="branch-tel" href={`tel:${branch.tel}`} aria-label={`${branch.name} 전화 ${branch.tel} 걸기`}>
                <span className="branch-tel-icon">
                  <PhoneIcon />
                </span>
                {mark(branch.tel, tokens)}
              </a>
            ) : (
              <span className="branch-tel-empty">등록된 번호 없음</span>
            )}
          </dd>
        </div>
        {branch.fax ? (
          <div className="branch-meta-row">
            <dt>팩스</dt>
            <dd>{mark(branch.fax, tokens)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="branch-actions">
        <button
          type="button"
          className={open ? 'branch-act branch-act-primary branch-act-open' : 'branch-act branch-act-primary'}
          onClick={() => onToggleMap(branch.id)}
          aria-expanded={open}
        >
          {open ? '지도 닫기' : '지도 보기'}
        </button>
        <a className="branch-act" href={urls.naver} target="_blank" rel="noopener noreferrer">
          <span className="branch-act-icon">
            <NaverIcon />
          </span>
          네이버지도
        </a>
        <a className="branch-act" href={urls.kakao} target="_blank" rel="noopener noreferrer">
          카카오맵
        </a>
        <a className="branch-act" href={urls.kakaoTo} target="_blank" rel="noopener noreferrer">
          길찾기
        </a>
      </div>

      {open ? (
        <div className="branch-map">
          <iframe
            title={`${branch.name} 위치 지도`}
            src={urls.osmEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="branch-map-foot">
            <span>{branch.addr}</span>
            <a href={urls.osmPage} target="_blank" rel="noopener noreferrer">
              크게 보기
            </a>
          </div>
        </div>
      ) : null}
    </article>
  )
}

/* ------------------------------------------------------------ 지점 탭 */

export default function BranchTab({ showToast }) {
  const [query, setQuery] = useState('')
  const [sido, setSido] = useState(SIDO_ALL)
  const [openMapId, setOpenMapId] = useState(null)
  const inputRef = useRef(null)

  // 뒤로가기: 펼쳐 둔 지도가 있으면 먼저 지도를 닫습니다. (탭을 떠나면 App 이 숨겨 둔 탭의 레이어를 정리합니다)
  useBackLayer(openMapId !== null, () => setOpenMapId(null))

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const result = useMemo(() => {
    const base = sido === SIDO_ALL ? BRANCHES : BRANCHES.filter((branch) => branch.sidos.includes(sido))
    const normalized = tokens.map(normalizeKoreanSearch).filter(Boolean)
    if (!normalized.length) return { list: base, loose: false }
    const strict = base.filter((branch) => normalized.every((token) => matchesKoreanToken(branch.haystack, token)))
    if (strict.length || normalized.length < 2) return { list: strict, loose: false }
    const relaxed = base.filter((branch) => normalized.some((token) => matchesKoreanToken(branch.haystack, token)))
    return { list: relaxed, loose: true }
  }, [tokens, sido])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수를 익명으로 조용히 기록합니다.
  useEffect(() => {
    logSearchEvent({ tab: 'branch', query, resultCount: result.list.length })
  }, [query, result.list.length])

  async function handleCopy(addr) {
    const ok = await copyText(addr)
    if (ok) {
      hapticSuccess()
      showToast?.('주소를 복사했어요.')
    } else {
      hapticError()
      showToast?.('복사하지 못했어요. 주소를 길게 눌러 직접 복사해 주세요.', 'error')
    }
  }

  function toggleMap(id) {
    setOpenMapId((current) => (current === id ? null : id))
  }

  function selectSido(name) {
    setSido(name)
  }

  return (
    <section className="pane">
      <div className="branch-guide">
        <div className="branch-guide-head">
          <span className="branch-guide-tag">홈앤서비스</span>
          <strong>전국 지점 {BRANCHES.length}곳 안내</strong>
        </div>
        <p className="branch-guide-foot">
          지점명·주소·관할구역·전화번호로 찾고, 지도 보기·네이버지도·카카오맵·길찾기로 바로 이어져요.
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
          placeholder="지점명·주소·관할구역·전화번호로 찾기 (예: 수원, 강남, 하남)"
          aria-label="지점 검색"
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
        <span className="chip-label">시/도</span>
        <div className="chip-row">
          <button
            type="button"
            className={sido === SIDO_ALL ? 'chip chip-active' : 'chip'}
            onClick={() => selectSido(SIDO_ALL)}
            aria-pressed={sido === SIDO_ALL}
          >
            전체 {BRANCHES.length}
          </button>
          {SIDO_COUNTS.map(({ name, count }) => (
            <button
              key={name}
              type="button"
              className={sido === name ? 'chip chip-active' : 'chip'}
              onClick={() => selectSido(name)}
              aria-pressed={sido === name}
            >
              {name} {count}
            </button>
          ))}
        </div>
      </div>

      <div className="result-head">
        <span>
          지점 {result.list.length}곳 / 전체 {BRANCHES.length}곳
          {query.trim() ? <em> · “{query.trim()}”</em> : null}
        </span>
        {result.loose ? (
          <span className="loose">단어 일부만 맞는 결과예요</span>
        ) : sido !== SIDO_ALL ? (
          <span className="loose">{sido}</span>
        ) : null}
      </div>

      {result.list.length ? (
        <div className="branch-list">
          {result.list.map((branch) => (
            <BranchCard
              key={branch.id}
              branch={branch}
              tokens={tokens}
              open={openMapId === branch.id}
              onToggleMap={toggleMap}
              onCopy={handleCopy}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-icon">
            <PinIcon />
          </div>
          <p className="empty-title">찾는 지점이 없어요</p>
          <p className="small">지점명·지역명을 줄여 보거나 시/도 필터를 ‘전체’로 바꿔 보세요.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery('')
              setSido(SIDO_ALL)
            }}
          >
            검색 초기화
          </button>
        </div>
      )}
    </section>
  )
}
