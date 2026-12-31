import { useEffect, useMemo, useRef, useState } from 'react'
import CONTACT_DATA from './data/contacts.json'
import { matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'
import { logSearchEvent } from './searchLog'
import { hapticSuccess, hapticError } from './haptic'

/**
 * 현장 주요 연락처 안내
 * 2026-12-20 경식님이 보내준 현장 연락처 5개 그룹 / 6개 번호를 구조화해 두었습니다.
 * (src/data/contacts.json)
 * 번호를 누르면 tel: 로 바로 전화가 연결되고, 복사 버튼으로 번호를 저장할 수 있습니다.
 */

const QUICK_KEYWORDS = ['VOD', 'IPTV', '수원', '교환망', '미디어센터']

/** 검색 비교용 정규화: 소문자 + 공백/문장부호 제거 ("080-800-6791" = "0808006791") */
function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s,.·:;'"`()[\]{}!?~@#$%^&*+=|\\/<>_-]+/g, '')
}

const GROUPS = CONTACT_DATA.groups.map((group) => ({
  ...group,
  contacts: group.contacts.map((contact) => ({
    ...contact,
    haystack: normalizeKey(
      [group.name, group.tag, group.hours, contact.role, contact.tel, contact.desc].join(' ')
    )
  }))
}))

export const CONTACT_TOTAL = GROUPS.reduce((sum, group) => sum + group.contacts.length, 0)
export const CONTACT_GROUP_TOTAL = GROUPS.length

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

const ClockIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.5V12l3 2" />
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

/* --------------------------------------------------------------- 카드 */

function ContactCard({ group, tokens, onCopy }) {
  return (
    <article className="contact-card">
      <div className="contact-card-top">
        <h3 className="contact-name">
          <span className="contact-head-icon">
            <PhoneIcon />
          </span>
          {mark(group.name, tokens)}
        </h3>
        <div className="contact-badges">
          {group.tag ? <span className="contact-tag">{mark(group.tag, tokens)}</span> : null}
        </div>
      </div>

      {group.hours ? (
        <p className="contact-hours">
          <span className="contact-hours-icon">
            <ClockIcon />
          </span>
          {mark(group.hours, tokens)}
        </p>
      ) : null}

      <div className="contact-rows">
        {group.contacts.map((contact) => (
          <div key={contact.id} className="contact-row">
            <div className="contact-info">
              <p className="contact-role">{mark(contact.role, tokens)}</p>
              {contact.desc ? <p className="contact-desc">{mark(contact.desc, tokens)}</p> : null}
            </div>
            <div className="contact-actions">
              <a
                className="contact-call"
                href={`tel:${contact.tel}`}
                aria-label={`${group.name} ${contact.role} ${contact.tel} 전화 걸기`}
              >
                <span className="contact-call-icon">
                  <PhoneIcon />
                </span>
                {mark(contact.tel, tokens)}
              </a>
              <button
                type="button"
                className="contact-copy"
                onClick={() => onCopy(contact.tel)}
                aria-label={`${group.name} ${contact.role} 번호 ${contact.tel} 복사`}
              >
                <span className="contact-copy-icon">
                  <CopyIcon />
                </span>
                복사
              </button>
            </div>
          </div>
        ))}
      </div>
    </article>
  )
}

/* ------------------------------------------------------------ 연락처 탭 */

export default function ContactTab({ showToast }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const result = useMemo(() => {
    const normalized = tokens.map(normalizeKoreanSearch).filter(Boolean)
    if (!normalized.length) {
      return { groups: GROUPS, count: CONTACT_TOTAL, loose: false }
    }
    const strict = GROUPS.map((group) => ({
      ...group,
      contacts: group.contacts.filter((contact) => normalized.every((token) => matchesKoreanToken(contact.haystack, token)))
    })).filter((group) => group.contacts.length)
    const strictCount = strict.reduce((sum, group) => sum + group.contacts.length, 0)
    if (strictCount || normalized.length < 2) {
      return { groups: strict, count: strictCount, loose: false }
    }
    const relaxed = GROUPS.map((group) => ({
      ...group,
      contacts: group.contacts.filter((contact) => normalized.some((token) => matchesKoreanToken(contact.haystack, token)))
    })).filter((group) => group.contacts.length)
    const relaxedCount = relaxed.reduce((sum, group) => sum + group.contacts.length, 0)
    return { groups: relaxed, count: relaxedCount, loose: true }
  }, [tokens])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수(맞는 연락처 수)를 익명으로 조용히 기록합니다.
  useEffect(() => {
    logSearchEvent({ tab: 'contact', query, resultCount: result.count })
  }, [query, result.count])

  async function handleCopy(tel) {
    const ok = await copyText(tel)
    if (ok) {
      hapticSuccess()
      showToast?.(`${tel} 번호를 복사했어요.`)
    } else {
      hapticError()
      showToast?.('복사하지 못했어요. 번호를 길게 눌러 직접 복사해 주세요.', 'error')
    }
  }

  function toggleKeyword(keyword) {
    setQuery((current) => (current.trim().toLowerCase() === keyword.toLowerCase() ? '' : keyword))
    inputRef.current?.focus()
  }

  return (
    <section className="pane">
      <div className="contact-guide">
        <div className="contact-guide-head">
          <span className="contact-guide-tag">현장 연락처</span>
          <strong>현장 주요 연락처 안내</strong>
        </div>
        <p className="contact-guide-foot">
          전화번호를 누르면 바로 전화가 연결돼요. 번호 복사로 저장해 두었다가 필요할 때 걸어도 좋아요.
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
          placeholder="팀명·번호·업무로 검색 (예: VOD, 수원)"
          aria-label="연락처 검색"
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
          {QUICK_KEYWORDS.map((keyword) => (
            <button
              key={keyword}
              type="button"
              className={query.trim().toLowerCase() === keyword.toLowerCase() ? 'chip chip-active' : 'chip'}
              onClick={() => toggleKeyword(keyword)}
              aria-pressed={query.trim().toLowerCase() === keyword.toLowerCase()}
            >
              {keyword}
            </button>
          ))}
        </div>
      </div>

      <div className="result-head">
        <span>
          연락처 {result.count}개 / 전체 {CONTACT_TOTAL}개 · {result.groups.length}개 그룹
          {query.trim() ? <em> · “{query.trim()}”</em> : null}
        </span>
        {result.loose ? <span className="loose">단어 일부만 맞는 결과예요</span> : null}
      </div>

      {result.groups.length ? (
        <div className="contact-list">
          {result.groups.map((group) => (
            <ContactCard key={group.id} group={group} tokens={tokens} onCopy={handleCopy} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-icon">
            <PhoneIcon />
          </div>
          <p className="empty-title">찾는 연락처가 없어요</p>
          <p className="small">팀명·번호·업무 내용을 줄여 보거나 검색어를 지워 보세요.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            검색 초기화
          </button>
        </div>
      )}
    </section>
  )
}
