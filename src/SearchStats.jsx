import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured, SEARCH_LOGS_TABLE } from './supabaseClient'
import searchLogsSql from '../supabase/search_logs.sql?raw'

/**
 * 관리자 전용 — 검색어 통계 화면.
 *
 * - `search_logs` 표에는 검색어·탭·결과 수·시각만 익명으로 쌓입니다.
 * - 읽기·비우기는 로그인한 관리자(authenticated)만 RLS 정책으로 가능합니다.
 * - 표가 아직 없을 때(PostgREST PGRST205 / PostgreSQL 42P01)는 오류 화면 대신
 *   "SQL 복사" 안내 카드를 보여 줍니다.
 */

const TAB_LABELS = {
  search: '검색',
  remote: '리모컨',
  rnid: 'RNID',
  policy: '정책',
  branch: '지점',
  contact: '연락처'
}

const PERIODS = [
  { id: 'today', label: '오늘' },
  { id: '7d', label: '최근 7일' },
  { id: 'all', label: '전체' }
]

const ROW_LIMIT = 1000
const TOP_LIMIT = 15
const RECENT_LIMIT = 30

/** 비교용 정규화: 앞뒤 공백 제거, 연속 공백 하나로, 소문자 */
export function normalizeQueryText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

/** 기간의 시작 시각(기기 로컬 시간 기준). '전체'는 null */
export function periodStart(period, now = new Date()) {
  if (period === 'all') return null
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (period === '7d') start.setDate(start.getDate() - 6)
  return start.toISOString()
}

