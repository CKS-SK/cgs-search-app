import { useEffect, useRef, useState } from 'react'
import { CloseIcon } from './icons'
import { hapticTap } from './haptic'

/**
 * 전체 화면 이미지 뷰어 — 핀치 줌(두 손가락), 더블탭 확대/복원, 드래그 이동, PC 휠 줌.
 *
 * - 배율은 1× ~ 4×. 두 번 탭하면 탭한 지점을 중심으로 2.5×, 확대 상태에서 두 번 탭하면 1× 로 돌아옵니다.
 * - 한 손가락 드래그(패닝)는 확대(scale > 1)일 때만 움직이고, 이미지가 화면 밖으로
 *   완전히 날아가지 않도록 실제 이미지 크기·스테이지 크기 기준으로 위치를 clamp 합니다.
 * - 배경 탭 닫기는 scale === 1 이고 드래그가 아닐 때만 동작합니다. (닫기 × 버튼은 항상 동작)
 * - 뒤로가기(useBackLayer)·ESC·body.no-scroll 은 부모(탭 화면)가 그대로 맡습니다.
 */
const MIN_SCALE = 1
const MAX_SCALE = 4
const ZOOM_IN_SCALE = 2.5
const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_DIST = 32
const TAP_MAX_MS = 500
const TAP_MAX_MOVE = 8
const STEP_FACTOR = 1.5

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round = (value, digits) => Number(value.toFixed(digits))

/** '1.0×', '2.5×' 처럼 표시합니다. */
function formatScale(scale) {
  return `${(Math.round(scale * 10) / 10).toFixed(1)}×`
}

