import { useEffect, useMemo, useRef, useState } from 'react'
import {
  REMOTE_BRANDS,
  REMOTE_GROUPS,
  QUICK_BRANDS,
  searchRemoteBrands
} from './data/remoteBrands'
import { useBackLayer } from './backNav'
import { logSearchEvent } from './searchLog'
import { hapticTap } from './haptic'
import { getChoseong } from './koreanSearch'
import { findFuzzySuggestions, fuzzyQueryLength } from './fuzzyMatch'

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

/* ---------------------------------------------------- 코드 묶음(카드 내부) */

function CodeGroup({ label, hint, codes, expanded, onToggle }) {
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
          <span key={code} className="code">
            {code}
          </span>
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

function badgeClassOf(brand) {
  return brand.group === '주요 대기업'
    ? 'remote-badge badge-major'
    : brand.group === '해외/직구'
      ? 'remote-badge badge-overseas'
      : 'remote-badge badge-small'
}

/** 오타 보정 추천에서 비교할 제조사 이름 — 한글·영문 이름과 초성만 비교합니다. (숫자 코드는 제외) */
function fuzzyFields(brand) {
  return [brand.name, brand.en, getChoseong(brand.name)].filter(Boolean)
}

function BrandCard({ brand }) {
  const [open3, setOpen3] = useState(false)
  const [open4, setOpen4] = useState(false)
  // 뒤로가기: 펼친 코드 목록이 있으면 먼저 접습니다. (탭을 떠나면 App 이 숨겨 둔 탭의 레이어를 정리합니다)
  useBackLayer(open3, () => setOpen3(false))
  useBackLayer(open4, () => setOpen4(false))
  const badgeClass = badgeClassOf(brand)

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
      />
      <CodeGroup
        label="4자리"
        hint=""
        codes={brand.codes4}
        expanded={open4}
        onToggle={() => setOpen4((value) => !value)}
      />

      {brand.note ? <p className="remote-note">{brand.note}</p> : null}
    </article>
  )
}

/* ------------------------------------------------------------ 리모컨 탭 */

export default function RemoteTab() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('전체')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const inputRef = useRef(null)

  const filtered = useMemo(() => {
    const base = group === '전체' ? REMOTE_BRANDS : REMOTE_BRANDS.filter((brand) => brand.group === group)
    return searchRemoteBrands(base, query)
  }, [query, group])

  // 결과가 0건일 때만 비슷한 제조사를 최대 3곳 추천합니다. (오타·자모 오타·초성 오타 보정)
  const suggestions = useMemo(() => {
    if (filtered.list.length || fuzzyQueryLength(query) < 2) return []
    return findFuzzySuggestions(query, REMOTE_BRANDS, fuzzyFields, { limit: 3 })
  }, [query, filtered.list.length])

  /** 추천 제조사를 누르면 검색어를 그 이름으로 바꾸고 바로 코드 목록을 보여 줍니다. */
  function applySuggestion(brand) {
    hapticTap()
    setQuery(brand.name)
    if (group !== '전체' && group !== brand.group) setGroup('전체')
    inputRef.current?.blur()
  }

  useEffect(() => {
    setLimit(PAGE_SIZE)
  }, [query, group])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수를 익명으로 조용히 기록합니다.
  useEffect(() => {
    logSearchEvent({ tab: 'remote', query, resultCount: filtered.list.length })
  }, [query, filtered.list.length])

  const visible = filtered.list.slice(0, limit)
  const restCount = filtered.list.length - visible.length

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
          TV가 꺼질 때까지 코드를 하나씩 넣어 보세요.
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
              <BrandCard key={brand.id} brand={brand} />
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
          {suggestions.length ? (
            <div className="fuzzy-suggest" role="group" aria-label="비슷한 제조사 추천">
              <p className="fuzzy-suggest-title">혹시 이 제조사를 찾으셨나요?</p>
              <div className="fuzzy-suggest-list">
                {suggestions.map(({ item: brand }) => (
                  <button
                    key={brand.id}
                    type="button"
                    className="fuzzy-suggest-item"
                    onClick={() => applySuggestion(brand)}
                  >
                    <span className="fuzzy-suggest-name">{brand.name}</span>
                    <span className="fuzzy-suggest-meta">
                      {brand.en ? <span className="fuzzy-suggest-sub">{brand.en}</span> : null}
                      {brand.group ? <span className={badgeClassOf(brand)}>{brand.group}</span> : null}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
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
