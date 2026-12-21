import { useRef, useState } from 'react'
import { RnidIcon } from './icons'

/**
 * RNID 탭 — 아파트 이름으로 아파트별 RNID·단자함 정보를 찾는 화면.
 *
 * 아직 등록된 RNID 자료가 없어서, 검색 전 기본 화면과 검색 후 모두
 * '업데이트 예정' 안내를 보여 줍니다. 자료가 준비되면 아파트 이름 검색만
 * 연결하면 같은 화면에서 바로 결과를 보여 줄 수 있습니다.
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

const PREVIEW_ITEMS = ['아파트 이름 검색', '동별 RNID ID', '단자함 위치']

export default function RnidTab() {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const keyword = query.trim()

  return (
    <section className="pane">
      <div className="rnid-guide">
        <div className="rnid-guide-head">
          <span className="rnid-guide-tag">RNID</span>
          <strong>아파트별 RNID 조회</strong>
          <span className="rnid-soon rnid-soon-guide">업데이트 예정</span>
        </div>
        <p className="rnid-guide-foot">
          아파트 이름을 검색해 동·단자함별 RNID 정보를 확인하는 메뉴예요.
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
          placeholder="아파트 이름으로 검색 (예: 한양아파트)"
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

      <div className="result-head">
        <span>
          RNID 자료 0건{keyword ? <em> · “{keyword}”</em> : null}
        </span>
        <span className="loose">업데이트 예정</span>
      </div>

      <div className="rnid-empty">
        <div className="rnid-empty-icon">
          <RnidIcon />
        </div>
        <span className="rnid-soon">업데이트 예정</span>
        <p className="rnid-empty-title">
          {keyword ? `“${keyword}” RNID 자료를 준비 중이에요` : 'RNID 자료를 준비하고 있어요'}
        </p>
        <p className="small">
          현재 RNID 자료 업데이트 예정입니다. 아파트별 RNID·단자함 정보가 등록되면 이곳에서 바로 검색해 확인할 수
          있습니다.
        </p>
        <div className="rnid-preview">
          {PREVIEW_ITEMS.map((item) => (
            <span key={item} className="rnid-preview-chip">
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
