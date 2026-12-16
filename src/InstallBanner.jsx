import { useCallback, useEffect, useRef, useState } from 'react'

/* ===================================================================
   원터치 설치 배너
   - 안드로이드 Chrome / 삼성 인터넷: beforeinstallprompt 를 잡아 두었다가
     버튼 한 번으로 네이티브 설치 팝업을 띄웁니다.
   - iOS Safari / 카카오톡 등 인앱 브라우저: 한 줄 안내 + 닫기 버튼.
   - 이미 앱처럼 실행 중(standalone, 네이티브 앱)이면 아예 표시하지 않습니다.
   =================================================================== */

const DISMISS_KEY = 'cgs-install-banner-dismissed-at-v1'
const DISMISS_DAYS = 14
const GUIDE_DELAY_MS = 2200

function readDismissedAt() {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY)
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch (error) {
    return 0
  }
}

function isDismissed() {
  const at = readDismissedAt()
  return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000
}

function rememberDismiss() {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch (error) {
    // 저장 실패(사생활 보호 모드 등)해도 배너 자체는 닫습니다.
  }
}

/** 앱 모드(설치된 앱·홈 화면 추가·네이티브 앱)로 실행 중인지 */
function isRunningAsApp() {
  if (typeof window === 'undefined') return true
  if (window.Capacitor?.isNativePlatform?.()) return true
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true
  if (window.matchMedia?.('(display-mode: fullscreen)').matches) return true
  if (window.matchMedia?.('(display-mode: minimal-ui)').matches) return true
  if (window.navigator.standalone === true) return true
  return false
}

function readEnvironment() {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent || ''
  const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Line\/|NAVER\(inapp|DaumApps|everytimeApp|BAND\//i.test(ua)
  const ios =
    /iPad|iPhone|iPod/.test(ua) || (navigator?.platform === 'MacIntel' && (navigator?.maxTouchPoints || 0) > 1)
  const android = /Android/i.test(ua)
  return { inApp, ios, android }
}

function getPromptEvent() {
  const event = typeof window === 'undefined' ? null : window.__cgsInstallPrompt
  return event && typeof event.prompt === 'function' ? event : null
}

export default function InstallBanner({ onInstalled }) {
  const [mode, setMode] = useState(null) // null | 'prompt' | 'guide'
  const [busy, setBusy] = useState(false)
  const env = useRef(readEnvironment())

  useEffect(() => {
    if (isRunningAsApp()) return undefined
    if (isDismissed()) return undefined

    let alive = true
    let guideTimer = null

    const showPrompt = () => {
      if (!alive) return
      if (guideTimer) {
        clearTimeout(guideTimer)
        guideTimer = null
      }
      setMode('prompt')
    }

    const showGuide = () => {
      if (!alive) return
      setMode((current) => current || 'guide')
    }

    const handleAvailable = () => {
      if (getPromptEvent()) showPrompt()
    }

    const handleBeforeInstallPrompt = (event) => {
      // 인라인 스크립트가 없을 때를 대비한 이중 안전장치
      if (typeof event.prompt !== 'function') return
      event.preventDefault?.()
      window.__cgsInstallPrompt = event
      showPrompt()
    }

    const handleInstalled = () => {
      if (!alive) return
      rememberDismiss()
      setMode(null)
      onInstalled?.()
    }

    window.addEventListener('cgs-install-available', handleAvailable)
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('cgs-installed', handleInstalled)
    window.addEventListener('appinstalled', handleInstalled)

    if (getPromptEvent()) {
      showPrompt()
    } else {
      guideTimer = setTimeout(showGuide, GUIDE_DELAY_MS)
    }

    return () => {
      alive = false
      if (guideTimer) clearTimeout(guideTimer)
      window.removeEventListener('cgs-install-available', handleAvailable)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('cgs-installed', handleInstalled)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [onInstalled])

  const handleInstall = useCallback(async () => {
    const event = getPromptEvent()
    if (!event) {
      setMode('guide')
      return
    }
    setBusy(true)
    try {
      event.prompt()
      const choice = await (event.userChoice || event.promptResult)
      window.__cgsInstallPrompt = null
      if (choice?.outcome === 'accepted') {
        rememberDismiss()
        setMode(null)
        onInstalled?.()
      } else {
        // 한 번 취소하면 같은 이벤트를 다시 쓸 수 없으므로 안내 모드로 바꿉니다.
        setMode('guide')
      }
    } catch (error) {
      setMode('guide')
    } finally {
      setBusy(false)
    }
  }, [onInstalled])

  const handleClose = useCallback(() => {
    rememberDismiss()
    setMode(null)
  }, [])

  if (!mode) return null

  const guideText = env.current.inApp
    ? '카카오톡 같은 앱 안에서는 설치가 안 돼요. 오른쪽 위 메뉴에서 [다른 브라우저로 열기]를 누른 뒤 다시 시도해 주세요.'
    : env.current.ios
      ? 'Safari 아래쪽 [공유] → [홈 화면에 추가]를 누르면 앱처럼 설치돼요.'
      : env.current.android
        ? 'Chrome·삼성 인터넷으로 연 뒤 주소창 옆 [설치] 또는 메뉴 [앱 설치]를 누르면 앱처럼 설치돼요.'
        : '주소창 오른쪽 [설치] 아이콘이나 Chrome 메뉴의 [앱 설치]를 누르면 앱처럼 설치돼요.'

  return (
    <div className={`install-banner install-banner-${mode}`} role="region" aria-label="앱 설치 안내">
      <span className="install-icon" aria-hidden="true">
        📲
      </span>
      <div className="install-copy">
        <strong>{mode === 'prompt' ? '앱으로 바로 설치하기' : '앱처럼 설치해서 쓰기'}</strong>
        <p>
          {mode === 'prompt'
            ? env.current.ios || env.current.android
              ? '홈 화면에 아이콘으로 추가돼요. 주소창 없이 전체 화면으로 열려요.'
              : '앱 목록에 추가돼요. 주소창 없이 창 하나로 열려요.'
            : guideText}
        </p>
        {mode === 'prompt' ? (
          <button type="button" className="install-go" onClick={handleInstall} disabled={busy}>
            {busy ? '설치 창 여는 중…' : '한 번만 누르면 설치돼요'}
          </button>
        ) : null}
      </div>
      <button type="button" className="install-close" onClick={handleClose} aria-label="설치 안내 닫기">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  )
}
