import { useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { MIN_PASSWORD_LENGTH, isValidPassword, translateAuthError } from './authUtils'

/**
 * 내 정보 시트 안의 '비밀번호 변경' 영역.
 * - 버튼을 누르면 새 비밀번호·새 비밀번호 확인 입력칸이 펼쳐집니다.
 * - 검증(빈값·6자 미만·확인 불일치)을 통과하면 supabase.auth.updateUser 로 비밀번호를 바꿉니다.
 *   (추가 DB 테이블·SQL 없이 Supabase Auth 계정 비밀번호만 바꿉니다.)
 * - 성공하면 입력값을 비우고 성공 안내를 보여 줍니다. 시트가 닫히면 이 컴포넌트가 사라져
 *   다음에 열 때는 접힌 상태로 새로 시작합니다.
 */
export default function PasswordChangeForm() {
  const [open, setOpen] = useState(false)
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const resetFields = () => {
    setNewPw('')
    setConfirmPw('')
    setShowPw(false)
    setBusy(false)
    setError('')
    setDone('')
  }

  const toggleOpen = () => {
    if (busy) return
    resetFields()
    setOpen((value) => !value)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setDone('')
    if (!newPw) {
      setError('새 비밀번호를 입력해 주세요.')
      return
    }
    if (!isValidPassword(newPw)) {
      setError(`비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상으로 정해 주세요.`)
      return
    }
    if (!confirmPw) {
      setError('새 비밀번호 확인을 입력해 주세요.')
      return
    }
    if (newPw !== confirmPw) {
      setError('새 비밀번호가 서로 같지 않아요. 다시 확인해 주세요.')
      return
    }
    if (!isSupabaseConfigured) {
      setError('지금은 데모 모드라 비밀번호를 바꿀 수 없어요.')
      return
    }
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPw })
      if (updateError) {
        setError(translateAuthError(updateError.message, 'password'))
        return
      }
      setNewPw('')
      setConfirmPw('')
      setShowPw(false)
      setDone('비밀번호가 변경됐어요. 다음 로그인부터 새 비밀번호를 사용해 주세요.')
    } catch (caught) {
      setError(translateAuthError(caught?.message, 'password'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={open ? 'account-pw is-open' : 'account-pw'}>
      <button
        type="button"
        className="account-pw-toggle"
        aria-expanded={open}
        aria-controls={open ? 'account-pw-form' : undefined}
        onClick={toggleOpen}
      >
        <span>비밀번호 변경</span>
        <span className="account-pw-toggle-state" aria-hidden="true">
          {open ? '접기' : '변경하기'}
        </span>
      </button>

      {open ? (
        <form
          id="account-pw-form"
          className="account-pw-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <label className="field">
            <span>새 비밀번호</span>
            <input
              type={showPw ? 'text' : 'password'}
              value={newPw}
              onChange={(event) => setNewPw(event.target.value)}
              placeholder={`새 비밀번호 · ${MIN_PASSWORD_LENGTH}자 이상`}
              aria-label="새 비밀번호"
              autoComplete="new-password"
              enterKeyHint="next"
              spellCheck="false"
              autoCapitalize="off"
              autoCorrect="off"
              disabled={busy}
              required
            />
          </label>
          <label className="field">
            <span>새 비밀번호 확인</span>
            <input
              type={showPw ? 'text' : 'password'}
              value={confirmPw}
              onChange={(event) => setConfirmPw(event.target.value)}
              placeholder="새 비밀번호 확인"
              aria-label="새 비밀번호 확인"
              autoComplete="new-password"
              enterKeyHint="done"
              spellCheck="false"
              autoCapitalize="off"
              autoCorrect="off"
              disabled={busy}
              required
            />
          </label>
          <label className="account-pw-show">
            <input
              type="checkbox"
              checked={showPw}
              onChange={(event) => setShowPw(event.target.checked)}
              disabled={busy}
            />
            <span>비밀번호 보기</span>
          </label>

          {error ? (
            <p className="auth-error account-pw-msg" role="alert">
              {error}
            </p>
          ) : null}
          {done ? (
            <p className="auth-note auth-note-info account-pw-msg account-pw-done" role="status">
              {done}
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary account-pw-submit" disabled={busy}>
            {busy ? '변경 중…' : '변경하기'}
          </button>
        </form>
      ) : null}
    </div>
  )
}
