import { createContext, useContext, useEffect, useRef } from 'react'

/**
 * 안드로이드/PWA 뒤로가기 버튼으로 화면을 한 단계씩 되돌리는 훅.
 *
 * - active 가 true 가 되면 브라우저 방문 기록에 항목을 하나 쌓습니다.
 *   (열린 화면: 자료 사진 크게 보기, 잠금 비밀번호 입력, 지도 펼침, 탭 전환 등)
 * - 휴대폰 뒤로가기로 그 항목을 벗어나면(popstate) onClose 를 호출해 화면을 닫습니다.
 *   앱을 바로 빠져나가지 않고 이전 단계로 돌아갑니다.
 * - 화면의 X·닫기 버튼으로 닫힌 경우(active 가 false)에는 남아 있는 방문 기록 항목을
 *   history.back() 으로 정리해, 나중에 뒤로가기를 두 번 눌러야 하는 일이 없게 합니다.
 *
 * 여러 레이어가 겹칠 수 있으며(예: 지점 안내 탭 → 지도 펼침), 항상 가장 뒤에 쌓인
 * 레이어부터 하나씩 닫힙니다.
 */

/**
 * v58 — 탭별 Keep-Alive: 숨겨 둔 탭 안에서 열렸던 레이어(펼침·지도·뷰어)는
 * 탭을 떠나는 순간 UI 로 닫은 것처럼 정리해야 뒤로가기 기록이 남지 않습니다.
 * 각 탭 화면을 TabScopeContext.Provider 로 감싸면 useBackLayer 가 그 탭 id 를 기억합니다.
 */
export const TabScopeContext = createContext(null)

let seq = 0
/** @type {{ id: string, scope: string|null, close: () => void }[]} */
const layerStack = []

// 새로고침하면 이 모듈이 새로 시작해 번호가 1부터 다시 매겨집니다.
// 새로고침 전 화면에서 쌓인 방문 기록의 번호와 겹치지 않도록 실행마다 다른 접두사를 붙입니다.
// (겹치면 새로고침 뒤 뒤로가기를 눌렀을 때 이전 화면의 기록을 내 기록으로 잘못 알아봅니다)
const pageTag = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const nextLayerId = () => `${pageTag}-${++seq}`

function layerIdOf(state) {
  return state && typeof state === 'object' ? state.cgsLayerId : undefined
}

export function useBackLayer(active, onClose) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const activeRef = useRef(active)
  activeRef.current = active
  // 지금 그려지고 있는 탭 id (탭 화면 밖 — App 의 탭 전환·내 정보 시트 — 은 null)
  const scope = useContext(TabScopeContext)

  useEffect(() => {
    if (!active) return undefined

    const id = nextLayerId()
    layerStack.push({ id, scope, close: () => onCloseRef.current?.() })
    const previous = window.history.state
    const base = previous && typeof previous === 'object' ? previous : {}
    window.history.pushState({ ...base, cgsLayerId: id }, '')

    const handlePop = (event) => {
      // 뒤로가기로 다른 기록 항목에 도착했을 때, 내 항목이 아니면 이 레이어를 닫습니다.
      if (layerIdOf(event.state) === id) return
      onCloseRef.current?.()
    }
    window.addEventListener('popstate', handlePop)

    return () => {
      window.removeEventListener('popstate', handlePop)
      const index = layerStack.findIndex((layer) => layer.id === id)
      if (index !== -1) layerStack.splice(index, 1)

      // X·닫기 버튼 등으로 UI 에서 닫힌 경우: 내 방문 기록 항목이 아직 현재 항목이면
      // 뒤로가기 한 번으로 그 항목을 소비합니다. (다음 틱에 한 번 더 확인해
      // 곧바로 다시 열린 경우처럼 상태가 바뀐 뒤에는 엉뚱한 기록을 건드리지 않게 합니다)
      if (layerIdOf(window.history.state) === id) {
        setTimeout(() => {
          if (layerIdOf(window.history.state) === id) {
            window.history.back()
          }
        }, 0)
      }
    }
  }, [active, scope])
}

/**
 * v58 — 숨겨 둔 탭(scope)에 속한 레이어를 UI 로 닫은 것처럼 정리합니다.
 * 탭을 떠난 뒤에도 펼침·지도 레이어가 뒤로가기 기록에 남아 한 번을 헛되게 쓰는 일을 막습니다.
 */
export function closeLayersOutsideScope(activeScope) {
  for (const layer of [...layerStack]) {
    if (layer.scope && layer.scope !== activeScope) layer.close()
  }
}
