import { useState } from 'react'
import { MIN_PASSWORD_LENGTH, normalizeEmpId, statusLabel } from './authUtils'
import { hapticTap } from './haptic'
import { BEAMS } from './SplashScreen'

const LOGO_SRC = `${import.meta.env.BASE_URL}icon.png`

/* 로그인·회원가입 화면 상단 안내 문구 (탭·상태에 따라 짧게 바뀝니다) */
const HERO_SUBTITLE = {
  login: '승인된 사번으로 로그인해 주세요',
  signup: '가입 신청 후 관리자 승인을 받아 주세요',
  status: '승인 상태를 확인해 주세요'
}

const STATUS_COPY = {
  pending: {
    emblem: '⏳',
    title: '승인 대기 중이에요',
    desc: '관리자가 승인하면 바로 이용할 수 있어요. 승인됐는지 아래 버튼으로 다시 확인해 주세요.'
  },
  rejected: {
    emblem: '🚫',
    title: '가입 신청이 거절됐어요',
    desc: '가입 신청이 거절됐어요. 자세한 내용은 관리자에게 문의해 주세요.'
  },
  suspended: {
    emblem: '⛔',
    title: '이용이 정지됐어요',
    desc: '이용이 정지된 계정이에요. 자세한 내용은 관리자에게 문의해 주세요.'
  }
}

