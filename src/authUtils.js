/**
 * ㅊㄱㅅ 회원(사번) 인증 유틸
 *
 * - 회원은 '사번'을 아이디처럼 씁니다. Supabase Auth는 이메일을 요구하므로
 *   사번을 정규화해 내부적으로 `<사번>@cgs-member.local` 합성 이메일로 바꿉니다.
 *   (화면에는 합성 이메일을 드러내지 않습니다.)
 * - 관리자(vmfkznr@gmail.com)는 별도 계정 생성 없이 입력값에 '@'가 있으면
 *   그 이메일 그대로 로그인합니다.
 * - 비밀번호는 어디에도 저장하지 않고 Supabase Auth가 해시로 관리합니다.
 */

export const ADMIN_EMAIL = 'vmfkznr@gmail.com'
export const MEMBER_EMAIL_DOMAIN = 'cgs-member.local'
export const MIN_PASSWORD_LENGTH = 6

/** 상태 한글 라벨 */
export const STATUS_LABELS = {
  pending: '승인 대기',
  approved: '승인됨',
  rejected: '거절됨',
  suspended: '이용 정지'
}

export function statusLabel(status) {
  return STATUS_LABELS[status] || '알 수 없음'
}

/** 사번 정규화: 앞뒤·중간 공백 제거, 영문 대문자 통일 */
export function normalizeEmpId(value) {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .toUpperCase()
}

/** 사번 형식 검사: 영문·숫자·하이픈(-)·밑줄(_)만, 1~40자 */
export function isValidEmpId(value) {
  const id = normalizeEmpId(value)
  return id.length >= 1 && id.length <= 40 && /^[A-Z0-9_-]+$/.test(id)
}

/**
 * 110으로 시작하는 7자리 숫자 사번(^110[0-9]{4}$)인지 확인합니다.
 * - 데모 모드·가입 직후 화면 판별용이며, 실제 승인 여부는 DB 트리거(handle_new_member_user)가
 *   최종 결정합니다.
 * - 이 규칙을 회원가입 화면 문구로 노출하지 않습니다.
 */
export function isAutoApproveEmpId(value) {
  return /^110[0-9]{4}$/.test(normalizeEmpId(value))
}

/** 정규화된 사번 → 내부 로그인용 합성 이메일 */
export function empIdToEmail(value) {
  return `${normalizeEmpId(value)}@${MEMBER_EMAIL_DOMAIN}`
}

/** 입력값에 '@'가 있으면 관리자 이메일로 직접 로그인 */
export function isEmailInput(value) {
  return String(value ?? '').includes('@')
}

export function isAdminEmail(email) {
  return String(email ?? '').trim().toLowerCase() === ADMIN_EMAIL
}

export function isMemberEmail(email) {
  return String(email ?? '')
    .trim()
    .toLowerCase()
    .endsWith(`@${MEMBER_EMAIL_DOMAIN}`)
}

export function isValidPassword(value) {
  return String(value ?? '').length >= MIN_PASSWORD_LENGTH
}

/**
 * 로그인 입력값(사번 또는 관리자 이메일)을 Supabase에 넘길 이메일로 바꿉니다.
 * 형식이 맞지 않으면 화면에 보여 줄 한국어 오류를 던집니다.
 */
export function loginIdentifierToEmail(value) {
  const raw = String(value ?? '').trim()
  if (!raw) throw new Error('아이디(사번)를 입력해 주세요.')
  if (isEmailInput(raw)) return raw.toLowerCase()
  const id = normalizeEmpId(raw)
  if (!isValidEmpId(id)) {
    throw new Error('아이디(사번)는 영문·숫자·하이픈(-)·밑줄(_)만 입력할 수 있어요.')
  }
  return empIdToEmail(id)
}

/** Supabase Auth 오류 메시지를 자연스러운 한국어로 바꿉니다. */
export function translateAuthError(message, context = 'login') {
  const text = String(message || '')
  if (/invalid login credentials/i.test(text)) return '아이디(사번) 또는 비밀번호가 맞지 않아요.'
  if (/user already registered|already been registered|already registered/i.test(text)) {
    return '이미 가입 신청된 사번이에요.'
  }
  if (/email not confirmed/i.test(text)) {
    return '이메일 인증이 아직 안 됐어요. Supabase에서 이메일 인증 설정(Confirm email)이 꺼져 있는지 확인해 주세요.'
  }
  if (/signups? not allowed|signup is disabled|email signups are disabled/i.test(text)) {
    return '지금은 회원가입이 막혀 있어요. 관리자에게 문의해 주세요.'
  }
  if (/password should be at least|password.*at least/i.test(text)) {
    return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상으로 정해 주세요.`
  }
  if (/weak password|password.*too weak/i.test(text)) {
    return '더 안전한 비밀번호로 정해 주세요.'
  }
  if (/should be different from the old password|same as the old password|new password should be different/i.test(text)) {
    return '지금 쓰는 비밀번호와 다른 새 비밀번호로 정해 주세요.'
  }
  if (/reauthentication|reauth|requires.*re-?auth/i.test(text)) {
    return '보안을 위해 다시 로그인한 뒤 변경해 주세요.'
  }
  if (/jwt expired|invalid jwt|invalid claim|token is expired|session.*(missing|expired|not found)/i.test(text)) {
    return '로그인 정보가 만료됐어요. 다시 로그인한 뒤 시도해 주세요.'
  }
  if (/rate limit|too many requests|over_email_send_rate_limit/i.test(text)) {
    return '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.'
  }
  if (/failed to fetch|networkerror|network request failed/i.test(text)) {
    return '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'
  }
  if (context === 'signup') return '가입 신청하지 못했어요. 잠시 후 다시 시도해 주세요.'
  if (context === 'password') return '비밀번호를 변경하지 못했어요. 잠시 후 다시 시도해 주세요.'
  return '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.'
}
