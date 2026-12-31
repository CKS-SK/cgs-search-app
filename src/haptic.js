/**
 * 안드로이드 웹 햅틱 피드백 (navigator.vibrate)
 * - 지원하지 않는 환경(iOS Safari·데스크톱·미지원 브라우저)에서는 아무 일도 없이 조용히 무시합니다.
 * - prefers-reduced-motion: reduce 에서도 과하지 않은 아주 짧은 패턴만 사용합니다.
 */

function vibrate(pattern) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false
    return navigator.vibrate(pattern)
  } catch {
    return false
  }
}

/** 10ms 아주 짧은 "톡" — 탭 전환, 즐겨찾기 토글 등 */
export function hapticTap() {
  vibrate(10)
}

/** 경쾌한 "톡-톡" — 코드·번호·주소 복사 성공 */
export function hapticSuccess() {
  vibrate([12, 35, 16])
}

/** 짧은 "톡-톡" — 복사 실패 등 에러 안내 */
export function hapticError() {
  vibrate([24, 40, 24])
}
