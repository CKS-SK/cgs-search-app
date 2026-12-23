/* ===================================================================
   ㅊㄱㅅ 자료검색 — 13개 기념일 자동 테마 규칙
   - 양력 기념일: 월·일로 판정
   - 음력 명절(설날·추석): 한국천문연구원(KASI) 월별 음양력 기준 양력 날짜 표를
     2026~2035년까지 코드에 그대로 담아 두고, 당일 포함 3일(전날·당일·다음 날)을 적용합니다.
   - 주소에 ?holiday=christmas 처럼 붙이면 실제 날짜와 상관없이 그 테마를 미리 볼 수 있고,
     ?holiday=none 이면 평소 1안 네이비로 보입니다.
   =================================================================== */

export const HOLIDAY_IDS = [
  'seollal',
  'valentine',
  'samil',
  'whiteday',
  'worker',
  'child',
  'hyunchung',
  'gwangbok',
  'chuseok',
  'hangul',
  'halloween',
  'pepero',
  'christmas',
]

/** 음력 명절 양력 날짜 (설날·추석 각 3일 연휴) — KASI 음양력 기준 */
export const LUNAR_RANGES = {
  2026: {
    seollal: ['2026-02-16', '2026-02-17', '2026-02-18'],
    chuseok: ['2026-09-24', '2026-09-25', '2026-09-26'],
  },
  2027: {
    seollal: ['2027-02-06', '2027-02-07', '2027-02-08'],
    chuseok: ['2027-09-14', '2027-09-15', '2027-09-16'],
  },
  2028: {
    seollal: ['2028-01-26', '2028-01-27', '2028-01-28'],
    chuseok: ['2028-10-02', '2028-10-03', '2028-10-04'],
  },
  2029: {
    seollal: ['2029-02-12', '2029-02-13', '2029-02-14'],
    chuseok: ['2029-09-21', '2029-09-22', '2029-09-23'],
  },
  2030: {
    seollal: ['2030-02-02', '2030-02-03', '2030-02-04'],
    chuseok: ['2030-09-11', '2030-09-12', '2030-09-13'],
  },
  2031: {
    seollal: ['2031-01-22', '2031-01-23', '2031-01-24'],
    chuseok: ['2031-09-30', '2031-10-01', '2031-10-02'],
  },
  2032: {
    seollal: ['2032-02-10', '2032-02-11', '2032-02-12'],
    chuseok: ['2032-09-18', '2032-09-19', '2032-09-20'],
  },
  2033: {
    seollal: ['2033-01-30', '2033-01-31', '2033-02-01'],
    chuseok: ['2033-09-07', '2033-09-08', '2033-09-09'],
  },
  2034: {
    seollal: ['2034-02-18', '2034-02-19', '2034-02-20'],
    chuseok: ['2034-09-26', '2034-09-27', '2034-09-28'],
  },
  2035: {
    seollal: ['2035-02-07', '2035-02-08', '2035-02-09'],
    chuseok: ['2035-09-15', '2035-09-16', '2035-09-17'],
  },
}

/** 양력 기념일 — 'MM-DD' 또는 ['MM-DD 시작', 'MM-DD 끝'] 범위 */
const SOLAR_RULES = [
  { id: 'valentine', days: ['02-14'] },
  { id: 'samil', days: ['03-01'] },
  { id: 'whiteday', days: ['03-14'] },
  { id: 'worker', days: ['05-01'] },
  { id: 'child', days: ['05-05'] },
  { id: 'hyunchung', days: ['06-06'] },
  { id: 'gwangbok', days: ['08-15'] },
  { id: 'hangul', days: ['10-09'] },
  { id: 'halloween', days: ['10-31'] },
  { id: 'pepero', days: ['11-11'] },
  { id: 'christmas', days: ['12-24', '12-25'] },
]