function isMissingTableError(error) {
  if (!error) return false
  const code = String(error.code || '')
  const message = String(error.message || '')
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /could not find the table|relation .*does not exist/i.test(message)
  )
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** ISO 시각 → "MM/DD HH:mm" (기기 로컬 시간) */
function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function formatClock(date) {
  if (!date) return ''
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

/**
 * 기간 안의 기록(최신순 배열)을 인기 검색어·결과 0건 검색어·최근 검색으로 묶습니다.
 * - 인기 검색어: 검색어 × 탭 기준 횟수 순
 * - 결과 0건 검색어: result_count === 0 인 기록이 있는 검색어 (자료 추가 후보)
 */
export function buildSearchStats(rows) {
  const list = Array.isArray(rows) ? rows : []
  const querySet = new Set()
  const groups = new Map()
  let zeroRows = 0

  list.forEach((row) => {
    const normalized = normalizeQueryText(row?.query)
    if (!normalized) return
    const count = Math.max(0, Math.round(Number(row?.result_count) || 0))
    const tab = TAB_LABELS[row?.tab] ? row.tab : 'search'
    querySet.add(normalized)
    if (count === 0) zeroRows += 1
    const key = `${tab}::${normalized}`
    let group = groups.get(key)
    if (!group) {
      group = { key, tab, query: String(row.query).trim(), count: 0, zeroCount: 0, results: [] }
      groups.set(key, group)
    }
    group.count += 1
    if (count === 0) group.zeroCount += 1
    // 최신순으로 최대 8개의 결과 수만 남겨 누르면 보여 줍니다.
    if (group.results.length < 8) group.results.push(count)
  })

  const all = Array.from(groups.values())
  const popular = [...all]
    .sort((a, b) => b.count - a.count || a.query.localeCompare(b.query, 'ko'))
    .slice(0, TOP_LIMIT)

  const zeroQueries = all
    .filter((group) => group.zeroCount > 0)
    .sort(
      (a, b) => b.zeroCount - a.zeroCount || b.count - a.count || a.query.localeCompare(b.query, 'ko')
    )
    .slice(0, TOP_LIMIT)

  return {
    total: list.length,
    kindCount: querySet.size,
    zeroRows,
    popular,
    zeroQueries,
    recent: list.slice(0, RECENT_LIMIT)
  }
}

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

export default function SearchStats({ showToast }) {
  const [period, setPeriod] = useState('7d')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [missing, setMissing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [expandedKey, setExpandedKey] = useState('')
  const [clearing, setClearing] = useState(false)
  const [truncated, setTruncated] = useState(false)

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      setRows([])
      setMissing(false)
      setError('지금은 데모 모드라 검색어 통계를 불러오지 않아요.')
      return
    }
    setLoading(true)
    setError('')
    let request = supabase
      .from(SEARCH_LOGS_TABLE)
      .select('id, query, tab, result_count, created_at')
      .order('created_at', { ascending: false })
      .limit(ROW_LIMIT)
    const start = periodStart(period)
    if (start) request = request.gte('created_at', start)
    const { data, error: loadError } = await request
    if (loadError) {
      if (isMissingTableError(loadError)) {
        setMissing(true)
        setRows([])
        setTruncated(false)
      } else {
        setMissing(false)
        setError(loadError.message || '검색어 통계를 불러오지 못했어요.')
      }
      setLoading(false)
      return
    }
    const list = Array.isArray(data) ? data : []
    setRows(list)
    setTruncated(list.length >= ROW_LIMIT)
    setMissing(false)
    setError('')
    setUpdatedAt(new Date())
    setLoading(false)
  }, [period])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => buildSearchStats(rows), [rows])

  async function handleCopySql() {
    const copied = await copyText(searchLogsSql)
    if (copied) {
      showToast?.('SQL을 복사했어요. Supabase SQL Editor에 붙여넣고 Run 한 번만 눌러 주세요.')
    } else {
      showToast?.('복사하지 못했어요. “SQL 보기”를 열어 직접 복사해 주세요.', 'error')
    }
  }

  async function handleClear() {
    if (!isSupabaseConfigured || !supabase) return
    if (!window.confirm('검색어 기록을 모두 비울까요?\n비운 기록은 되돌릴 수 없어요.')) return
    setClearing(true)
    try {
      const { error: deleteError } = await supabase.from(SEARCH_LOGS_TABLE).delete().gte('id', 0)
      if (deleteError) {
        if (isMissingTableError(deleteError)) setMissing(true)
        else showToast?.(deleteError.message || '기록을 비우지 못했어요.', 'error')
        return
      }
      setRows([])
      setExpandedKey('')
      showToast?.('검색어 기록을 모두 비웠어요.')
      await load()
    } catch (clearError) {
      showToast?.(clearError?.message || '기록을 비우지 못했어요.', 'error')
    } finally {
      setClearing(false)
    }
  }

  if (missing) {
    return (
      <div className="stats-wrap">
        <div className="stats-missing" role="status">
          <span className="stats-missing-badge">search_logs</span>
          <p className="stats-missing-title">
            아직 Supabase에 <code>search_logs</code> 기록표가 만들어지지 않았어요.
          </p>
          <p className="small">
            아래 SQL을 Supabase SQL Editor에서 한 번만 실행하면 검색어 통계가 바로 켜져요.
            그 전까지 앱은 평소처럼 동작하고, 검색어는 어디에도 저장되지 않아요.
          </p>
          <div className="stats-missing-actions">
            <button type="button" className="btn btn-primary" onClick={handleCopySql}>
              SQL 복사
            </button>
            <button type="button" className="btn btn-ghost" onClick={load} disabled={loading}>
              {loading ? '새로고침 중…' : '새로고침'}
            </button>
          </div>
          <details className="stats-sql-details">
            <summary>SQL 보기</summary>
            <pre className="stats-sql">{searchLogsSql}</pre>
          </details>
        </div>
      </div>
    )
  }

  return (
    <div className="stats-wrap">
      <div className="stats-toolbar">
        <div className="stats-periods" role="group" aria-label="기간 선택">
          {PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={period === item.id ? 'stats-period active' : 'stats-period'}
              onClick={() => setPeriod(item.id)}
              aria-pressed={period === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost stats-refresh" onClick={load} disabled={loading}>
          {loading ? '불러오는 중…' : '새로고침'}
        </button>
      </div>

      {updatedAt ? (
        <p className="stats-updated small">
          {formatClock(updatedAt)} 기준 · 최근 {ROW_LIMIT.toLocaleString()}건까지 집계
          {truncated ? ' (가득 참)' : ''}
        </p>
      ) : null}

      {error ? (
        <div className="notice notice-error" role="alert">
          <p>검색어 통계를 불러오지 못했어요.</p>
          <p className="small">{error}</p>
          <button type="button" className="btn btn-ghost" onClick={load}>
            다시 시도
          </button>
        </div>
      ) : null}

      {loading && !rows.length && !error ? (
        <div className="skeleton-list">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <>
          <div className="stats-summary">
            <div className="stats-card">
              <span className="stats-card-label">총 검색</span>
              <strong className="stats-card-value">{stats.total.toLocaleString()}</strong>
              <span className="stats-card-unit">건</span>
            </div>
            <div className="stats-card">
              <span className="stats-card-label">검색어 종류</span>
              <strong className="stats-card-value">{stats.kindCount.toLocaleString()}</strong>
              <span className="stats-card-unit">개</span>
            </div>
            <div className={stats.zeroRows ? 'stats-card stats-card-warn' : 'stats-card'}>
              <span className="stats-card-label">결과 0건</span>
              <strong className="stats-card-value">{stats.zeroRows.toLocaleString()}</strong>
              <span className="stats-card-unit">건</span>
            </div>
          </div>

          {!loading && !stats.total && !error ? (
            <div className="stats-empty">
              <p className="stats-empty-title">이 기간에 기록된 검색어가 없어요.</p>
              <p className="small">앱에서 검색어를 입력하면 결과 수와 함께 여기에 쌓여요.</p>
            </div>
          ) : null}

          {stats.popular.length ? (
            <section className="stats-panel">
              <div className="stats-panel-head">
                <h3>인기 검색어 TOP {TOP_LIMIT}</h3>
                <span className="small">누르면 결과 수</span>
              </div>
              <ol className="stats-rank-list">
                {stats.popular.map((entry, index) => {
                  const open = expandedKey === entry.key
                  const average = entry.results.length
                    ? entry.results.reduce((sum, value) => sum + value, 0) / entry.results.length
                    : 0
                  return (
                    <li key={entry.key}>
                      <button
                        type="button"
                        className={open ? 'stats-rank-row open' : 'stats-rank-row'}
                        onClick={() => setExpandedKey(open ? '' : entry.key)}
                        aria-expanded={open}
                      >
                        <span className={index < 3 ? 'stats-rank-no top' : 'stats-rank-no'}>
                          {index + 1}
                        </span>
                        <span className="stats-rank-query">{entry.query}</span>
                        <span className={`stats-tab-badge tab-${entry.tab}`}>
                          {TAB_LABELS[entry.tab]}
                        </span>
                        <span className="stats-rank-count">{entry.count}회</span>
                      </button>
                      {open ? (
                        <p className="stats-rank-detail">
                          결과 수(최근순): {entry.results.map((value) => `${value}건`).join(' · ')}
                          {entry.results.length ? ` · 평균 ${average.toFixed(1)}건` : ''}
                        </p>
                      ) : null}
                    </li>
                  )
                })}
              </ol>
            </section>
          ) : null}

          <section className="stats-panel">
            <div className="stats-panel-head">
              <h3>
                결과 0건 검색어 <span className="stats-panel-sub">자료 추가 후보</span>
              </h3>
            </div>
            {stats.zeroQueries.length ? (
              <ul className="stats-zero-list">
                {stats.zeroQueries.map((entry) => (
                  <li key={entry.key} className="stats-zero-row">
                    <span className="stats-zero-query">{entry.query}</span>
                    <span className={`stats-tab-badge tab-${entry.tab}`}>{TAB_LABELS[entry.tab]}</span>
                    <span className="stats-zero-count">{entry.zeroCount}회</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="stats-panel-empty small">결과 0건으로 기록된 검색어가 없어요.</p>
            )}
          </section>

          <section className="stats-panel">
            <div className="stats-panel-head">
              <h3>최근 검색 {RECENT_LIMIT}건</h3>
            </div>
            {stats.recent.length ? (
              <ul className="stats-recent-list">
                {stats.recent.map((row, index) => {
                  const count = Math.max(0, Math.round(Number(row.result_count) || 0))
                  const tab = TAB_LABELS[row.tab] ? row.tab : 'search'
                  return (
                    <li key={row.id ?? `${row.created_at}-${index}`} className="stats-recent-row">
                      <span className="stats-recent-time">{formatDateTime(row.created_at)}</span>
                      <span className={`stats-tab-badge tab-${tab}`}>{TAB_LABELS[tab]}</span>
                      <span className="stats-recent-query">{String(row.query || '').trim()}</span>
                      <span className={count === 0 ? 'stats-result-badge zero' : 'stats-result-badge'}>
                        {count}건
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="stats-panel-empty small">기록된 검색어가 없어요.</p>
            )}
          </section>

          <div className="stats-foot">
            <button
              type="button"
              className="btn stats-clear-btn"
              onClick={handleClear}
              disabled={clearing || loading || !stats.total}
            >
              {clearing ? '비우는 중…' : '전체 기록 비우기'}
            </button>
            <p className="small">
              검색어·탭·결과 수·시각만 익명으로 저장돼요. 이름·전화번호·기기 정보는 저장하지 않아요.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