export default function ZoomableImageViewer({
  src,
  alt = '이미지 크게 보기',
  onClose,
  className = '',
  dialogLabel,
  hint,
}) {
  const stageRef = useRef(null)
  const imgRef = useRef(null)
  const scaleRef = useRef(1)
  const txRef = useRef(0)
  const tyRef = useRef(0)
  const [scaleUi, setScaleUi] = useState(1)

  const gestureRef = useRef({ mode: 'none', moved: false })
  const lastTapRef = useRef(null)
  const lastTouchAtRef = useRef(0)
  const suppressClickUntilRef = useRef(0)
  const closeTimerRef = useRef(null)
  const mouseCleanupRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const zoomAtRef = useRef(null)

  /* ------------------------------------------------------------ 변환 적용 */

  /** 확대 배율에 맞춰 이동 가능한 범위로 translate 를 제한합니다. */
  function clampTranslate(x, y, scale) {
    const img = imgRef.current
    const stage = stageRef.current
    if (!img || !stage) return { x: 0, y: 0 }
    const maxX = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2)
    const maxY = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2)
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) }
  }

  /** scale·translate 를 ref 와 DOM 에 반영합니다. animate=false 이면 즉각 반응(드래그·핀치 중). */
  function applyTransform(nextScale, x, y, animate) {
    const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
    let nx = x
    let ny = y
    if (scale <= 1.0001) {
      nx = 0
      ny = 0
    } else {
      const bounded = clampTranslate(x, y, scale)
      nx = bounded.x
      ny = bounded.y
    }
    scaleRef.current = scale
    txRef.current = nx
    tyRef.current = ny
    const img = imgRef.current
    if (img) {
      img.style.transition = animate ? '' : 'none'
      img.style.transform = `translate3d(${round(nx, 2)}px, ${round(ny, 2)}px, 0) scale(${round(scale, 4)})`
    }
    setScaleUi((previous) => (Math.abs(previous - scale) < 0.005 ? previous : scale))
  }

  /** 화면 좌표(cx, cy)를 중심으로 nextScale 로 확대/축소합니다. */
  function zoomAtPoint(nextScale, cx, cy, animate) {
    const stage = stageRef.current
    const from = scaleRef.current
    const to = clamp(nextScale, MIN_SCALE, MAX_SCALE)
    let px = 0
    let py = 0
    if (stage) {
      const rect = stage.getBoundingClientRect()
      px = cx - (rect.left + rect.width / 2)
      py = cy - (rect.top + rect.height / 2)
    }
    const ratio = to / from
    const tx = ratio * txRef.current + px * (1 - ratio)
    const ty = ratio * tyRef.current + py * (1 - ratio)
    applyTransform(to, tx, ty, animate)
  }
  zoomAtRef.current = zoomAtPoint

  function clearCloseTimer() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  function resetZoom(animate = true) {
    clearCloseTimer()
    applyTransform(1, 0, 0, animate)
  }

  /** 버튼·휠 등 프로그램 조작은 부드러운 전환을 켭니다. */
  function zoomStep(direction) {
    const current = scaleRef.current
    const raw = direction > 0 ? current * STEP_FACTOR : current / STEP_FACTOR
    const next = raw < 1.05 ? 1 : clamp(raw, MIN_SCALE, MAX_SCALE)
    if (Math.abs(next - current) < 0.001) return
    const stage = stageRef.current
    const rect = stage?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : 0
    const cy = rect ? rect.top + rect.height / 2 : 0
    if (next <= 1.0001) {
      resetZoom(true)
    } else {
      zoomAtPoint(next, cx, cy, true)
    }
  }

  function handleResetClick(event) {
    event.stopPropagation()
    resetZoom(true)
    hapticTap()
  }

  /* ------------------------------------------------------- 초기화·정리 */

  // 다른 이미지가 열리면 배율을 되돌립니다.
  useEffect(() => {
    applyTransform(1, 0, 0, false)
    lastTapRef.current = null
    gestureRef.current = { mode: 'none', moved: false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  useEffect(() => {
    const onResize = () => {
      applyTransform(scaleRef.current, txRef.current, tyRef.current, false)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      clearCloseTimer()
      if (mouseCleanupRef.current) mouseCleanupRef.current()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // PC 마우스 휠 줌 — Ctrl+휠(트랙패드 핀치 포함)과 일반 휠 모두 확대/축소.
  // 브라우저 자체 스크롤·페이지 확대를 막기 위해 non-passive 리스너로 직접 겁니다.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0022))
      const next = clamp(scaleRef.current * factor, MIN_SCALE, MAX_SCALE)
      if (Math.abs(next - scaleRef.current) < 0.0005) return
      const rect = stage.getBoundingClientRect()
      const cx = event.clientX || rect.left + rect.width / 2
      const cy = event.clientY || rect.top + rect.height / 2
      zoomAtRef.current?.(next, cx, cy, true)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [])

  /* --------------------------------------------------------- 터치 제스처 */

  const toPoints = (list) =>
    Array.from(list || [], (touch) => ({ x: touch.clientX, y: touch.clientY, id: touch.identifier }))

  const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1

  /** 화면 좌표를 스테이지 중심 기준 상대 좌표로 바꿉니다. */
  function relativeToCenter(point) {
    const stage = stageRef.current
    if (!stage) return { x: 0, y: 0 }
    const rect = stage.getBoundingClientRect()
    return {
      x: point.x - (rect.left + rect.width / 2),
      y: point.y - (rect.top + rect.height / 2),
    }
  }

  function onTouchStart(event) {
    lastTouchAtRef.current = Date.now()
    clearCloseTimer()
    const points = toPoints(event.touches)
    const gesture = gestureRef.current
    gesture.moved = false
    if (points.length >= 2) {
      const [a, b] = points
      gesture.mode = 'pinch'
      gesture.startDistance = distance(a, b)
      gesture.startScale = scaleRef.current
      gesture.startTx = txRef.current
      gesture.startTy = tyRef.current
      gesture.startMid = relativeToCenter(midpoint(a, b))
      gesture.moved = true
      lastTapRef.current = null
      if (imgRef.current) imgRef.current.style.transition = 'none'
    } else if (points.length === 1) {
      const [touch] = points
      gesture.mode = 'pan'
      gesture.startX = touch.x
      gesture.startY = touch.y
      gesture.startTx = txRef.current
      gesture.startTy = tyRef.current
      gesture.startedAt = Date.now()
    }
  }

  function onTouchMove(event) {
    const gesture = gestureRef.current
    const points = toPoints(event.touches)
    if (gesture.mode === 'pinch' && points.length >= 2) {
      const [a, b] = points
      const nextScale = clamp(
        gesture.startScale * (distance(a, b) / gesture.startDistance),
        MIN_SCALE,
        MAX_SCALE
      )
      const mid = relativeToCenter(midpoint(a, b))
      const ratio = nextScale / gesture.startScale
      // 시작할 때 손가락 중심 아래에 있던 지점이 현재 중심을 따라오도록 이동값을 맞춥니다.
      const tx = mid.x - ratio * (gesture.startMid.x - gesture.startTx)
      const ty = mid.y - ratio * (gesture.startMid.y - gesture.startTy)
      applyTransform(nextScale, tx, ty, false)
      gesture.moved = true
      lastTapRef.current = null
      return
    }
    if (gesture.mode === 'pan' && points.length === 1) {
      const [touch] = points
      const dx = touch.x - gesture.startX
      const dy = touch.y - gesture.startY
      if (!gesture.moved && Math.hypot(dx, dy) > TAP_MAX_MOVE) gesture.moved = true
      // scale === 1 일 때는 드래그로 움직이지 않습니다.
      if (scaleRef.current <= 1.0001) return
      if (gesture.moved) {
        applyTransform(scaleRef.current, gesture.startTx + dx, gesture.startTy + dy, false)
      }
    }
  }

  function finishTouchGesture() {
    if (imgRef.current) imgRef.current.style.transition = ''
    if (scaleRef.current <= 1.0001) applyTransform(1, 0, 0, true)
  }

  /** 짧게 같은 자리를 두 번 탭했는지 판단해 확대/복원·배경 닫기를 처리합니다. */
  function handleTap(clientX, clientY, target) {
    const now = performance.now()
    clearCloseTimer()
    const last = lastTapRef.current
    const onImage = target instanceof Element && Boolean(target.closest('.zoom-img'))
    if (
      last &&
      now - last.t <= DOUBLE_TAP_MS &&
      Math.hypot(clientX - last.x, clientY - last.y) <= DOUBLE_TAP_DIST
    ) {
      lastTapRef.current = null
      suppressClickUntilRef.current = Date.now() + 450
      if (scaleRef.current > 1.02) {
        resetZoom(true)
      } else {
        zoomAtPoint(ZOOM_IN_SCALE, clientX, clientY, true)
      }
      hapticTap()
      return
    }
    lastTapRef.current = { t: now, x: clientX, y: clientY }
    // 배경(이미지 바깥) 한 번 탭 → 더블탭 창(300ms) 동안 두 번째 탭이 없으면 닫습니다.
    if (!onImage && scaleRef.current <= 1.0001) {
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null
        if (scaleRef.current <= 1.0001) onCloseRef.current?.()
      }, DOUBLE_TAP_MS)
    }
  }

  function onTouchEnd(event) {
    lastTouchAtRef.current = Date.now()
    const gesture = gestureRef.current
    const points = toPoints(event.touches)
    if (gesture.mode === 'pinch') {
      if (points.length === 1) {
        // 한 손가락이 먼저 떨어지면 남은 손가락으로 이어서 패닝합니다.
        const [touch] = points
        gesture.mode = 'pan'
        gesture.startX = touch.x
        gesture.startY = touch.y
        gesture.startTx = txRef.current
        gesture.startTy = tyRef.current
        gesture.moved = true
        return
      }
      if (points.length === 0) {
        gesture.mode = 'none'
        finishTouchGesture()
      }
      return
    }
    if (gesture.mode === 'pan' && points.length === 0) {
      gesture.mode = 'none'
      const wasMoved = gesture.moved
      const heldMs = Date.now() - (gesture.startedAt || 0)
      finishTouchGesture()
      const changed = event.changedTouches && event.changedTouches[0]
      if (!wasMoved && heldMs <= TAP_MAX_MS && changed) {
        handleTap(changed.clientX, changed.clientY, event.target)
      }
    }
  }

  function onTouchCancel() {
    const gesture = gestureRef.current
    gesture.mode = 'none'
    finishTouchGesture()
  }

  /* ------------------------------------------------------ 마우스·휠·키 */

  function onMouseDown(event) {
    if (event.button !== 0 || scaleRef.current <= 1.0001) return
    if (event.target instanceof Element && event.target.closest('.zoom-bar')) return
    event.preventDefault()
    const start = {
      x: event.clientX,
      y: event.clientY,
      tx: txRef.current,
      ty: tyRef.current,
      moved: false,
    }
    gestureRef.current.mode = 'mouse'
    if (imgRef.current) imgRef.current.style.transition = 'none'
    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - start.x
      const dy = moveEvent.clientY - start.y
      if (!start.moved && Math.hypot(dx, dy) > 4) {
        start.moved = true
        suppressClickUntilRef.current = Date.now() + 450
      }
      if (start.moved) applyTransform(scaleRef.current, start.tx + dx, start.ty + dy, false)
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      mouseCleanupRef.current = null
      gestureRef.current.mode = 'none'
      const hadMoved = start.moved
      if (imgRef.current) imgRef.current.style.transition = ''
      if (hadMoved) {
        suppressClickUntilRef.current = Date.now() + 450
        applyTransform(scaleRef.current, txRef.current, tyRef.current, true)
      }
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    mouseCleanupRef.current = onUp
  }

  function onDoubleClick(event) {
    if (Date.now() - lastTouchAtRef.current < 700) return
    if (scaleRef.current > 1.02) {
      resetZoom(true)
    } else {
      zoomAtPoint(ZOOM_IN_SCALE, event.clientX, event.clientY, true)
    }
    hapticTap()
  }

  /** 뷰어 배경(이미지 바깥) 클릭 — scale === 1 이고 드래그가 아닐 때만 닫습니다. */
  function onViewerClick(event) {
    const now = Date.now()
    if (now - lastTouchAtRef.current < 700) return
    if (now < suppressClickUntilRef.current) {
      suppressClickUntilRef.current = 0
      return
    }
    const target = event.target
    if (target instanceof Element) {
      if (target.closest('.zoom-img')) return
      if (target.closest('.zoom-bar') || target.closest('.viewer-close')) return
    }
    if (gestureRef.current.moved) return
    if (scaleRef.current <= 1.0001) onCloseRef.current?.()
  }

  const zoomed = scaleUi > 1.02
  const scaleLabel = formatScale(scaleUi)

  return (
    <div
      className={`viewer zoom-viewer${zoomed ? ' is-zoomed' : ''}${className ? ` ${className}` : ''}`}
      onClick={onViewerClick}
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
    >
      <button
        type="button"
        className="viewer-close"
        onClick={(event) => {
          event.stopPropagation()
          onCloseRef.current?.()
        }}
        aria-label="닫기"
      >
        <CloseIcon />
      </button>

      <div
        className="zoom-stage"
        ref={stageRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
        onMouseDown={onMouseDown}
        onDoubleClick={onDoubleClick}
      >
        <img
          ref={imgRef}
          className="zoom-img"
          src={src}
          alt={alt}
          draggable={false}
          onDragStart={(event) => event.preventDefault()}
        />
      </div>

      <div
        className="zoom-bar"
        role="group"
        aria-label="이미지 확대 조절"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="zoom-ctrl"
          onClick={() => zoomStep(-1)}
          disabled={scaleUi <= 1.001}
          aria-label="축소"
        >
          −
        </button>
        <span className="zoom-chip" aria-live="polite">
          {scaleLabel}
        </span>
        <button
          type="button"
          className="zoom-ctrl"
          onClick={() => zoomStep(1)}
          disabled={scaleUi >= MAX_SCALE - 0.001}
          aria-label="확대"
        >
          +
        </button>
        {zoomed ? (
          <button type="button" className="zoom-reset" onClick={handleResetClick}>
            초기화
          </button>
        ) : null}
      </div>

      {hint && !zoomed ? <span className="viewer-hint">{hint}</span> : null}
    </div>
  )
}