/** 13개 기념일 정보 — 순서(번호)·이름·적용 날짜 안내·시계 바 인사 문구 */
export const HOLIDAYS = {
  seollal: {
    id: 'seollal',
    no: 1,
    name: '설날',
    label: '설날 (음력 1/1 전후)',
    schedule: '음력 1/1 전날~다음 날 (3일)',
    greeting: '새해 복 많이 받으세요',
  },
  valentine: {
    id: 'valentine',
    no: 2,
    name: '발렌타인데이',
    label: '발렌타인데이 (2/14)',
    schedule: '매년 2월 14일',
    greeting: "Happy Valentine's Day",
  },
  samil: {
    id: 'samil',
    no: 3,
    name: '삼일절',
    label: '삼일절 (3/1)',
    schedule: '매년 3월 1일',
    greeting: '대한독립 만세',
  },
  whiteday: {
    id: 'whiteday',
    no: 4,
    name: '화이트데이',
    label: '화이트데이 (3/14)',
    schedule: '매년 3월 14일',
    greeting: 'Happy White Day',
  },
  worker: {
    id: 'worker',
    no: 5,
    name: '근로자의 날',
    label: '근로자의 날 (5/1)',
    schedule: '매년 5월 1일',
    greeting: '오늘도 수고 많으십니다',
  },
  child: {
    id: 'child',
    no: 6,
    name: '어린이날',
    label: '어린이날 (5/5)',
    schedule: '매년 5월 5일',
    greeting: '행복한 어린이날 되세요',
  },
  hyunchung: {
    id: 'hyunchung',
    no: 7,
    name: '현충일',
    label: '현충일 (6/6)',
    schedule: '매년 6월 6일',
    greeting: '호국영령을 기립니다',
  },
  gwangbok: {
    id: 'gwangbok',
    no: 8,
    name: '광복절',
    label: '광복절 (8/15)',
    schedule: '매년 8월 15일',
    greeting: '빛을 되찾은 날',
  },
  chuseok: {
    id: 'chuseok',
    no: 9,
    name: '추석',
    label: '추석 (음력 8/15 전후)',
    schedule: '음력 8/15 전날~다음 날 (3일)',
    greeting: '풍성한 한가위 되세요',
  },
  hangul: {
    id: 'hangul',
    no: 10,
    name: '한글날',
    label: '한글날 (10/9)',
    schedule: '매년 10월 9일',
    greeting: '아름다운 우리 한글',
  },
  halloween: {
    id: 'halloween',
    no: 11,
    name: '할로윈',
    label: '할로윈 (10/31)',
    schedule: '매년 10월 31일',
    greeting: 'Happy Halloween',
  },
  pepero: {
    id: 'pepero',
    no: 12,
    name: '빼빼로데이',
    label: '빼빼로데이 (11/11)',
    schedule: '매년 11월 11일',
    greeting: 'Happy Pepero Day',
  },
  christmas: {
    id: 'christmas',
    no: 13,
    name: '크리스마스',
    label: '크리스마스 (12/24~12/25)',
    schedule: '매년 12월 24일~25일',
    greeting: 'Merry Christmas',
  },
}

/** ?holiday= 값으로 쓸 수 있는 별칭 (오타·영문 표기 모두 허용) */
const HOLIDAY_ALIASES = {
  seollal: 'seollal',
  solnal: 'seollal',
  newyear: 'seollal',
  lunarnewyear: 'seollal',
  valentine: 'valentine',
  valentines: 'valentine',
  valentinesday: 'valentine',
  samil: 'samil',
  samiljeol: 'samil',
  independence: 'samil',
  whiteday: 'whiteday',
  white: 'whiteday',
  worker: 'worker',
  workersday: 'worker',
  labor: 'worker',
  labour: 'worker',
  child: 'child',
  childrensday: 'child',
  kids: 'child',
  hyunchung: 'hyunchung',
  memorial: 'hyunchung',
  gwangbok: 'gwangbok',
  gwangbokjeol: 'gwangbok',
  liberation: 'gwangbok',
  chuseok: 'chuseok',
  hangawi: 'chuseok',
  hangul: 'hangul',
  hangeul: 'hangul',
  hangulday: 'hangul',
  halloween: 'halloween',
  pepero: 'pepero',
  peperoday: 'pepero',
  christmas: 'christmas',
  xmas: 'christmas',
  navidad: 'christmas',
}

const NONE_VALUES = ['none', 'off', '0', 'false', 'no', 'default']

/** 로컬 날짜를 'YYYY-MM-DD' 키로 */
export function toDateKey(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 날짜만 보고 오늘의 기념일 id를 돌려줍니다 (없으면 null) */
export function getHolidayIdForDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null
  const key = toDateKey(date)
  const year = date.getFullYear()

  // 음력 명절 (2026~2035 표)
  const lunar = LUNAR_RANGES[year]
  if (lunar) {
    if (lunar.seollal.includes(key)) return 'seollal'
    if (lunar.chuseok.includes(key)) return 'chuseok'
  }

  // 양력 기념일
  const md = key.slice(5)
  for (const rule of SOLAR_RULES) {
    if (rule.days.length === 1) {
      if (md === rule.days[0]) return rule.id
    } else if (md >= rule.days[0] && md <= rule.days[1]) {
      return rule.id
    }
  }
  return null
}

/**
 * 주소의 ?holiday= 값을 읽습니다.
 * - 값이 없거나 알 수 없는 값이면 undefined (실제 날짜 기준으로 판정)
 * - none/off/0 이면 null (기념일 테마 끄고 평소 네이비)
 * - 아니면 해당 기념일 id
 */
export function getHolidayOverride(search) {
  const query = typeof search === 'string' ? search : window.location.search
  const params = new URLSearchParams(query)
  if (!params.has('holiday')) return undefined
  const raw = String(params.get('holiday') || '').trim().toLowerCase()
  if (!raw) return null
  if (NONE_VALUES.includes(raw)) return null
  const normalized = raw.replace(/[\s_-]+/g, '')
  return HOLIDAY_ALIASES[normalized] ?? undefined
}

/** 실제 날짜 + ?holiday= 미리보기를 합쳐 지금 적용할 기념일 id를 돌려줍니다 */
export function getActiveHolidayId(date = new Date(), search) {
  const override = getHolidayOverride(search)
  if (override !== undefined) return override
  return getHolidayIdForDate(date)
}

/** id에 해당하는 기념일 정보 (모르는 id면 null) */
export function getHoliday(id) {
  return id && HOLIDAYS[id] ? HOLIDAYS[id] : null
}
