import { useEffect, useMemo, useRef, useState } from 'react'
import rnidData from './data/rnid.json'
import { RnidIcon, CloseIcon, GpsPinRingIcon } from './icons'
import { useBackLayer } from './backNav'
import { getChoseong, matchesKoreanToken, normalizeKoreanSearch } from './koreanSearch'
import { findFuzzySuggestions, fuzzyQueryLength } from './fuzzyMatch'
import { logSearchEvent } from './searchLog'
import { hapticTap, hapticSuccess, hapticError } from './haptic'
import { haversineMeters, formatDistance, formatAccuracy } from './geoUtils'

/**
 * RNID 탭 — 아파트별 RN ID 코드를 리모컨 코드 탭처럼 텍스트 카드 + 원터치 복사로 보여 줍니다.
 *
 * 자료는 `src/data/rnid.json` 의 항목(id, name, group, aliases, oltTids, note, entries)으로 관리합니다.
 * 각 entry 는 { rnid, type?, location?, cell?, note?, oltTid?, oltPort? }.
 *
 * - 검색은 koreanSearch.js 의 matchesKoreanToken 으로 일반·부분·초성·혼합 검색을 지원합니다.
 *   아파트 이름·지역·별칭·OLT TID 뿐 아니라 RN ID 코드, 설치위치·동, 셀/포트까지 한 번에 찾습니다.
 *   (예: "휴먼시아", "호매실 7", "ㅎㅁㅅ", "ㅇㅇㅍㅋ", "ㅎㅁㅅ22", "IHG20110", "101동", "권선")
 * - 항목의 동·설치위치(또는 RN ID 코드)를 누르면 RN ID 를 클립보드에 복사하고 토스트로 알려 줍니다.
 * - 설치위치의 동(1301동, 101,102동, A동, 각동 등)은 파란 배지(.rnid-dong)로 크게 강조하고,
 *   나머지 라인·층수·TPS실 등은 작은 보조 글씨(.rnid-entry-sub)로 낮춰 동이 한눈에 띄게 합니다.
 * - RN ID 가 많으면 12개까지 보이고 "+N개 더" 로 펼칩니다. 뒤로가기로 먼저 접힙니다.
 */

const PAGE_SIZE = 40
const COLLAPSED_ENTRIES = 12

const RNID_ITEMS = Array.isArray(rnidData?.items) ? rnidData.items : []
const UPDATED_AT = String(rnidData?.updatedAt || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1.$2.$3')

/** 자주 찾는 키워드 칩 (실제 자료 분포 + 초성 예시) */
const KEYWORD_CHIPS = ['휴먼시아', '아이파크', '푸르지오', '호매실', '금곡', '정자', '세류', 'ㅎㅁㅅ', 'ㅇㅇㅍㅋ']

/** 지역(동) 필터 — 단지가 많은 순, 같으면 가나다순 */
const GROUP_COUNTS = new Map()
RNID_ITEMS.forEach((item) => {
  GROUP_COUNTS.set(item.group, (GROUP_COUNTS.get(item.group) || 0) + 1)
})
const GROUPS = [
  '전체',
  ...Array.from(GROUP_COUNTS.keys()).sort(
    (a, b) => GROUP_COUNTS.get(b) - GROUP_COUNTS.get(a) || String(a).localeCompare(String(b), 'ko')
  )
]

/** 검색 비교용 항목별 문자열 (정규화 전 원문) */
function cardHaystack(item) {
  return [item.name, item.group, (item.aliases || []).join(' '), (item.oltTids || []).join(' '), item.note || '']
    .filter(Boolean)
    .join(' ')
}

function entryHaystack(entry) {
  return [
    entry.rnid,
    entry.type ? `${entry.type}RN` : '',
    entry.location || '',
    entry.cell || '',
    entry.note || '',
    entry.oltTid || '',
    entry.oltPort || ''
  ]
    .filter(Boolean)
    .join(' ')
}

/** 준비: 정규화 문자열을 미리 계산해 둡니다. */
const PREPARED = RNID_ITEMS.map((item) => {
  const entries = Array.isArray(item.entries) ? item.entries : []
  return {
    ...item,
    entries,
    _card: normalizeKoreanSearch(cardHaystack(item)),
    _entries: entries.map((entry) => normalizeKoreanSearch(entryHaystack(entry)))
  }
})

const TOTAL_ENTRIES = PREPARED.reduce((sum, item) => sum + item.entries.length, 0)

/** 오타 보정 추천에서 비교할 문자열 — 단지명·법정동·별칭·초성 */
const FUZZY_FIELDS = new Map(
  PREPARED.map((item) => [
    item.id,
    [item.name, item.group, ...(item.aliases || []), getChoseong(item.name)].filter(Boolean)
  ])
)

/* -------------------------------------------------------------- 즐겨찾기 */

/** 사용자(기기·브라우저)별 즐겨찾기 — 이 기기의 localStorage 에 아파트 id 배열로만 저장합니다. */
const FAVORITES_KEY = 'cgs_rnid_favorites_v1'
/** 새로고침 뒤에도 보던 검색어·지역(동) 필터를 이어 보기 위한 세션 저장 키 (탭을 닫으면 사라짐) */
const VIEW_STATE_KEY = 'cgs_rnid_view_v1'

/** 세션에 저장해 둔 RNID 화면 상태를 읽습니다. 깨져 있거나 없으면 null. */
function loadViewState() {
  try {
    const raw = window.sessionStorage.getItem(VIEW_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

/** 지역(동) 필터와 같은 줄에 쓰는 즐겨찾기 전용 필터 값 */
const FAV_GROUP = '__rnid_favorites__'
const VALID_IDS = new Set(RNID_ITEMS.map((item) => item.id))

function loadFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // rnid.json 에 지금도 있는 단지 id 만 남깁니다.
    return Array.from(new Set(parsed.filter((id) => typeof id === 'string' && VALID_IDS.has(id))))
  } catch {
    return []
  }
}

function saveFavorites(ids) {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids))
  } catch {
    /* 저장 공간이 막혀 있으면 이번 화면에서만 동작합니다 */
  }
}

