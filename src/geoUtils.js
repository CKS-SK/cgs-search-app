/**
 * 현재 위치 기반 거리 계산 유틸리티 (RNID 탭 「📍 가까운 순」)
 *
 * - 좌표는 브라우저 메모리 안에서만 계산합니다. 서버·Supabase·로그·외부 API 로 보내지 않습니다.
 * - Haversine 공식(지구 반지름 6,371km)으로 두 위도·경도 사이의 직선 거리(m)를 구합니다.
 */

const EARTH_RADIUS_M = 6371000

function toRad(deg) {
  return (deg * Math.PI) / 180
}

/** 두 좌표(위도, 경도) 사이의 직선 거리(m) */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const clamped = Math.min(1, Math.max(0, a))
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(clamped))
}

/** 거리 배지 문자열 — 1km 미만은 정수 m(최소 10m), 이상은 소수 1자리 km */
export function formatDistance(meters) {
  if (!Number.isFinite(meters) || meters < 0) return ''
  if (meters < 1000) return `${Math.max(10, Math.round(meters))}m`
  return `${(meters / 1000).toFixed(1)}km`
}

/** 위치 오차(±m) 문자열 — 100m 미만은 1m 단위, 그 이상은 10m 단위, 1km 이상은 km */
export function formatAccuracy(meters) {
  if (!Number.isFinite(meters) || meters < 0) return ''
  if (meters < 100) return `${Math.max(1, Math.round(meters))}m`
  if (meters < 1000) return `${Math.round(meters / 10) * 10}m`
  return `${(meters / 1000).toFixed(1)}km`
}
