/* ===================================================================
   탭 청크 프리로드 (v58)
   - React.lazy 로 나눈 탭별 청크(import())를 유휴 시간에 미리 받아 두고,
     이미 받아 둔 모듈은 Suspense 대기 없이 바로 그립니다.
   - 탭 버튼을 누르는 순간(onPointerDown·onTouchStart·onFocus)에도 즉시
     같은 import() 약속을 다시 써서, 프리페치가 끝나기 전에 눌러도
     네트워크가 한 박자 먼저 시작됩니다.
   =================================================================== */

const LOADERS = {
  remote: () => import('./RemoteTab'),
  rnid: () => import('./RnidTab'),
  policy: () => import('./PolicyTab'),
  branch: () => import('./BranchTab'),
  contact: () => import('./ContactTab'),
  admin: () => import('./AdminTab')
}

/** 한 번 시작한 import() 약속을 재사용합니다. (React.lazy 와 같은 약속) */
const pending = new Map()
/** 다 받아 둔 모듈 — 있으면 Suspense 없이 바로 렌더합니다. */
const loaded = new Map()

export function loadTab(id) {
  const loader = LOADERS[id]
  if (!loader) return Promise.resolve(null)
  let promise = pending.get(id)
  if (!promise) {
    promise = loader()
      .then((mod) => {
        loaded.set(id, mod)
        return mod
      })
      .catch((error) => {
        // 실패하면 다음에 탭을 누를 때 다시 시도할 수 있게 약속을 비웁니다.
        if (pending.get(id) === promise) pending.delete(id)
        throw error
      })
    // 프리로드 호출에서 생긴 거부가 콘솔에 unhandled rejection 으로 뜨지 않게 조용히 무시합니다.
    promise.catch(() => {})
    pending.set(id, promise)
  }
  return promise
}

/** 받아 둔 탭 모듈(기본 내보내기 포함) 또는 null */
export function getLoadedTab(id) {
  return loaded.get(id) || null
}

/** 프리페치 트리거 — 실패해도 화면에는 영향이 없습니다. */
export function preloadTab(id) {
  if (!LOADERS[id]) return
  loadTab(id).catch(() => {})
}

/** 절전·저속 네트워크인지 (saveData 이거나 2G) — 이때는 유휴 프리페치를 건너뜁니다. */
export function isLowDataNetwork() {
  try {
    const conn =
      navigator.connection || navigator.mozConnection || navigator.webkitConnection
    if (!conn) return false
    if (conn.saveData) return true
    return /(^|-)2g$/.test(String(conn.effectiveType || ''))
  } catch {
    return false
  }
}

/**
 * 로그인 뒤 유휴 시간에 탭 청크를 하나씩 미리 받아 둡니다.
 * - requestIdleCallback 이 있으면 그 안에서, 없으면 400~800ms 뒤 setTimeout 으로 시작
 * - 첫 청크를 받은 뒤 다음 청크는 120ms 쉬었다가 이어서 받아 첫 화면 반응을 방해하지 않습니다.
 * @param {string[]} ids 받을 순서
 * @returns {() => void} 취소 함수
 */
export function scheduleIdlePreload(ids) {
  const queue = ids.filter((id) => LOADERS[id])
  if (!queue.length) return () => {}

  let cancelled = false
  let timerId = null
  let idleId = null

  const scheduleIdle = (fn, timeout) => {
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(
        () => {
          idleId = null
          if (!cancelled) fn()
        },
        { timeout }
      )
    } else {
      // requestIdleCallback 미지원 브라우저 — 첫 화면이 그려진 뒤 500ms 후에 시작합니다.
      timerId = window.setTimeout(
        () => {
          timerId = null
          if (!cancelled) fn()
        },
        Math.min(timeout, 500)
      )
    }
  }

  const step = () => {
    if (cancelled) return
    const id = queue.shift()
    if (!id) return
    loadTab(id)
      .catch(() => {})
      .then(() => {
        if (cancelled || !queue.length) return
        timerId = window.setTimeout(() => {
          timerId = null
          scheduleIdle(step, 1200)
        }, 120)
      })
  }

  scheduleIdle(step, 1200)

  return () => {
    cancelled = true
    if (timerId) window.clearTimeout(timerId)
    if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId)
    }
  }
}