/** 즐겨찾기한 단지를 목록 맨 위로 올립니다. (그 밖의 순서는 그대로) */
function favoritesFirst(list, favoriteSet) {
  if (!favoriteSet.size) return list
  return list
    .slice()
    .sort((a, b) => Number(favoriteSet.has(b.item.id)) - Number(favoriteSet.has(a.item.id)))
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 검색어를 <mark> 로 감싸 돌려줍니다. (공백은 무시하고 찾습니다) */
function highlight(text, tokens) {
  const source = String(text || '')
  const list = (tokens || []).filter((token) => token && !/^[ㄱ-ㅎ]+$/.test(token))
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
 * 설치위치에서 `동` 토큰 — 1301동, 101,102,103동, 101~103동, A동, 각동 등.
 * rnid.json 의 location·cell 1,979건 표기를 모두 이 패턴으로 잡습니다.
 */
const DONG_TOKEN = /([A-Za-z]?\d+(?:\s*[~,\-]\s*\d+)*동|[A-Za-z]동|각동)/g

/** 설치위치 문자열을 동 부분과 나머지 부분으로 나눕니다. */
function splitLocationDong(text) {
  const source = String(text || '')
  if (!source.includes('동')) return { hasDong: false, parts: [{ text: source, dong: false }] }
  const parts = []
  source.split(DONG_TOKEN).forEach((piece, index) => {
    if (!piece) return
    parts.push({ text: piece, dong: index % 2 === 1 })
  })
  return { hasDong: parts.some((part) => part.dong), parts }
}

/** 동은 파란 배지로, 나머지는 작은 보조 글씨로 그립니다. 동이 없는 항목은 원래 글씨 그대로입니다. */
function renderLocationMeta(text, tokens) {
  const { hasDong, parts } = splitLocationDong(text)
  if (!hasDong) return highlight(text, tokens)
  return parts.map((part, index) =>
    part.dong ? (
      <span key={index} className={part.text.length >= 7 ? 'rnid-dong rnid-dong-long' : 'rnid-dong'}>
        {highlight(part.text, tokens)}
      </span>
    ) : (
      <span key={index} className="rnid-entry-sub">
        {highlight(part.text, tokens)}
      </span>
    )
  )
}

/* ------------------------------------------------------------- 아이콘 */

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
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

/* --------------------------------------------------------- 아파트 카드 */

function RnidCard({ item, entries, filtered, tokens, onCopy, isFavorite, onToggleFavorite, distance }) {
  const [expanded, setExpanded] = useState(false)
  // 뒤로가기: 펼친 RN ID 목록이 있으면 먼저 접습니다. (탭을 떠나면 App 이 숨겨 둔 탭의 레이어를 정리합니다)
  useBackLayer(expanded, () => setExpanded(false))

  useEffect(() => {
    setExpanded(false)
  }, [tokens, filtered])

  const collapsible = !filtered && entries.length > COLLAPSED_ENTRIES
  const shown = collapsible && !expanded ? entries.slice(0, COLLAPSED_ENTRIES) : entries
  const rest = entries.length - shown.length
  const oltTids = Array.isArray(item.oltTids) ? item.oltTids.filter(Boolean) : []
  const manyOlts = oltTids.length > 1

  return (
    <article className={isFavorite ? 'rnid-card is-favorite' : 'rnid-card'}>
      <div className="rnid-card-top">
        <h3 className="rnid-card-name">{highlight(item.name, tokens)}</h3>
        <div className="rnid-card-actions">
          {Number.isFinite(distance) ? (
            <span className="rnid-dist-badge" aria-label={`현재 위치에서 약 ${formatDistance(distance)}`}>
              <GpsPinRingIcon className="rnid-geo-ico rnid-geo-ico-sm" /> {formatDistance(distance)}
            </span>
          ) : null}
          <span className="rnid-group-pill">{highlight(item.group, tokens)}</span>
          <button
            type="button"
            className={isFavorite ? 'rnid-fav-btn is-active' : 'rnid-fav-btn'}
            onClick={() => onToggleFavorite(item.id)}
            aria-label={isFavorite ? `${item.name} 즐겨찾기에서 빼기` : `${item.name} 즐겨찾기에 추가`}
            aria-pressed={isFavorite}
          >
            <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
          </button>
        </div>
      </div>

      <div className="rnid-card-sub">
        <span className="rnid-count-pill">RN ID {item.entries.length}개</span>
        {filtered ? <span className="rnid-filter-pill">검색어와 맞는 {entries.length}개만</span> : null}
        {oltTids.map((tid) => (
          <button
            key={tid}
            type="button"
            className="rnid-olt"
            onClick={() => onCopy(tid, 'OLT TID')}
            aria-label={`OLT TID ${tid} 복사`}
            title="누르면 OLT TID 복사"
          >
            <span className="rnid-olt-label">OLT</span>
            <span className="rnid-olt-value">{tid}</span>
          </button>
        ))}
      </div>

      <div className="rnid-entries">
        {shown.map((entry) => {
          const meta = [entry.cell, entry.location].filter(Boolean).join(' · ')
          const note = entry.note || ''
          return (
            <button
              key={entry.rnid}
              type="button"
              className="rnid-entry"
              onClick={() => onCopy(entry.rnid, 'RN ID')}
              aria-label={`RN ID ${entry.rnid} 복사${entry.location ? ` (${entry.location})` : ''}`}
            >
              {meta ? <span className="rnid-entry-loc">{renderLocationMeta(meta, tokens)}</span> : null}
              <span className="rnid-entry-line">
                <span className={meta ? 'rnid-code' : 'rnid-code rnid-code-primary'}>{entry.rnid}</span>
                {entry.type ? <span className="rnid-type">{entry.type}RN</span> : null}
                {manyOlts && entry.oltTid ? <span className="rnid-entry-olt">{entry.oltTid}</span> : null}
              </span>
              {note ? <span className="rnid-entry-note">{note}</span> : null}
              {entry.oltPort ? <span className="rnid-entry-note">OLT Port {entry.oltPort}</span> : null}
            </button>
          )
        })}
      </div>

      {collapsible ? (
        <div className="rnid-more-row">
          {rest > 0 ? (
            <button type="button" className="code code-more rnid-more" onClick={() => setExpanded(true)}>
              +{rest}개 더
            </button>
          ) : (
            <button type="button" className="code code-more rnid-more" onClick={() => setExpanded(false)}>
              접기
            </button>
          )}
        </div>
      ) : null}

      {item.note ? <p className="rnid-note">{item.note}</p> : null}
    </article>
  )
}

/* --------------------------------------------------------- 오타 추천 */

/** 검색 결과가 0건일 때 보여 주는 "혹시 이 단지를 찾으셨나요?" 추천 목록 */
function RnidSuggest({ suggestions, onPick }) {
  return (
    <div className="fuzzy-suggest" role="group" aria-label="비슷한 단지 추천">
      <p className="fuzzy-suggest-title">혹시 이 단지를 찾으셨나요?</p>
      <div className="fuzzy-suggest-list">
        {suggestions.map(({ item }) => (
          <button key={item.id} type="button" className="fuzzy-suggest-item" onClick={() => onPick(item)}>
            <span className="fuzzy-suggest-name">{item.name}</span>
            <span className="fuzzy-suggest-meta">
              <span className="rnid-group-pill">{item.group}</span>
              <span className="rnid-count-pill">RN ID {item.entries.length}개</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- RNID 탭 */

export default function RnidTab({ showToast }) {
  // 새로고침으로 다시 열면 보던 검색어·지역 필터를 되살립니다. (없으면 예전처럼 빈 검색어·전체)
  const [restoredView] = useState(loadViewState)
  const [query, setQuery] = useState(() =>
    typeof restoredView?.query === 'string' ? restoredView.query : ''
  )
  const [group, setGroup] = useState(() => {
    const saved = restoredView?.group
    return typeof saved === 'string' && (saved === FAV_GROUP || GROUPS.includes(saved)) ? saved : '전체'
  })
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [favorites, setFavorites] = useState(loadFavorites)
  const favoriteSet = useMemo(() => new Set(favorites), [favorites])
  const inputRef = useRef(null)
  const keyword = query.trim()

  // GPS 「거리순」 — 위치는 브라우저 메모리 안에서만 계산하고 어디에도 저장·전송하지 않습니다.
  // 버튼은 켜짐/꺼짐 토글이 아니라, 누를 때마다 지금 위치를 새로 조회해 가까운 곳부터 보여 주는 액션입니다.
  const [geo, setGeo] = useState({ status: 'idle', lat: null, lng: null, accuracy: null, message: '' })
  const geoRequestRef = useRef(0)
  const geoLoading = geo.status === 'loading'
  const geoHasFix = geo.status !== 'idle' && geo.status !== 'error' && Number.isFinite(geo.lat) && Number.isFinite(geo.lng)

  // 다른 탭·창에서 즐겨찾기를 바꾸면 이 화면도 맞춥니다.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === null || event.key === FAVORITES_KEY) setFavorites(loadFavorites())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function requestLocation() {
    hapticTap()
    if (typeof navigator === 'undefined' || !navigator.geolocation?.getCurrentPosition) {
      setGeo({ status: 'error', lat: null, lng: null, accuracy: null, message: '이 브라우저에서는 위치 기능을 사용할 수 없어요.' })
      hapticError()
      return
    }
    const requestId = ++geoRequestRef.current
    // 다시 누를 때는 이전 순서를 유지한 채 새 위치를 기다립니다.
    setGeo((prev) => ({ ...prev, status: 'loading', message: '' }))
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (geoRequestRef.current !== requestId) return
        const { latitude, longitude, accuracy } = position.coords || {}
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          setGeo({ status: 'error', lat: null, lng: null, accuracy: null, message: '현재 위치를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.' })
          hapticError()
          return
        }
        setGeo({
          status: 'active',
          lat: latitude,
          lng: longitude,
          accuracy: Number.isFinite(accuracy) ? accuracy : null,
          message: ''
        })
        setLimit(PAGE_SIZE)
        hapticTap()
      },
      (error) => {
        if (geoRequestRef.current !== requestId) return
        let message = '현재 위치를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'
        if (error && error.code === 1) message = '위치 권한이 거부됐어요. 브라우저 설정에서 위치를 허용해 주세요.'
        else if (error && error.code === 2) message = '현재 위치를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.'
        else if (error && error.code === 3) message = '위치 확인 시간이 초과됐어요. 다시 시도해 주세요.'
        setGeo({ status: 'error', lat: null, lng: null, accuracy: null, message })
        hapticError()
      },
      // 누를 때마다 지금 위치를 새로 받습니다(캐시된 이전 위치를 쓰지 않음).
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  function clearLocation() {
    geoRequestRef.current += 1
    setGeo({ status: 'idle', lat: null, lng: null, accuracy: null, message: '' })
    hapticTap()
  }

  function toggleFavorite(id) {
    const wasFavorite = favoriteSet.has(id)
    const next = wasFavorite ? favorites.filter((favId) => favId !== id) : [...favorites, id]
    setFavorites(next)
    saveFavorites(next)
    hapticTap()
    showToast?.(wasFavorite ? '즐겨찾기에서 뺐어요' : '즐겨찾기에 추가했어요')
  }

  const tokens = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? trimmed.split(/\s+/).slice(0, 8) : []
  }, [query])

  const normalizedTokens = useMemo(() => tokens.map(normalizeKoreanSearch).filter(Boolean), [tokens])

  const result = useMemo(() => {
    const base =
      group === FAV_GROUP
        ? PREPARED.filter((item) => favoriteSet.has(item.id))
        : group === '전체'
          ? PREPARED
          : PREPARED.filter((item) => item.group === group)
    if (!normalizedTokens.length) {
      return {
        list: favoritesFirst(
          base.map((item) => ({ item, entries: item.entries, filtered: false })),
          favoriteSet
        ),
        loose: false
      }
    }

    const strict = []
    base.forEach((item) => {
      const cardMatch = normalizedTokens.every((token) => matchesKoreanToken(item._card, token))
      const entryIndexes = []
      item._entries.forEach((text, index) => {
        if (normalizedTokens.every((token) => matchesKoreanToken(text, token))) entryIndexes.push(index)
      })
      if (cardMatch) {
        strict.push({ item, entries: item.entries, filtered: false })
      } else if (entryIndexes.length) {
        const entries = entryIndexes.map((index) => item.entries[index])
        strict.push({ item, entries, filtered: entries.length < item.entries.length })
      }
    })
    if (strict.length || normalizedTokens.length < 2) {
      return { list: favoritesFirst(strict, favoriteSet), loose: false }
    }

    // 단어 일부만 맞는 결과
    const relaxed = []
    base.forEach((item) => {
      const cardMatch = normalizedTokens.some((token) => matchesKoreanToken(item._card, token))
      if (cardMatch) {
        relaxed.push({ item, entries: item.entries, filtered: false })
        return
      }
      const entryIndexes = []
      item._entries.forEach((text, index) => {
        if (normalizedTokens.some((token) => matchesKoreanToken(text, token))) entryIndexes.push(index)
      })
      if (entryIndexes.length) {
        const entries = entryIndexes.map((index) => item.entries[index])
        relaxed.push({ item, entries, filtered: entries.length < item.entries.length })
      }
    })
    return { list: favoritesFirst(relaxed, favoriteSet), loose: true }
  }, [group, normalizedTokens, favoriteSet])

  // 현재 위치와 각 단지의 직선 거리(m). 좌표(lat·lng)가 있는 단지만 계산합니다.
  const distanceById = useMemo(() => {
    if (!geoHasFix) return null
    const map = new Map()
    PREPARED.forEach((item) => {
      if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
        map.set(item.id, haversineMeters(geo.lat, geo.lng, item.lat, item.lng))
      }
    })
    return map
  }, [geoHasFix, geo.lat, geo.lng])

  // 가까운 순 정렬 — 좌표 없는 단지는 맨 뒤(원래 순서 유지). 검색·동 필터·즐겨찾기 필터를 켜도 유지됩니다.
  const orderedList = useMemo(() => {
    if (!distanceById) return result.list
    return result.list
      .map((row, index) => ({
        row,
        index,
        dist: distanceById.has(row.item.id) ? distanceById.get(row.item.id) : Infinity
      }))
      .sort((a, b) => (a.dist === b.dist ? a.index - b.index : a.dist - b.dist))
      .map((entry) => entry.row)
  }, [result.list, distanceById])

  // 결과가 0건일 때만 비슷한 단지를 최대 3곳 추천합니다. (오타·자모 오타·초성 오타 보정)
  const suggestions = useMemo(() => {
    if (result.list.length || fuzzyQueryLength(query) < 2) return []
    return findFuzzySuggestions(query, PREPARED, (item) => FUZZY_FIELDS.get(item.id), { limit: 3 })
  }, [query, result.list.length])

  /** 추천 단지를 누르면 검색어를 그 단지명으로 바꾸고 바로 결과를 보여 줍니다. */
  function applySuggestion(item) {
    hapticTap()
    setQuery(item.name)
    // 다른 동 필터·즐겨찾기 필터에 가려 결과가 0건이 되지 않게 '전체'로 돌립니다.
    if (group !== '전체' && group !== item.group && !(group === FAV_GROUP && favoriteSet.has(item.id))) {
      setGroup('전체')
    }
    inputRef.current?.blur()
  }

  useEffect(() => {
    setLimit(PAGE_SIZE)
  }, [query, group])

  // 보던 검색어·지역 필터를 세션에 저장해 새로고침 뒤에도 그대로 이어 봅니다.
  useEffect(() => {
    try {
      window.sessionStorage.setItem(VIEW_STATE_KEY, JSON.stringify({ query, group }))
    } catch {
      /* 저장을 못 해도 이번 화면은 그대로 동작합니다 */
    }
  }, [query, group])

  // 검색어 통계 — 입력이 1.5초 멈추면 검색어와 결과 수(맞는 아파트 수)를 익명으로 조용히 기록합니다.
  // 새로고침으로 되살린 검색어는 다시 검색한 것이 아니므로 한 번 건너뜁니다.
  const skipRestoredLogRef = useRef(
    Boolean(typeof restoredView?.query === 'string' && restoredView.query.trim())
  )
  useEffect(() => {
    if (skipRestoredLogRef.current) {
      skipRestoredLogRef.current = false
      return
    }
    logSearchEvent({ tab: 'rnid', query, resultCount: result.list.length })
  }, [query, result.list.length])

  const visible = orderedList.slice(0, limit)
  const restCount = orderedList.length - visible.length
  const shownEntries = orderedList.reduce((sum, row) => sum + (row.filtered ? row.entries.length : row.item.entries.length), 0)

  async function handleCopy(code, label = 'RN ID') {
    const ok = await copyText(code)
    if (ok) {
      hapticSuccess()
      showToast?.(`${label} 복사했어요: ${code}`)
    } else {
      hapticError()
      showToast?.(`복사하지 못했어요. ${code} 를 직접 확인해 주세요.`, 'error')
    }
  }

  function toggleKeyword(chip) {
    setQuery((current) => (current.trim() === chip ? '' : chip))
  }

  return (
    <section className="pane">
      <div className="rnid-guide">
        <div className="rnid-guide-head">
          <span className="rnid-guide-tag">RNID</span>
          <strong>아파트별 RN ID 코드 조회</strong>
        </div>
        <p className="rnid-guide-foot">
          아파트·지역(동)·초성·RN ID·설치위치·OLT TID로 찾을 수 있어요. 동이나 RN ID를 누르면 RN ID가 복사돼요. ☆를 누르면 이
          기기에만 즐겨찾기로 고정돼요.
          {UPDATED_AT ? ` · ${UPDATED_AT} 기준 ${RNID_ITEMS.length}곳 · RN ID ${TOTAL_ENTRIES.toLocaleString()}개` : ''}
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
          placeholder="아파트·초성·RN ID 검색"
          aria-label="아파트·RN ID 검색"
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
        <span className="chip-label">지역 (동)</span>
        <div className="chip-row rnid-group-row">
          <button
            type="button"
            className="chip rnid-geo-chip"
            onClick={requestLocation}
            aria-busy={geoLoading}
            aria-label="현재 위치 기준 거리순으로 보기"
          >
            <GpsPinRingIcon className="rnid-geo-ico" />
            {geoLoading ? '위치 확인 중…' : '거리순'}
          </button>
          <button
            type="button"
            className={[
              'chip',
              'rnid-fav-chip',
              group === FAV_GROUP ? 'chip-active' : '',
              favorites.length ? '' : 'rnid-fav-chip-empty'
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setGroup(FAV_GROUP)}
            aria-pressed={group === FAV_GROUP}
            aria-label={`즐겨찾기 ${favorites.length}곳만 보기`}
          >
            <span aria-hidden="true">★</span> 즐겨찾기 {favorites.length}
          </button>
          {GROUPS.map((name) => (
            <button
              key={name}
              type="button"
              className={group === name ? 'chip chip-active' : 'chip'}
              onClick={() => setGroup(name)}
              aria-pressed={group === name}
            >
              {name}
              {name !== '전체' ? ` ${GROUP_COUNTS.get(name)}` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="chip-block">
        <span className="chip-label">자주 찾는 키워드</span>
        <div className="chip-row">
          {KEYWORD_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={keyword === chip ? 'chip chip-brand chip-active' : 'chip chip-brand'}
              onClick={() => toggleKeyword(chip)}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {geoLoading || geoHasFix ? (
        <div className={geoLoading && !geoHasFix ? 'rnid-geo-bar is-loading' : 'rnid-geo-bar'} role="status" aria-live="polite">
          <span className="rnid-geo-info">
            <GpsPinRingIcon className="rnid-geo-ico" />
            <span className="rnid-geo-text">
              {geoLoading && !geoHasFix
                ? '위치 확인 중…'
                : `현재 위치 기준${Number.isFinite(geo.accuracy) ? ` · 오차 약 ±${formatAccuracy(geo.accuracy)}` : ''}`}
              {geoLoading && geoHasFix ? ' · 다시 확인 중…' : ''}
            </span>
          </span>
          <div className="rnid-geo-actions">
            <button
              type="button"
              className="rnid-geo-btn"
              onClick={requestLocation}
              disabled={geoLoading}
              aria-label="현재 위치 다시 확인"
            >
              {geoLoading ? '확인 중…' : '다시 확인'}
            </button>
            <button type="button" className="rnid-geo-btn is-ghost" onClick={clearLocation} aria-label="거리순 해제">
              해제
            </button>
          </div>
        </div>
      ) : null}

      {geo.status === 'error' && geo.message ? (
        <div className="rnid-geo-error" role="alert">
          <span>{geo.message}</span>
          <button type="button" className="rnid-geo-btn" onClick={requestLocation}>
            다시 시도
          </button>
        </div>
      ) : null}

      <div className="result-head">
        <span>
          아파트 {result.list.length}곳 · RN ID {shownEntries.toLocaleString()}개
          {keyword ? <em> · “{keyword}”</em> : null}
        </span>
        {result.loose ? (
          <span className="loose">단어 일부만 맞는 결과예요</span>
        ) : group !== '전체' ? (
          <span className="loose">{group === FAV_GROUP ? '★ 즐겨찾기' : group}</span>
        ) : null}
      </div>

      {visible.length ? (
        <>
          <div className="rnid-list">
            {visible.map(({ item, entries, filtered }) => (
              <RnidCard
                key={item.id}
                item={item}
                entries={entries}
                filtered={filtered}
                tokens={tokens}
                onCopy={handleCopy}
                isFavorite={favoriteSet.has(item.id)}
                onToggleFavorite={toggleFavorite}
                distance={distanceById ? distanceById.get(item.id) : undefined}
              />
            ))}
          </div>
          {restCount > 0 ? (
            <button type="button" className="btn btn-ghost btn-wide" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
              {restCount}곳 더 보기
            </button>
          ) : null}
        </>
      ) : group === FAV_GROUP && !favoriteSet.size ? (
        <div className="rnid-empty">
          <div className="rnid-empty-icon rnid-empty-star" aria-hidden="true">
            ☆
          </div>
          <p className="rnid-empty-title">아직 즐겨찾기한 단지가 없어요.</p>
          <p className="small">자주 가는 단지의 ☆를 눌러 추가해 보세요.</p>
          {suggestions.length ? <RnidSuggest suggestions={suggestions} onPick={applySuggestion} /> : null}
          <button type="button" className="btn btn-ghost" onClick={() => setGroup('전체')}>
            전체 단지 보기
          </button>
        </div>
      ) : (
        <div className="rnid-empty">
          <div className="rnid-empty-icon">
            <RnidIcon />
          </div>
          <p className="rnid-empty-title">“{keyword}”에 맞는 RNID 자료가 없어요.</p>
          <p className="small">
            아파트 이름 일부나 초성(ㅎㅁㅅ, ㅇㅇㅍㅋ), RN ID 코드로 다시 검색해 보세요.
          </p>
          {suggestions.length ? <RnidSuggest suggestions={suggestions} onPick={applySuggestion} /> : null}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery('')
              if (group !== FAV_GROUP) setGroup('전체')
            }}
          >
            검색 초기화
          </button>
        </div>
      )}
    </section>
  )
}
