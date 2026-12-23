import { useRef, useState } from 'react'
import { PolicyIcon } from './icons'

/**
 * 정책 탭 — 업무 정책 자료를 키워드로 찾아보는 화면.
 *
 * 아직 등록된 정책 자료가 없어서, 검색 전에는 등록된 자료가 없다는 안내를,
 * 검색 후에는 검색어에 맞는 자료가 없다는 안내를 보여 줍니다.
 * 자료가 준비되면 이 화면의 검색어로 바로 찾을 수 있게 연결하면 됩니다.
 * (뒤로가기는 App 의 useBackLayer(tab !== 'search') 가 검색 탭으로 되돌립니다.)
 */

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

const PREVIEW_ITEMS = ['업무 정책 자료', '이용약관', '개인정보처리방침']

export default function PolicyTab() {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const keyword = query.trim()

  return (
    <section className="pane">
      <div className="policy-guide">
        <div className="policy-guide-head">
          <span className="policy-guide-tag">정책</span>
          <strong>정책 안내</strong>
        </div>
        <p className="policy-guide-foot">정책 자료를 한곳에서 바로 확인하는 메뉴예요.</p>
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
          placeholder="키워드로 정책 자료 검색 (예: 요금, 설치)"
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

      <div className="result-head">
        <span>
          정책 자료 0건{keyword ? <em> · “{keyword}”</em> : null}
        </span>
      </div>

      <div className="policy-empty">
        <div className="policy-empty-icon">
          <PolicyIcon />
        </div>
        <p className="policy-empty-title">
          {keyword ? `“${keyword}”에 맞는 정책 자료가 없어요.` : '등록된 정책 자료가 아직 없어요.'}
        </p>
        <p className="small">정책 자료가 등록되면 이곳에서 바로 확인할 수 있습니다.</p>
        <div className="policy-preview">
          {PREVIEW_ITEMS.map((item) => (
            <span key={item} className="policy-preview-chip">
              {item}
            </span>
          ))}
        </div>
        {keyword ? (
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            검색어 지우기
          </button>
        ) : null}
      </div>
    </section>
  )
}
