import { useEffect, useRef, useState } from 'react'

/* ===================================================================
   시작화면 — 넷플릭스 인트로 스타일 · 1안 「블루 스펙트럼」
   - 시네마 블랙(#02040a) + 중앙 딥·아이스블루 라디얼 글로우
   - 세로 블루 스펙트럼 빛줄기 리본(개별 div + blur, 이미지·라이브러리 0B)
   - 0.55s 로고 점등 → 0.25~1.15s 로고 줌인 + 빛줄기 좌우 확산 → 1.05~1.35s 페이드아웃 후 제거
   - 탭/클릭하면 즉시 닫힘, prefers-reduced-motion 이면 0.35s 페이드만
   - sessionStorage 로 같은 세션(앱 처음 열 때) 1회만 재생, ?splash=1 이면 항상 재생
   =================================================================== */

export const SPLASH_SEEN_KEY = 'cgs_splash_seen_v1'
const REDUCE_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** 세로 블루 스펙트럼 빛줄기 — l: 가로 위치(%), w: 폭(px), c: 색, o: 투명도, b: blur(px) */
const BEAMS = [
  { l: 5.9, w: 34, c: '#1e3a8a', o: 0.72, b: 10 },
  { l: 3.59, w: 4, c: '#60a5fa', o: 0.4, b: 2 },
  { l: 8.46, w: 3, c: '#60a5fa', o: 0.3, b: 2 },
  { l: 9.74, w: 7, c: '#93c5fd', o: 0.26, b: 3 },
  { l: 15.9, w: 10, c: '#2563eb', o: 0.36, b: 5 },
  { l: 18.46, w: 6, c: '#0ea5e9', o: 0.55, b: 3.5 },
  { l: 22.05, w: 8, c: '#3b82f6', o: 0.55, b: 4 },
  { l: 23.59, w: 3, c: '#93c5fd', o: 0.3, b: 2 },
  { l: 28.97, w: 8, c: '#1e3a8a', o: 0.65, b: 4 },
  { l: 32.56, w: 6, c: '#3b82f6', o: 0.42, b: 3.5 },
  { l: 34.62, w: 4, c: '#60a5fa', o: 0.45, b: 2.5 },
  { l: 36.41, w: 5, c: '#60a5fa', o: 0.72, b: 2.5 },
  { l: 40.26, w: 6, c: '#0ea5e9', o: 0.5, b: 3.5 },
  { l: 41.79, w: 4, c: '#3b82f6', o: 0.42, b: 2.5 },
  { l: 44.1, w: 6, c: '#60a5fa', o: 0.8, b: 2.5 },
  { l: 48.21, w: 10, c: '#1e40af', o: 0.55, b: 5 },
  { l: 51.79, w: 7, c: '#3b82f6', o: 0.55, b: 3.5 },
  { l: 55.9, w: 6, c: '#1e3a8a', o: 0.6, b: 3.5 },
  { l: 57.69, w: 6, c: '#60a5fa', o: 0.72, b: 3 },
  { l: 59.49, w: 4, c: '#3b82f6', o: 0.5, b: 2.5 },
  { l: 61.03, w: 6, c: '#2563eb', o: 0.85, b: 3 },
  { l: 62.82, w: 5, c: '#60a5fa', o: 0.6, b: 3 },
  { l: 65.38, w: 8, c: '#1e40af', o: 0.32, b: 4.5 },
  { l: 69.49, w: 7, c: '#1e3a8a', o: 0.55, b: 3.5 },
  { l: 73.08, w: 16, c: '#1e3a8a', o: 0.22, b: 7 },
  { l: 79.23, w: 8, c: '#0ea5e9', o: 0.16, b: 4 },
  { l: 84.87, w: 6, c: '#3b82f6', o: 0.42, b: 3 },
  { l: 88.46, w: 7, c: '#0ea5e9', o: 0.34, b: 3.5 },
  { l: 92.82, w: 18, c: '#1e3a8a', o: 0.22, b: 8 },
]

/** 시작화면을 이번 화면에 재생할지 — 세션에 처음 열 때 1회만, ?splash=1 이면 항상 재생 */
export function shouldShowSplash() {
  try {
    const params = new URLSearchParams(window.location.search)
    if (params.get('splash') === '1') return true
  } catch {
    /* URL 파싱이 안 되면 세션 기록으로 판단합니다 */
  }
  try {
    return window.sessionStorage.getItem(SPLASH_SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

export default function SplashScreen({ onDone }) {
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const finishedRef = useRef(false)

  const finish = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    document.body.classList.remove('splash-open')
    doneRef.current?.()
  }

  /** 화면을 탭/클릭하면 기다리지 않고 곧바로 닫습니다 */
  const dismiss = () => finish()

  useEffect(() => {
    // 같은 세션에서는 다시 열어도 반복 재생하지 않도록 기록합니다.
    try {
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1')
    } catch {
      /* 저장을 못 해도 이번 재생은 그대로 진행합니다 */
    }
    document.body.classList.add('splash-open')

    const reduce =
      typeof window.matchMedia === 'function' && window.matchMedia(REDUCE_MOTION_QUERY).matches
    const leaveAt = reduce ? 50 : 1050
    const endAt = reduce ? 400 : 1350

    const leaveTimer = window.setTimeout(() => setLeaving(true), leaveAt)
    const endTimer = window.setTimeout(finish, endAt)

    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(endTimer)
      document.body.classList.remove('splash-open')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={leaving ? 'splash is-leaving' : 'splash'}
      role="button"
      tabIndex={-1}
      aria-label="ㅊㄱㅅ 시작화면 — 탭하면 바로 닫혀요"
      onClick={dismiss}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          dismiss()
        }
      }}
    >
      <div className="splash-bg" aria-hidden="true" />
      <div className="splash-glow" aria-hidden="true" />
      <div className="splash-beams" aria-hidden="true">
        {BEAMS.map((beam, index) => (
          <span
            key={index}
            className="splash-beam"
            style={{
              left: `${beam.l}%`,
              width: `${beam.w}px`,
              background: beam.c,
              opacity: beam.o,
              filter: `blur(${beam.b}px)`,
            }}
          />
        ))}
      </div>
      <div className="splash-vignette" aria-hidden="true" />
      <div className="splash-stage">
        <div className="splash-zoom">
          <div className="splash-halo" aria-hidden="true" />
          <div className="splash-logo-in">
            <div className="splash-logo" role="img" aria-label="ㅊㄱㅅ">
              ㅊㄱㅅ
            </div>
          </div>
        </div>
        <div className="splash-flare" aria-hidden="true" />
        <p className="splash-sub" aria-hidden="true">
          자료검색
        </p>
      </div>
    </div>
  )
}
