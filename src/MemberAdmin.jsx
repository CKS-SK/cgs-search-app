import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured, MEMBER_PROFILES_TABLE, isMissingTableError } from './supabaseClient'
import membersSql from '../supabase/members.sql?raw'
import { formatDate } from './itemUtils'
import { statusLabel } from './authUtils'
import { hapticTap } from './haptic'

/**
 * 관리자 전용 — 회원 관리(가입 승인) 화면.
 *
 * - `user_profiles` 표의 회원을 상태별로 보고 승인·거절·정지·복구·삭제합니다.
 * - 읽기·수정·삭제는 관리자만 가능하고 RLS(public.is_admin())로 막혀 있습니다.
 * - 표가 아직 없으면(PostgREST PGRST205 / PostgreSQL 42P01) 오류 대신
 *   "SQL 복사" 설정 안내 카드를 보여 줍니다.
 */

const FILTERS = [
  { id: 'all', label: '전체' },
  { id: 'pending', label: '대기' },
  { id: 'approved', label: '승인' },
  { id: 'other', label: '거절·정지' }
]

const ROW_LIMIT = 1000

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

export default function MemberAdmin({ session, showToast, onPendingCountChange }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [missing, setMissing] = useState(false)
  const [filter, setFilter] = useState('all')
  const [busyId, setBusyId] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)

  const myId = session?.user?.id || ''
  const adminEmail = session?.user?.email || ''

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      setRows([])
      setMissing(false)
      setError('지금은 데모 모드라 회원 정보를 불러오지 않아요.')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: loadError } = await supabase
      .from(MEMBER_PROFILES_TABLE)
      .select('id, emp_id, name, status, role, created_at, updated_at, approved_at, approved_by')
      .order('created_at', { ascending: false })
      .limit(ROW_LIMIT)
    if (loadError) {
      if (isMissingTableError(loadError)) {
        setMissing(true)
        setRows([])
        onPendingCountChange?.(0)
      } else {
        setMissing(false)
        setError(loadError.message || '회원 정보를 불러오지 못했어요.')
      }
      setLoading(false)
      return
    }
    const list = Array.isArray(data) ? data : []
    setRows(list)
    setMissing(false)
    setError('')
    setUpdatedAt(new Date())
    setLoading(false)
    onPendingCountChange?.(list.filter((row) => row.status === 'pending').length)
  }, [onPendingCountChange])

  useEffect(() => {
    load()
  }, [load])

  const counts = useMemo(() => {
    const result = { all: rows.length, pending: 0, approved: 0, other: 0 }
    rows.forEach((row) => {
      if (row.status === 'pending') result.pending += 1
      else if (row.status === 'approved') result.approved += 1
      else result.other += 1
    })
    return result
  }, [rows])

  const filtered = useMemo(() => {
    if (filter === 'all') return rows
    if (filter === 'pending') return rows.filter((row) => row.status === 'pending')
    if (filter === 'approved') return rows.filter((row) => row.status === 'approved')
    return rows.filter((row) => row.status === 'rejected' || row.status === 'suspended')
  }, [rows, filter])

  async function handleCopySql() {
    const copied = await copyText(membersSql)
    if (copied) {
      showToast?.('SQL을 복사했어요. Supabase SQL Editor에 붙여넣고 Run 한 번만 눌러 주세요.')
    } else {
      showToast?.('복사하지 못했어요. “SQL 보기”를 열어 직접 복사해 주세요.', 'error')
    }
  }

  async function changeStatus(row, status) {
    hapticTap()
    if (!isSupabaseConfigured || !supabase) return
    if (row.id === myId && status !== 'approved') {
      showToast?.('본인 계정은 정지하거나 거절할 수 없어요.', 'error')
      return
    }
    setBusyId(row.id)
    try {
      const patch = { status }
      if (status === 'approved') {
        // 정지됐던 회원을 복구할 때는 원래 승인 정보(자동승인 포함)를 그대로 유지합니다.
        patch.approved_at = row.approved_at || new Date().toISOString()
        patch.approved_by = row.approved_by || adminEmail || null
      }
      const { error: updateError } = await supabase
        .from(MEMBER_PROFILES_TABLE)
        .update(patch)
        .eq('id', row.id)
      if (updateError) throw updateError
      const message =
        status === 'approved'
          ? row.status === 'suspended'
            ? `${row.name}(${row.emp_id}) 회원을 복구했어요.`
            : `${row.name}(${row.emp_id}) 회원을 승인했어요.`
          : status === 'rejected'
            ? `${row.name}(${row.emp_id}) 회원을 거절했어요.`
            : status === 'suspended'
              ? `${row.name}(${row.emp_id}) 회원을 정지했어요.`
              : `${row.name}(${row.emp_id}) 회원 상태를 바꿨어요.`
      showToast?.(message)
      await load()
    } catch (changeError) {
      showToast?.(changeError?.message || '회원 상태를 바꾸지 못했어요.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function removeMember(row) {
    hapticTap()
    if (!isSupabaseConfigured || !supabase) return
    if (row.id === myId) {
      showToast?.('본인 계정은 삭제할 수 없어요.', 'error')
      return
    }
    const ok = window.confirm(
      `${row.name}(${row.emp_id}) 회원 정보를 삭제할까요?\n\n` +
        '삭제하면 회원 목록에서 없어지고 앱을 쓸 수 없어요. 되돌릴 수 없어요.\n' +
        '같은 사번으로 다시 가입 신청하려면 Supabase > Authentication > Users에서 계정도 지워 주세요.'
    )
    if (!ok) return
    setBusyId(row.id)
    try {
      const { error: deleteError } = await supabase
        .from(MEMBER_PROFILES_TABLE)
        .delete()
        .eq('id', row.id)
      if (deleteError) throw deleteError
      showToast?.(`${row.name}(${row.emp_id}) 회원을 삭제했어요.`)
      await load()
    } catch (deleteError) {
      showToast?.(deleteError?.message || '회원을 삭제하지 못했어요.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (missing) {
    return (
      <div className="members-wrap">
        <div className="stats-missing" role="status">
          <span className="stats-missing-badge">user_profiles</span>
          <p className="stats-missing-title">
            아직 Supabase에 <code>user_profiles</code> 회원 승인 표가 만들어지지 않았어요.
          </p>
          <p className="small">
            아래 SQL을 Supabase SQL Editor에서 한 번만 실행하면 회원 승인 기능이 바로 켜져요. 그 전까지
            지금 로그인한 관리자는 평소처럼 앱을 쓸 수 있어요.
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
            <pre className="stats-sql">{membersSql}</pre>
          </details>
        </div>
      </div>
    )
  }

  return (
    <div className="members-wrap">
      <div className="members-summary" role="group" aria-label="회원 현황">
        <div className={counts.pending ? 'member-sum-card warn' : 'member-sum-card'}>
          <span className="member-sum-label">대기</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="member-sum-card">
          <span className="member-sum-label">승인</span>
          <strong>{counts.approved}</strong>
        </div>
        <div className="member-sum-card">
          <span className="member-sum-label">거절·정지</span>
          <strong>{counts.other}</strong>
        </div>
      </div>

      <div className="members-toolbar">
        <div className="members-filters" role="group" aria-label="상태 필터">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filter === item.id ? 'members-filter active' : 'members-filter'}
              onClick={() => {
                if (filter === item.id) return
                hapticTap()
                setFilter(item.id)
              }}
              aria-pressed={filter === item.id}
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
        <p className="members-updated small">
          {`${String(updatedAt.getHours()).padStart(2, '0')}:${String(updatedAt.getMinutes()).padStart(
            2,
            '0'
          )}:${String(updatedAt.getSeconds()).padStart(2, '0')}`}{' '}
          기준 · 최근 {ROW_LIMIT.toLocaleString()}명까지 표시
        </p>
      ) : null}

      {error ? (
        <div className="notice notice-error" role="alert">
          <p>회원 정보를 불러오지 못했어요.</p>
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
      ) : filtered.length ? (
        <ul className="member-list">
          {filtered.map((row) => {
            const isSelf = row.id === myId
            const busy = busyId === row.id
            return (
              <li key={row.id} className="member-card">
                <div className="member-card-top">
                  <div className="member-card-main">
                    <div className="member-card-title">
                      <span className="member-name">{row.name}</span>
                      {row.role === 'admin' ? <span className="member-badge role">관리자</span> : null}
                      {row.approved_by === 'auto(110)' ? (
                        <span className="member-badge auto">자동승인</span>
                      ) : null}
                      {isSelf ? <span className="member-badge me">나</span> : null}
                    </div>
                    <p className="member-empid">
                      아이디(사번) <strong>{row.emp_id}</strong>
                    </p>
                    <p className="small">
                      가입 {formatDate(row.created_at)}
                      {row.approved_at ? ` · 승인 ${formatDate(row.approved_at)}` : ''}
                    </p>
                  </div>
                  <span className={`member-badge status-${row.status}`}>{statusLabel(row.status)}</span>
                </div>

                <div className="member-actions">
                  {row.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary member-btn"
                        onClick={() => changeStatus(row, 'approved')}
                        disabled={busy}
                      >
                        {busy ? '처리 중…' : '승인'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost member-btn"
                        onClick={() => changeStatus(row, 'rejected')}
                        disabled={busy}
                      >
                        거절
                      </button>
                    </>
                  ) : null}

                  {row.status === 'approved' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-ghost member-btn"
                        onClick={() => changeStatus(row, 'suspended')}
                        disabled={busy || isSelf}
                        title={isSelf ? '본인 계정은 정지할 수 없어요' : undefined}
                      >
                        정지
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost member-btn danger"
                        onClick={() => removeMember(row)}
                        disabled={busy || isSelf}
                        title={isSelf ? '본인 계정은 삭제할 수 없어요' : undefined}
                      >
                        삭제
                      </button>
                    </>
                  ) : null}

                  {row.status === 'rejected' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary member-btn"
                        onClick={() => changeStatus(row, 'approved')}
                        disabled={busy}
                      >
                        승인
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost member-btn danger"
                        onClick={() => removeMember(row)}
                        disabled={busy}
                      >
                        삭제
                      </button>
                    </>
                  ) : null}

                  {row.status === 'suspended' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary member-btn"
                        onClick={() => changeStatus(row, 'approved')}
                        disabled={busy}
                      >
                        복구
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost member-btn danger"
                        onClick={() => removeMember(row)}
                        disabled={busy || isSelf}
                      >
                        삭제
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      ) : !loading && !error ? (
        <div className="members-empty">
          {rows.length
            ? filter === 'pending'
              ? '승인 대기 중인 회원이 없어요.'
              : filter === 'approved'
                ? '승인된 회원이 없어요.'
                : filter === 'other'
                  ? '거절·정지된 회원이 없어요.'
                  : '회원이 없어요.'
            : '아직 가입 신청한 회원이 없어요. 회원이 가입 신청하면 여기에 나타나요.'}
        </div>
      ) : null}
    </div>
  )
}
