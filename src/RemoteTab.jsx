import { useEffect, useMemo, useRef, useState } from 'react'
import {
  REMOTE_BRANDS,
  REMOTE_GROUPS,
  QUICK_BRANDS,
  searchRemoteBrands
} from './data/remoteBrands'
import { useBackLayer } from './backNav'
import { logSearchEvent } from './searchLog'
import { hapticSuccess, hapticError } from './haptic'

const PAGE_SIZE = 40
const COLLAPSED_CODES = 12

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

/* ---------------------------------------------------- 코드 묶음(카드 내부) */

function CodeGroup({ label, hint, codes, expanded, onToggle, onCopy }) {
  if (!codes.length) return null
  const shown = expanded ? codes : codes.slice(0, COLLAPSED_CODES)
  const rest = codes.length - shown.length

  return (
    <div className="code-block">
      <div className="code-head">
        <span className="code-label">{label}</span>
        <span className="code-count">{codes.length}개</span>
        {hint ? <span className="code-hint">{hint}</span> : null}
      </div>
      <div className="code-row">
        {shown.map((code) => (
          <button
            key={code}
            type="button"
            className="code"
            onClick={() => onCopy(code)}
            aria-label={`${label} 코드 ${code} 복사`}
          >
            {code}
          </button>
        ))}
        {rest > 0 ? (
          <button type="button" className="code code-more" onClick={onToggle}>
            +{rest}개 더
          </button>
        ) : null}
        {expanded && codes.length > COLLAPSED_CODES ? (
          <button type="button" className="code code-more" onClick={onToggle}>
            접기
          </button>
        ) : null}
      </div>
    </div>
  )
}

function BrandCard({ brand, onCopy }) {
  const [open3, setOpen3] = useState(false)
  const [open4, setOpen4] = useState(false)
  // 뒤로가기: 펼친 코드 목록이 있으면 먼저 접습니다.
  useBackLayer(open3, () => setOpen3(false))
  useBackLayer(open4, () => setOpen4(false))
  const badgeClass =
    brand.group === '주요 대기업'
      ? 'remote-badge badge-major'
      : brand.group === '해외/직구'
        ? 'remote-badge badge-overseas'
        : 'remote-badge badge-small'

  return (
    <article className="remote-card">
      <div className="remote-card-top">
        <div className="remote-title-block">
          <h3 className="remote-name">{brand.name}</h3>
          {brand.en ? <p className="remote-en">{brand.en}</p> : null}
        </div>
        {brand.group ? <span className={badgeClass}>{brand.group}</span> : null}
      </div>

      <CodeGroup
        label="3자리"
        hint=""
        codes={brand.codes3}
        expanded={open3}
        onToggle={() => setOpen3((value) => !value)}
        onCopy={onCopy}
      />
      <CodeGroup
        label="4자리"
        hint=""
        codes={brand.codes4}
        expanded={open4}
        onToggle={() => setOpen4((value) => !value)}
        onCopy={onCopy}
      />

      {brand.note ? <p className="remote-note">{brand.note}</p> : null}
    </article>
  )
}

/* ------------------------------------------------------------ 리모컨 탭 */

export default function RemoteTab({ showToast }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('전체')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const inputRef = useRef(null)

  const filtered = useMemo(() => {
    const base = group === '전체' ? REMOTE_BRANDS : REMOTE_BRANDS.filter((brand) => brand.group === group)
    return searchRemoteBrands(base, query)
  }, [query, group])

  useEffect(() => {
    setLimit(PAGE_SIZE)
  }, [query, group])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수를 익명으로 조용히 기록합니다.
  useEffect(() => {
    logSearchEvent({ tab: 'remote', query, resultCount: filtered.list.length })
  }, [query, filtered.list.length])

  const visible = filtered.list.slice(0, limit)
  const restCount = filtered.list.length - visible.length

  async function handleCopy(code) {
    const ok = await copyText(code)
    if (ok) {
      hapticSuccess()
      showToast?.(`${code} 복사했어요.`)
    } else {
      hapticError()
      showToast?.('복사하지 못했어요. 코드를 직접 눌러 확인해 주세요.', 'error')
    }
  }

  function toggleBrand(brand) {
    setQuery((current) => (current.trim() === brand ? '' : brand))
    inputRef.current?.focus()
  }

  return (
    <section className="pane">
      <div className="remote-guide">
        <div className="remote-guide-head">
          <span className="remote-guide-tag">Btv</span>
          <strong>리모컨 동조 방법</strong>
        </div>
        <ol className="remote-steps">
          <li>
            <span className="step-no">1</span>
            <p>
              <b>[TV전원]</b> + <b>[OK]</b> 를 3초간 길게 누름
            </p>
          </li>
          <li>
            <span className="step-no">2</span>
            <p>3자리 → 4자리 코드 순서로 하나씩 입력</p>
          </li>
          <li>
            <span className="step-no">3</span>
            <p>
              TV가 꺼지면 <b>[OK]</b> 를 눌러 저장
            </p>
          </li>
        </ol>
        <p className="remote-guide-foot">
          TV가 꺼질 때까지 코드를 하나씩 넣어 보세요. 코드를 누르면 복사돼요.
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
          placeholder="제조사·코드로 찾기 (예: 더함, TCL, 226)"
          aria-label="리모컨 코드 검색"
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
        <span className="chip-label">구분</span>
        <div className="chip-row">
          {REMOTE_GROUPS.map((name) => (
            <button
              key={name}
              type="button"
              className={group === name ? 'chip chip-active' : 'chip'}
              onClick={() => setGroup(name)}
              aria-pressed={group === name}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="chip-block">
        <span className="chip-label">자주 찾는 브랜드</span>
        <div className="chip-row">
          {QUICK_BRANDS.map((brand) => (
            <button
              key={brand}
              type="button"
              className={query.trim() === brand ? 'chip chip-brand chip-active' : 'chip chip-brand'}
              onClick={() => toggleBrand(brand)}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      <div className="result-head">
        <span>
          제조사 {filtered.list.length}곳{query.trim() ? <em> · “{query.trim()}”</em> : null}
        </span>
        {filtered.loose ? (
          <span className="loose">단어 일부만 맞는 결과예요</span>
        ) : group !== '전체' ? (
          <span className="loose">{group}</span>
        ) : null}
      </div>

      {visible.length ? (
        <>
          <div className="remote-list">
            {visible.map((brand) => (
              <BrandCard key={brand.id} brand={brand} onCopy={handleCopy} />
            ))}
          </div>
          {restCount > 0 ? (
            <button type="button" className="btn btn-ghost btn-wide" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
              {restCount}곳 더 보기
            </button>
          ) : null}
        </>
      ) : (
        <div className="empty">
          <div className="empty-icon">
            <SearchIcon />
          </div>
          <p className="empty-title">찾는 제조사가 없어요</p>
          <p className="small">브랜드 이름을 줄여 보거나 구분 필터를 ‘전체’로 바꿔 보세요.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery('')
              setGroup('전체')
            }}
          >
            검색 초기화
          </button>
        </div>
      )}
    </section>
  )
}