function AuthFrame({ subtitle, children }) {
  return (
    <div className="auth-gate">
      {/* 배경 — 시네마 블랙 + 블루 방사형 글로우 + 세로 블루 스펙트럼 빛줄기 (외부 이미지 없음) */}
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg-glow" />
        <div className="auth-beams">
          {BEAMS.map((beam, index) => (
            <span
              key={index}
              className="auth-beam"
              style={{
                left: `${beam.l}%`,
                width: `${beam.w}px`,
                background: beam.c,
                opacity: beam.o,
                filter: `blur(${beam.b}px)`
              }}
            />
          ))}
        </div>
        <div className="auth-bg-focus" />
        <div className="auth-bg-vignette" />
      </div>

      <div className="auth-hero">
        <div className="auth-hero-inner">
          <div className="auth-logo-glow">
            <img src={LOGO_SRC} alt="" className="auth-logo" />
          </div>
          <div className="auth-hero-text">
            <h1>ㅊㄱㅅ 자료검색</h1>
            <p>{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="auth-body">{children}</div>
    </div>
  )
}

/**
 * 로그인·회원가입·승인 대기 화면.
 *
 * - 로그인: 아이디(사번) + 비밀번호 + 자동 로그인. 관리자는 사번 자리에 이메일을 넣으면
 *   기존 관리자 계정(vmfkznr@gmail.com)으로 그대로 로그인됩니다.
 * - 회원가입: 이름·아이디(사번)·비밀번호·비밀번호 확인 → 가입 신청(승인 대기).
 * - 로그인은 됐지만 아직 승인되지 않았으면(대기/거절/정지) 상태 화면을 보여 줍니다.
 */
export default function AuthGate({
  booting,
  session,
  profile,
  checking,
  profileError,
  missingTable,
  onSignIn,
  onSignUp,
  onRefresh,
  onSignOut
}) {
  const [tab, setTab] = useState('login') // login | signup
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // 로그인 폼
  const [loginId, setLoginId] = useState('')
  const [loginPw, setLoginPw] = useState('')
  const [remember, setRemember] = useState(true)

  // 회원가입 폼
  const [name, setName] = useState('')
  const [signupId, setSignupId] = useState('')
  const [signupPw, setSignupPw] = useState('')
  const [signupPw2, setSignupPw2] = useState('')

  function switchTab(next) {
    if (next === tab) return
    hapticTap()
    setTab(next)
    setError('')
    setNotice('')
  }

  async function handleLogin(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await onSignIn(loginId, loginPw, remember)
      setLoginPw('')
    } catch (err) {
      setError(err?.message || '로그인하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignup(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setNotice('')

    const cleanName = name.trim()
    const normalizedId = normalizeEmpId(signupId)
    if (!cleanName) {
      setError('이름을 입력해 주세요.')
      return
    }
    if (!normalizedId) {
      setError('아이디(사번)를 입력해 주세요.')
      return
    }
    if (signupPw.length < MIN_PASSWORD_LENGTH) {
      setError(`비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상으로 정해 주세요.`)
      return
    }
    if (signupPw !== signupPw2) {
      setError('비밀번호가 서로 같지 않아요. 다시 확인해 주세요.')
      return
    }

    setBusy(true)
    try {
      const result = await onSignUp({ name: cleanName, empId: normalizedId, password: signupPw })
      setSignupPw('')
      setSignupPw2('')
      if (result?.needsConfirm) {
        // 이메일 인증(Confirm email)이 켜져 있으면 세션이 바로 생기지 않습니다.
        setTab('login')
        setLoginId(normalizedId)
        setNotice(
          '가입 신청은 접수됐어요. 바로 로그인되지 않으면 Supabase에서 이메일 인증 설정(Confirm email)이 꺼져 있는지 확인해 주세요.'
        )
      }
      // result?.pending === true → 부모(App)가 승인 대기 화면으로 바꿔 줍니다.
    } catch (err) {
      setError(err?.message || '가입 신청하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  const signedIn = Boolean(session)
  const loading = booting || (signedIn && checking && !profile)
  const subtitle = signedIn
    ? HERO_SUBTITLE.status
    : tab === 'signup'
      ? HERO_SUBTITLE.signup
      : HERO_SUBTITLE.login

  if (loading) {
    return (
      <AuthFrame subtitle={subtitle}>
        <div className="auth-loading" role="status">
          <span className="auth-spinner" aria-hidden="true" />
          <p>{booting ? '불러오는 중…' : '승인 상태를 확인하는 중…'}</p>
        </div>
      </AuthFrame>
    )
  }

  if (signedIn) {
    const status = profile?.status || 'pending'
    const copy = STATUS_COPY[status] || STATUS_COPY.pending
    const meta = session?.user?.user_metadata || {}
    const displayName = profile?.name || meta.name || ''
    const empId =
      profile?.emp_id || meta.emp_id || String(session?.user?.email || '').split('@')[0] || ''
    const noProfileSetup = !profile && missingTable

    return (
      <AuthFrame subtitle={subtitle}>
        <div className="login-card auth-card auth-status-card">
          <div className={`auth-status-emblem status-${status}`} aria-hidden="true">
            {copy.emblem}
          </div>
          <span className={`member-badge status-${status}`}>{statusLabel(status)}</span>
          <div className="auth-status-text">
            <h2>{noProfileSetup ? '승인 정보를 확인할 수 없어요' : copy.title}</h2>
            <p className="small">
              {noProfileSetup
                ? '아직 회원 승인 설정이 끝나지 않았어요. 관리자가 설정을 마치면 다시 확인해 주세요.'
                : copy.desc}
            </p>
          </div>

          <dl className="auth-status-info">
            <div className="auth-info-row">
              <dt>이름</dt>
              <dd>{displayName || '-'}</dd>
            </div>
            <div className="auth-info-row">
              <dt>아이디 (사번)</dt>
              <dd>{empId || '-'}</dd>
            </div>
            <div className="auth-info-row">
              <dt>상태</dt>
              <dd>{statusLabel(status)}</dd>
            </div>
          </dl>

          {missingTable ? (
            <p className="auth-note auth-note-warn">
              회원 승인 정보를 아직 불러오지 못했어요. 관리자가 설정을 마치면 다시 확인해 주세요.
            </p>
          ) : null}
          {profileError ? (
            <p className="auth-note auth-note-error" role="alert">
              {profileError}
            </p>
          ) : null}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              hapticTap()
              onRefresh()
            }}
            disabled={checking}
          >
            {checking ? '확인 중…' : '승인 상태 다시 확인'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => onSignOut()} disabled={checking}>
            로그아웃
          </button>
        </div>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame subtitle={subtitle}>
      <div className="login-card auth-card">
        <div className="auth-tabs" role="tablist" aria-label="로그인 또는 회원가입">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={tab === 'login' ? 'auth-tab active' : 'auth-tab'}
            onClick={() => switchTab('login')}
          >
            로그인
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            className={tab === 'signup' ? 'auth-tab active' : 'auth-tab'}
            onClick={() => switchTab('signup')}
          >
            회원가입
          </button>
        </div>

        {notice ? (
          <p className="auth-note auth-note-info" role="status">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        {tab === 'login' ? (
          <form className="stack auth-form" onSubmit={handleLogin} noValidate>
            <label className="field">
              <span>아이디 (사번)</span>
              <input
                type="text"
                value={loginId}
                onChange={(event) => setLoginId(event.target.value)}
                placeholder="아이디 (사번) · 관리자는 이메일"
                autoComplete="username"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck="false"
                enterKeyHint="next"
                required
              />
            </label>
            <label className="field">
              <span>비밀번호</span>
              <input
                type="password"
                value={loginPw}
                onChange={(event) => setLoginPw(event.target.value)}
                placeholder="비밀번호"
                autoComplete="current-password"
                enterKeyHint="go"
                required
              />
            </label>
            <label className="remember-row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span className="remember-label">
                자동 로그인
                <span className="remember-hint">끄면 브라우저를 닫을 때 로그아웃돼요</span>
              </span>
            </label>
            <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
              {busy ? '로그인 중…' : '로그인'}
            </button>
            {/* v56 — 로그인 화면에만 표시(회원가입 탭에는 같은 안내가 있어 넣지 않음) */}
            <p className="auth-join-hint">회원가입 후 이용 가능합니다.</p>
          </form>
        ) : (
          <form className="stack auth-form" onSubmit={handleSignup} noValidate>
            <label className="field">
              <span>이름</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="이름"
                autoComplete="name"
                maxLength={30}
                enterKeyHint="next"
                required
              />
            </label>
            <label className="field">
              <span>아이디 (사번)</span>
              <input
                type="text"
                value={signupId}
                onChange={(event) => setSignupId(event.target.value)}
                placeholder="아이디 (사번) · 영문·숫자"
                autoComplete="username"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck="false"
                maxLength={40}
                enterKeyHint="next"
                required
              />
            </label>
            <label className="field">
              <span>비밀번호</span>
              <input
                type="password"
                value={signupPw}
                onChange={(event) => setSignupPw(event.target.value)}
                placeholder={`비밀번호 · ${MIN_PASSWORD_LENGTH}자 이상`}
                autoComplete="new-password"
                enterKeyHint="next"
                required
              />
            </label>
            <label className="field">
              <span>비밀번호 확인</span>
              <input
                type="password"
                value={signupPw2}
                onChange={(event) => setSignupPw2(event.target.value)}
                placeholder="비밀번호 확인"
                autoComplete="new-password"
                enterKeyHint="done"
                required
              />
            </label>
            <p className="auth-help">가입 신청 후 관리자가 승인하면 로그인할 수 있어요.</p>
            <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
              {busy ? '신청 중…' : '가입 신청'}
            </button>
          </form>
        )}
      </div>
    </AuthFrame>
  )
}
