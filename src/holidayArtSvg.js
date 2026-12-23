/* ===================================================================
   ㅊㄱㅅ 자료검색 — 기념일 헤더 아이콘·배경 장식 SVG
   정적 SVG 문자열로 두어(신뢰하는 코드) 헤더에서 그대로 그립니다.
   - ICONS[id]: 헤더 오른쪽 아이콘 (64×64, 태극기만 공식 3:2 비율 300×200)
   - BACKDROPS[id]: 헤더 배경 패턴·장식 (400×110, 화면 폭에 맞춰 잘려 그려짐)
   - SANTA_HAT: 크리스마스에 ㅊㄱㅅ 로고 왼쪽 위 모서리에 얹는 산타모자
   =================================================================== */

/* ------------------------------------------------------------ 태극기 (공식 작도) */
// 깃면 300×200 (3:2) · 태극 지름 100(세로의 1/2) · 괘 길이 50 · 괘 높이 33.33
// 괘와 태극 간격 25 · 효 두께 8.33 · 효 사이 4.17 · 태극 구분선은 왼쪽 위→오른쪽 아래
// 대각선(33.69°)을 따름 · 건(좌상)·감(우상)·이(좌하)·곤(우하)
const TAEGEUKGI_BODY = `
  <rect x="0" y="0" width="300" height="200" fill="#FFFFFF"/>
  <path d="M 108.40 72.26 A 25 25 0 0 0 150 100 A 25 25 0 0 1 191.60 127.74 A 50 50 0 0 0 108.40 72.26 Z" fill="#CD2E3A"/>
  <path d="M 108.40 72.26 A 50 50 0 0 0 191.60 127.74 A 25 25 0 0 0 150 100 A 25 25 0 0 1 108.40 72.26 Z" fill="#0047A0"/>
  <g fill="#111827">
    <g transform="translate(87.60 58.40) rotate(-146.31)">
      <rect x="0" y="-25" width="8.33" height="50" rx="0.6"/><rect x="12.5" y="-25" width="8.33" height="50" rx="0.6"/><rect x="25" y="-25" width="8.33" height="50" rx="0.6"/>
    </g>
    <g transform="translate(212.40 58.40) rotate(-33.69)">
      <rect x="0" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="0" y="2.08" width="8.33" height="22.92" rx="0.6"/>
      <rect x="12.5" y="-25" width="8.33" height="50" rx="0.6"/>
      <rect x="25" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="25" y="2.08" width="8.33" height="22.92" rx="0.6"/>
    </g>
    <g transform="translate(87.60 141.60) rotate(146.31)">
      <rect x="0" y="-25" width="8.33" height="50" rx="0.6"/>
      <rect x="12.5" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="12.5" y="2.08" width="8.33" height="22.92" rx="0.6"/>
      <rect x="25" y="-25" width="8.33" height="50" rx="0.6"/>
    </g>
    <g transform="translate(212.40 141.60) rotate(33.69)">
      <rect x="0" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="0" y="2.08" width="8.33" height="22.92" rx="0.6"/>
      <rect x="12.5" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="12.5" y="2.08" width="8.33" height="22.92" rx="0.6"/>
      <rect x="25" y="-25" width="8.33" height="22.92" rx="0.6"/><rect x="25" y="2.08" width="8.33" height="22.92" rx="0.6"/>
    </g>
  </g>`

const svgOpen = (viewBox, cls = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${cls ? ` class="${cls}"` : ''}>`

/* ------------------------------------------------------------ 기념일 아이콘 */
export const ICONS = {
  /* ---------------------------------------------------------- 1. 설날 복주머니 */
  seollal: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-se-glow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#FFE9A8" stop-opacity=".40"/>
      <stop offset="100%" stop-color="#FFE9A8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ic-se-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EC4A52"/>
      <stop offset="55%" stop-color="#C21E2B"/>
      <stop offset="100%" stop-color="#8A0E1B"/>
    </linearGradient>
    <linearGradient id="ic-se-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF3C4"/>
      <stop offset="45%" stop-color="#F6C95A"/>
      <stop offset="100%" stop-color="#C48A20"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="36" r="31" fill="url(#ic-se-glow)"/>
  <!-- 고리 끈 -->
  <path d="M25.5 12.5 C21 7.5 24 2.8 28.2 3.8 C32.2 4.8 32.4 9 31 12" fill="none" stroke="#F6C95A" stroke-width="2.4" stroke-linecap="round"/>
  <!-- 주머니 목 -->
  <path d="M22 15.5 C26 12.5 38 12.5 42 15.5 L41 22 C36 25 28 25 23 22 Z" fill="url(#ic-se-red)" stroke="#F6C95A" stroke-width=".9"/>
  <!-- 금박 매듭 띠 -->
  <path d="M21 21 C27 25 37 25 43 21 L45.4 26.2 C38 31.5 26 31.5 18.6 26.2 Z" fill="url(#ic-se-gold)"/>
  <path d="M19.6 26 C26 30.8 38 30.8 44.4 26" fill="none" stroke="#94660F" stroke-width=".9" opacity=".75"/>
  <!-- 술 장식 (오른쪽 매듭에서 내려옴) -->
  <path d="M45.5 27.5 C48.5 31.5 48.8 35.5 47.2 39.5" fill="none" stroke="#F6C95A" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="47" cy="41" r="2.1" fill="url(#ic-se-gold)"/>
  <path d="M45.3 43.4 L43.8 49.2 M47 43.5 L47 49.8 M48.7 43.4 L50.2 49.2" fill="none" stroke="#F6C95A" stroke-width="1.3" stroke-linecap="round"/>
  <!-- 복주머니 몸통 -->
  <path d="M18.6 26.2 C9.5 30.2 6.4 40 9.6 48 C13.8 57.6 25 62.2 33.4 62.2 C43.4 62.2 53.4 56.6 56.4 45.4 C58.4 36.4 54.2 29 44.6 26.2 C37.6 30.6 26.4 30.6 18.6 26.2 Z" fill="url(#ic-se-red)" stroke="#F6C95A" stroke-width="1.4"/>
  <path d="M15.6 35 C13.6 40.6 13.8 46.6 16.8 51.6" fill="none" stroke="#FF9A9F" stroke-width="1.5" opacity=".55" stroke-linecap="round"/>
  <path d="M50.2 34.6 C52.4 39.6 52.2 45.4 50 49.6" fill="none" stroke="#6F0A13" stroke-width="1.5" opacity=".5" stroke-linecap="round"/>
  <path d="M14.2 52.4 C20.4 58.4 27 60.4 33.4 60.4 C41.4 60.4 48.4 57.4 53.2 51.6" fill="none" stroke="#F6C95A" stroke-width="1.7" stroke-dasharray="2.6 2.4" opacity=".9" stroke-linecap="round"/>
  <!-- 福 금박 메달리온 -->
  <circle cx="32" cy="45" r="11.6" fill="url(#ic-se-gold)" stroke="#8A0E1B" stroke-width="1.3"/>
  <circle cx="32" cy="45" r="9.2" fill="#B8192A"/>
  <circle cx="32" cy="45" r="9.2" fill="none" stroke="#FFE9A8" stroke-width=".9" opacity=".85"/>
  <text x="32" y="49.7" text-anchor="middle" font-size="13.5" font-weight="800" font-family="'Noto Serif KR','Noto Serif CJK KR','Batang','Malgun Gothic',serif" fill="#FFE9A8">福</text>
</svg>`,

  /* ---------------------------------------------------------- 2. 발렌타인데이 초콜릿 바 */
  valentine: `${svgOpen('0 0 64 64')}
  <defs>
    <linearGradient id="ic-va-choc" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8A5238"/>
      <stop offset="100%" stop-color="#43200F"/>
    </linearGradient>
    <linearGradient id="ic-va-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF1B8"/>
      <stop offset="45%" stop-color="#F3C453"/>
      <stop offset="100%" stop-color="#B9811C"/>
    </linearGradient>
    <linearGradient id="ic-va-wrap" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF6F9C"/>
      <stop offset="55%" stop-color="#E0356A"/>
      <stop offset="100%" stop-color="#9E1646"/>
    </linearGradient>
  </defs>
  <ellipse cx="32" cy="59" rx="17" ry="3.4" fill="#000000" opacity=".28"/>
  <g transform="rotate(-8 32 32)">
    <!-- 초콜릿 바 -->
    <rect x="16" y="9.5" width="32" height="49" rx="5" fill="url(#ic-va-choc)"/>
    <!-- 초콜릿 칸 홈 -->
    <g fill="none" stroke="#2A1105" stroke-width="1.5" opacity=".85">
      <path d="M26.7 11 V44 M37.3 11 V44 M17.5 20.6 H46.5 M17.5 31.2 H46.5 M17.5 41.8 H46.5"/>
    </g>
    <!-- 칸마다 윗면 하이라이트 -->
    <g fill="none" stroke="#B57852" stroke-width="1" opacity=".55" stroke-linecap="round">
      <path d="M18.5 13.5 H24.5 M28.7 13.5 H35 M39.3 13.5 H45.5"/>
      <path d="M18.5 24 H24.5 M28.7 24 H35 M39.3 24 H45.5"/>
      <path d="M18.5 34.4 H24.5 M28.7 34.4 H35 M39.3 34.4 H45.5"/>
    </g>
    <!-- 로즈 포장지 -->
    <path d="M15.5 36.5 H48.5 V53.5 C48.5 56.5 46 58.5 43 58.5 H21 C18 58.5 15.5 56.5 15.5 53.5 Z" fill="url(#ic-va-wrap)"/>
    <path d="M15.5 39.6 H48.5" fill="none" stroke="#FFD37A" stroke-width="2.2"/>
    <path d="M15.5 43 H48.5" fill="none" stroke="#FFD37A" stroke-width=".8" opacity=".7"/>
    <path d="M20 47 C22 52 27 55.4 32 55.4" fill="none" stroke="#FFC7DC" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>
    <!-- 골드 리본 세로띠 + 매듭 -->
    <rect x="29.2" y="36.5" width="5.6" height="22" fill="url(#ic-va-gold)" opacity=".92"/>
    <circle cx="32" cy="40.4" r="3.4" fill="url(#ic-va-gold)" stroke="#8F6412" stroke-width=".8"/>
    <!-- 뜯긴 금박지 -->
    <path d="M16 12 C15.6 9.6 17.8 8.8 19.8 9 L39.5 9.2 L35.4 14.4 L30.6 12.2 L27.2 17.4 L22.8 14.8 L19.6 20.4 L17.2 18.2 L16.6 24.4 L15.8 22.6 Z" fill="url(#ic-va-gold)" stroke="#9A6A14" stroke-width=".7"/>
    <path d="M19 12.2 L29 12.6 M20.6 15.8 L26 15.8 M18.4 18.4 L21 18.2" fill="none" stroke="#FFF7D6" stroke-width=".9" opacity=".8" stroke-linecap="round"/>
    <!-- 반짝이 -->
    <path d="M50.5 14 L51.5 17 L54.5 18 L51.5 19 L50.5 22 L49.5 19 L46.5 18 L49.5 17 Z" fill="#FFE9A8" opacity=".9"/>
    <circle cx="47" cy="8.6" r="1" fill="#FFE9A8" opacity=".85"/>
  </g>
</svg>`,

  /* ---------------------------------------------------------- 3. 삼일절 태극기 */
  samil: `${svgOpen('0 0 300 200', 'ha-flag')}
  <defs>
    <filter id="ic-sa-sh" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="2.2" stdDeviation="2.2" flood-color="#000000" flood-opacity=".38"/>
    </filter>
  </defs>
  <g filter="url(#ic-sa-sh)">${TAEGEUKGI_BODY}</g>
</svg>`,

  /* ---------------------------------------------------------- 4. 화이트데이 막대사탕 */
  whiteday: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-wh-glow" cx="50%" cy="40%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".34"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ic-wh-base" cx="38%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#E4E0FF"/>
    </radialGradient>
    <linearGradient id="ic-wh-stick" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#FFD3E3"/>
    </linearGradient>
  </defs>
  <circle cx="29" cy="26" r="30" fill="url(#ic-wh-glow)"/>
  <!-- 막대 -->
  <path d="M35 41 L41.5 60.5" fill="none" stroke="url(#ic-wh-stick)" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M36.4 45.6 L37.8 49.8 M39 53 L40.4 57.2" fill="none" stroke="#FF8FB8" stroke-width="4.4" stroke-linecap="round" opacity=".85"/>
  <!-- 사탕 원 -->
  <circle cx="28" cy="25" r="17.2" fill="url(#ic-wh-base)"/>
  <g>
    <path d="M 28.00 8.50 A 16.5 16.5 0 0 1 43.07 18.29 L 42.80 21.45 L 41.35 24.30 L 39.45 26.51 L 37.29 28.02 L 35.06 28.83 L 32.94 29.00 L 31.07 28.60 L 29.60 27.76 L 28.59 26.67 L 28.09 25.59 Z" fill="#FF7FA8"/>
    <path d="M 43.69 19.90 A 16.5 16.5 0 0 1 39.04 37.26 L 35.95 37.97 L 32.79 37.48 L 30.10 36.35 L 28.00 34.77 L 26.54 32.90 L 25.72 30.93 L 25.53 29.03 L 25.86 27.37 L 26.60 26.08 L 27.47 25.27 Z" fill="#7FD1FF"/>
    <path d="M 37.70 38.35 A 16.5 16.5 0 0 1 19.75 39.29 L 18.12 36.57 L 17.61 33.41 L 17.85 30.51 L 18.71 28.02 L 20.03 26.05 L 21.66 24.67 L 23.40 23.90 L 25.08 23.70 L 26.54 24.00 L 27.58 24.58 Z" fill="#B9A6FF"/>
    <path d="M 18.30 38.35 A 16.5 16.5 0 0 1 11.86 21.57 L 13.94 19.18 L 16.79 17.72 L 19.62 17.05 L 22.26 17.10 L 24.54 17.75 L 26.36 18.86 L 27.63 20.28 L 28.33 21.83 L 28.50 23.30 L 28.27 24.47 Z" fill="#FFC2D8"/>
    <path d="M 12.31 19.90 A 16.5 16.5 0 0 1 26.28 8.59 L 29.19 9.83 L 31.46 12.09 L 32.97 14.58 L 33.74 17.10 L 33.83 19.47 L 33.33 21.54 L 32.37 23.19 L 31.12 24.34 L 29.77 24.95 L 28.59 25.09 Z" fill="#FFFFFF"/>
  </g>
  <circle cx="28" cy="25" r="17.2" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity=".85"/>
  <path d="M17.2 20.4 C19.8 14.4 25 11.2 30.4 11.2" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".75" stroke-linecap="round"/>
  <!-- 하늘색 리본 -->
  <path d="M35.4 46.2 C28.4 40 22.6 43 25.8 47.2 C28.2 50.4 33.4 49.4 35.4 46.2 Z" fill="#66CCFF" stroke="#2E9BE0" stroke-width=".7"/>
  <path d="M35.4 46.2 C42.4 40 48.2 43 45 47.2 C42.6 50.4 37.4 49.4 35.4 46.2 Z" fill="#3FB4F5" stroke="#2E9BE0" stroke-width=".7"/>
  <path d="M33 48.4 L29.4 56.2 M37.8 48.6 L40.2 55.6" fill="none" stroke="#66CCFF" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="35.4" cy="46.2" r="2.6" fill="#2E9BE0"/>
  <!-- 별 반짝이 -->
  <path d="M50 12 L50.9 14.8 L53.7 15.7 L50.9 16.6 L50 19.4 L49.1 16.6 L46.3 15.7 L49.1 14.8 Z" fill="#FFFFFF" opacity=".9"/>
  <circle cx="11" cy="30" r="1.2" fill="#FFFFFF" opacity=".8"/>
  <circle cx="54" cy="38" r="1" fill="#FFFFFF" opacity=".75"/>
</svg>`,

  /* ---------------------------------------------------------- 5. 근로자의 날 안전모 골드 배지 */
  worker: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-wo-bg" cx="50%" cy="32%" r="80%">
      <stop offset="0%" stop-color="#17605C"/>
      <stop offset="100%" stop-color="#062C2C"/>
    </radialGradient>
    <linearGradient id="ic-wo-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFEC9E"/>
      <stop offset="48%" stop-color="#F5C243"/>
      <stop offset="100%" stop-color="#B77D14"/>
    </linearGradient>
    <linearGradient id="ic-wo-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF0B0"/>
      <stop offset="50%" stop-color="#E7B339"/>
      <stop offset="100%" stop-color="#A87512"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="27" fill="url(#ic-wo-bg)" stroke="url(#ic-wo-rim)" stroke-width="2.6"/>
  <circle cx="32" cy="32" r="23.4" fill="none" stroke="#5FC7B8" stroke-width=".8" opacity=".55"/>
  <!-- 안전모 -->
  <path d="M13 37.6 C13 26 21 17.6 32 17.6 C43 17.6 51 26 51 37.6 Z" fill="url(#ic-wo-gold)" stroke="#8F5E0C" stroke-width=".7"/>
  <path d="M28.6 18.4 C29.6 16.4 34.4 16.4 35.4 18.4 L36.2 30.4 H27.8 Z" fill="#FFF2B8" opacity=".72"/>
  <path d="M22 36.6 C22 28 25 21.8 29.4 18.2" fill="none" stroke="#9B6A13" stroke-width="1.1" opacity=".55"/>
  <path d="M42 36.6 C42 28 39 21.8 34.6 18.2" fill="none" stroke="#9B6A13" stroke-width="1.1" opacity=".55"/>
  <rect x="9.5" y="36.2" width="45" height="6.8" rx="3.4" fill="url(#ic-wo-gold)" stroke="#8F5E0C" stroke-width=".7"/>
  <path d="M14.5 38.4 H22" fill="none" stroke="#FFF6CC" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
  <!-- 반짝임 -->
  <path d="M20 27 C21.8 22.6 25 19.8 28.6 18.8" fill="none" stroke="#FFF8D8" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
  <path d="M47.4 50 L48.2 52.4 L50.6 53.2 L48.2 54 L47.4 56.4 L46.6 54 L44.2 53.2 L46.6 52.4 Z" fill="#FFE9A8" opacity=".9"/>
  <circle cx="16.6" cy="49.6" r="1.3" fill="#FFE9A8" opacity=".8"/>
</svg>`,

  /* ---------------------------------------------------------- 6. 어린이날 풍선 2개 */
  child: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-ch-pink" cx="35%" cy="28%" r="80%">
      <stop offset="0%" stop-color="#FFA9C8"/>
      <stop offset="55%" stop-color="#FF5C93"/>
      <stop offset="100%" stop-color="#D91E5B"/>
    </radialGradient>
    <radialGradient id="ic-ch-yellow" cx="35%" cy="28%" r="80%">
      <stop offset="0%" stop-color="#FFF3A8"/>
      <stop offset="55%" stop-color="#FFD23F"/>
      <stop offset="100%" stop-color="#F09A16"/>
    </radialGradient>
  </defs>
  <!-- 끈 -->
  <path d="M25 38 C21.6 45.6 27 52.6 30 61" fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" opacity=".9"/>
  <path d="M45 33 C48.6 41.6 41.6 51.6 34.6 61" fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" opacity=".9"/>
  <!-- 노란 풍선 (뒤) -->
  <path d="M43.6 32.4 L48 33.8 L45.4 37.6 Z" fill="#E09A18"/>
  <ellipse cx="45.4" cy="20.8" rx="11.2" ry="13.2" fill="url(#ic-ch-yellow)" stroke="#FFE9A8" stroke-width=".8" stroke-opacity=".7"/>
  <ellipse cx="41.4" cy="15" rx="2.6" ry="4.2" fill="#FFFFFF" opacity=".55" transform="rotate(-24 41.4 15)"/>
  <!-- 분홍 풍선 (앞) -->
  <path d="M22 38 L26.8 38.6 L24.4 42.4 Z" fill="#C81C55"/>
  <ellipse cx="24.4" cy="24" rx="13.2" ry="15.2" fill="url(#ic-ch-pink)" stroke="#FFC2D8" stroke-width=".8" stroke-opacity=".75"/>
  <ellipse cx="19.4" cy="17.2" rx="3" ry="5" fill="#FFFFFF" opacity=".55" transform="rotate(-24 19.4 17.2)"/>
  <!-- 반짝이 -->
  <path d="M8.6 8.6 L9.4 11 L11.8 11.8 L9.4 12.6 L8.6 15 L7.8 12.6 L5.4 11.8 L7.8 11 Z" fill="#FFFFFF" opacity=".9"/>
  <circle cx="56" cy="40" r="1.5" fill="#FFFFFF" opacity=".85"/>
  <circle cx="33" cy="6.6" r="1.2" fill="#FFE9A8" opacity=".95"/>
</svg>`,

  /* ---------------------------------------------------------- 7. 현충일 조기 게양 태극기 */
  hyunchung: `${svgOpen('0 0 64 64')}
  <defs>
    <linearGradient id="ic-hy-pole" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="55%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#8A98AA"/>
    </linearGradient>
    <linearGradient id="ic-hy-finial" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFEC9E"/>
      <stop offset="100%" stop-color="#B77D14"/>
    </linearGradient>
    <filter id="ic-hy-sh" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="1.4" stdDeviation="1.4" flood-color="#000000" flood-opacity=".45"/>
    </filter>
  </defs>
  <!-- 깃봉·깃대 -->
  <circle cx="18.8" cy="6.4" r="3" fill="url(#ic-hy-finial)"/>
  <rect x="17.2" y="8.6" width="3.2" height="49" rx="1.6" fill="url(#ic-hy-pole)"/>
  <rect x="12.8" y="56.4" width="12" height="2.8" rx="1.4" fill="#94A3B8"/>
  <!-- 깃봉에서 깃면만큼(약 17) 내려 조기 게양 -->
  <g filter="url(#ic-hy-sh)">
    <g transform="translate(20.4 26) scale(0.08333)">${TAEGEUKGI_BODY}</g>
    <rect x="20.4" y="26" width="25" height="16.66" fill="none" stroke="#FFFFFF" stroke-width=".7" stroke-opacity=".45"/>
  </g>
  <!-- 깃면을 깃대에 잇는 끈 -->
  <path d="M20.4 27.2 H18.8 M20.4 41.4 H18.8" fill="none" stroke="#E2E8F0" stroke-width="1" opacity=".8"/>
</svg>`,

  /* ---------------------------------------------------------- 8. 광복절 태극기 */
  gwangbok: `${svgOpen('0 0 300 200', 'ha-flag')}
  <defs>
    <filter id="ic-gw-sh" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="2.2" stdDeviation="2.2" flood-color="#000000" flood-opacity=".38"/>
    </filter>
  </defs>
  <g filter="url(#ic-gw-sh)">${TAEGEUKGI_BODY}</g>
</svg>`,

  /* ---------------------------------------------------------- 9. 추석 보름달 */
  chuseok: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-cs-moon" cx="40%" cy="34%" r="75%">
      <stop offset="0%" stop-color="#FFFDF0"/>
      <stop offset="55%" stop-color="#FFEAAB"/>
      <stop offset="100%" stop-color="#F4C453"/>
    </radialGradient>
  </defs>
  <!-- 다층 후광 -->
  <circle cx="32" cy="26" r="24" fill="#FFF3C4" opacity=".08"/>
  <circle cx="32" cy="26" r="19" fill="#FFF3C4" opacity=".13"/>
  <circle cx="32" cy="26" r="15.6" fill="#FFF3C4" opacity=".2"/>
  <!-- 보름달 -->
  <circle cx="32" cy="26" r="13" fill="url(#ic-cs-moon)"/>
  <circle cx="26.8" cy="21.6" r="2.5" fill="#E7B850" opacity=".55"/>
  <circle cx="36" cy="28" r="3.2" fill="#E2B048" opacity=".5"/>
  <circle cx="29.6" cy="31.6" r="1.8" fill="#E7B850" opacity=".45"/>
  <circle cx="37.4" cy="20.4" r="1.3" fill="#E7B850" opacity=".4"/>
  <!-- 별빛 -->
  <g fill="#FFF3C4">
    <path d="M9 13 L9.8 15.4 L12.2 16.2 L9.8 17 L9 19.4 L8.2 17 L5.8 16.2 L8.2 15.4 Z" opacity=".95"/>
    <path d="M52 9 L52.8 11.4 L55.2 12.2 L52.8 13 L52 15.4 L51.2 13 L48.8 12.2 L51.2 11.4 Z" opacity=".9"/>
    <path d="M57 29 L57.5 30.5 L59 31 L57.5 31.5 L57 33 L56.5 31.5 L55 31 L56.5 30.5 Z" opacity=".85"/>
    <circle cx="14.4" cy="34" r="1" opacity=".8"/>
    <circle cx="47" cy="34.6" r="1.1" opacity=".75"/>
  </g>
  <!-- 밤구름 -->
  <path d="M3 55.6 C7 48 14.4 46.8 18.8 50.6 C21 44.6 29 43.2 32.4 48.2 C36.4 43.4 45 44.4 47.2 50.2 C52.6 47.8 59 50.2 60.6 55.6 Z" fill="#161647" opacity=".97"/>
  <path d="M36.4 51.4 C39 46.6 44.6 45.6 47.8 48.8 C50.8 45.6 56.4 46.4 58.8 51.4 Z" fill="#2B2B74" opacity=".9"/>
  <path d="M5.6 55.2 C9 50.4 14 48.6 18 50.2 C21 45.6 27.4 44.6 30.6 47.8" fill="none" stroke="#8E8EE0" stroke-width=".8" opacity=".55"/>
</svg>`,

  /* ---------------------------------------------------------- 10. 한글날 전통 인장 '가' */
  hangul: `${svgOpen('0 0 64 64')}
  <defs>
    <linearGradient id="ic-hg-seal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1C537C"/>
      <stop offset="55%" stop-color="#0E3352"/>
      <stop offset="100%" stop-color="#081F35"/>
    </linearGradient>
    <linearGradient id="ic-hg-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2FAFF"/>
      <stop offset="100%" stop-color="#9FC8E8"/>
    </linearGradient>
  </defs>
  <!-- 인장 몸체 -->
  <rect x="9" y="9" width="46" height="46" rx="10" fill="url(#ic-hg-seal)" stroke="url(#ic-hg-rim)" stroke-width="2.6"/>
  <rect x="14.2" y="14.2" width="35.6" height="35.6" rx="6" fill="none" stroke="#8FB8DD" stroke-width="1" opacity=".7"/>
  <!-- 네 모서리 장식 -->
  <g fill="#DCEBFA" opacity=".85">
    <circle cx="17.4" cy="17.4" r="1.2"/><circle cx="46.6" cy="17.4" r="1.2"/>
    <circle cx="17.4" cy="46.6" r="1.2"/><circle cx="46.6" cy="46.6" r="1.2"/>
  </g>
  <!-- 가 -->
  <g fill="none" stroke="#F7FBFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.6 23.6 H32.2 V42.4"/>
    <path d="M40.8 20.8 V45"/>
    <path d="M40.8 32.2 H48"/>
  </g>
  <ellipse cx="24" cy="19" rx="10" ry="4" fill="#FFFFFF" opacity=".10"/>
</svg>`,

  /* ---------------------------------------------------------- 11. 할로윈 잭오랜턴 */
  halloween: `${svgOpen('0 0 64 64')}
  <defs>
    <radialGradient id="ic-hw-glow" cx="50%" cy="55%" r="50%">
      <stop offset="0%" stop-color="#FFA726" stop-opacity=".62"/>
      <stop offset="55%" stop-color="#FF8C1A" stop-opacity=".22"/>
      <stop offset="100%" stop-color="#FF8C1A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ic-hw-body" cx="42%" cy="34%" r="72%">
      <stop offset="0%" stop-color="#FFC04D"/>
      <stop offset="50%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#B93E06"/>
    </radialGradient>
    <linearGradient id="ic-hw-stem" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8CC63F"/>
      <stop offset="100%" stop-color="#3D6B0C"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="36" r="31" fill="url(#ic-hw-glow)"/>
  <!-- 줄기 -->
  <path d="M30 22 C29.4 16.6 32 13 36.2 12.4 C34.8 15.8 35.2 19 35.6 22.4 Z" fill="url(#ic-hw-stem)"/>
  <path d="M35.8 13.4 C39.4 13.2 40.6 15.4 39.6 17.2" fill="none" stroke="#7CB324" stroke-width="1.6" stroke-linecap="round"/>
  <!-- 옆 호박 결 -->
  <ellipse cx="19.6" cy="37" rx="9.4" ry="13.6" fill="#E2600C"/>
  <ellipse cx="44.4" cy="37" rx="9.4" ry="13.6" fill="#D2540A"/>
  <!-- 가운데 몸통 -->
  <ellipse cx="32" cy="37" rx="14.6" ry="15.8" fill="url(#ic-hw-body)"/>
  <path d="M23.6 25.6 C19.8 30 19.2 38 22.6 44.6 M40.4 25.6 C44.2 30 44.8 38 41.4 44.6" fill="none" stroke="#A83604" stroke-width="1.1" opacity=".5"/>
  <!-- 반짝 하이라이트 -->
  <path d="M21.6 30 C23 25 26.4 22 30 21" fill="none" stroke="#FFE7B0" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
  <!-- 얼굴 -->
  <g fill="#FFE066" stroke="#FFF7C2" stroke-width=".7">
    <path d="M21.4 33.4 L27.6 31.4 L26.2 39 Z"/>
    <path d="M42.6 33.4 L36.4 31.4 L37.8 39 Z"/>
    <path d="M32 36.6 L29.8 40.6 H34.2 Z"/>
    <path d="M19.6 43.2 Q25.4 48.4 32 48.4 Q38.6 48.4 44.4 43.2 L41.6 46.2 L38.6 43.6 L35.6 47 L32 44 L28.4 47 L25.4 43.6 L22.4 46.2 Z"/>
  </g>
</svg>`,

  /* ---------------------------------------------------------- 12. 빼빼로데이 11자 빼빼로 */
  pepero: `${svgOpen('0 0 64 64')}
  <defs>
    <linearGradient id="ic-pe-choc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#8B5638"/>
      <stop offset="55%" stop-color="#5C3018"/>
      <stop offset="100%" stop-color="#3A1C0C"/>
    </linearGradient>
    <linearGradient id="ic-pe-pink" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFB3CE"/>
      <stop offset="55%" stop-color="#FF6B9E"/>
      <stop offset="100%" stop-color="#D93A74"/>
    </linearGradient>
    <linearGradient id="ic-pe-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF1B8"/>
      <stop offset="50%" stop-color="#F3C453"/>
      <stop offset="100%" stop-color="#B9811C"/>
    </linearGradient>
  </defs>
  <!-- 초코 빼빼로 -->
  <rect x="22" y="8" width="7.2" height="48" rx="3.6" fill="url(#ic-pe-choc)"/>
  <rect x="22" y="49" width="7.2" height="7" rx="3.4" fill="#EDCB93"/>
  <g fill="#F8E6C4">
    <ellipse cx="24.6" cy="15.4" rx="1.1" ry=".8"/><ellipse cx="27" cy="20.6" rx=".9" ry=".7"/>
    <ellipse cx="24.2" cy="26.4" rx="1" ry=".75"/><ellipse cx="27.2" cy="32.4" rx="1" ry=".7"/>
    <ellipse cx="24.4" cy="38.4" rx="1" ry=".8"/><ellipse cx="27" cy="44.4" rx=".9" ry=".7"/>
  </g>
  <path d="M23.8 12 V45" fill="none" stroke="#C89270" stroke-width="1" opacity=".5" stroke-linecap="round"/>
  <!-- 딸기 빼빼로 -->
  <rect x="35.2" y="8" width="7.2" height="48" rx="3.6" fill="url(#ic-pe-pink)"/>
  <rect x="35.2" y="49" width="7.2" height="7" rx="3.4" fill="#EDCB93"/>
  <g fill="#FFF1F6">
    <ellipse cx="37.8" cy="14.4" rx="1.1" ry=".8"/><ellipse cx="40.2" cy="19.6" rx=".9" ry=".7"/>
    <ellipse cx="37.4" cy="25.4" rx="1" ry=".75"/><ellipse cx="40.4" cy="31.4" rx="1" ry=".7"/>
    <ellipse cx="37.6" cy="37.4" rx="1" ry=".8"/><ellipse cx="40.2" cy="43.4" rx=".9" ry=".7"/>
  </g>
  <path d="M37 12 V45" fill="none" stroke="#FFE0EB" stroke-width="1" opacity=".7" stroke-linecap="round"/>
  <!-- 골드 리본 -->
  <path d="M32 46 C26 39.6 19.4 41.8 21.8 47 C23.8 51.4 29.4 50.4 32 46 Z" fill="url(#ic-pe-gold)" stroke="#8F6412" stroke-width=".7"/>
  <path d="M32 46 C38 39.6 44.6 41.8 42.2 47 C40.2 51.4 34.6 50.4 32 46 Z" fill="url(#ic-pe-gold)" stroke="#8F6412" stroke-width=".7"/>
  <path d="M31 49.4 L26.4 58 M33 49.4 L37.6 58" fill="none" stroke="#F3C453" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="32" cy="46" r="3.2" fill="url(#ic-pe-gold)" stroke="#8F6412" stroke-width=".8"/>
  <path d="M7.6 14 L8.4 16.4 L10.8 17.2 L8.4 18 L7.6 20.4 L6.8 18 L4.4 17.2 L6.8 16.4 Z" fill="#FFE9A8" opacity=".9"/>
  <circle cx="56.4" cy="24" r="1.3" fill="#FFE9A8" opacity=".85"/>
</svg>`,

  /* ---------------------------------------------------------- 13. 크리스마스 홀리 베리 */
  christmas: `${svgOpen('0 0 64 64')}
  <defs>
    <linearGradient id="ic-xm-leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4CAF50"/>
      <stop offset="55%" stop-color="#2E7D32"/>
      <stop offset="100%" stop-color="#17451B"/>
    </linearGradient>
    <radialGradient id="ic-xm-berry" cx="35%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#FF7A7A"/>
      <stop offset="55%" stop-color="#E53935"/>
      <stop offset="100%" stop-color="#A31515"/>
    </radialGradient>
  </defs>
  <!-- 잎 3장 -->
  <g transform="translate(31 51) rotate(-40)">
    <path d="M0 0 C-7 -5 -11 -13 -8 -22 C-4 -20 -1 -22 0 -27 C3 -22 6 -20 9 -22 C10 -13 6 -5 0 0 Z" fill="url(#ic-xm-leaf)" stroke="#A5D6A7" stroke-width=".8" stroke-opacity=".6"/>
    <path d="M0 -2 V-22 M0 -8 L-4.4 -12 M0 -14 L4.2 -18 M0 -14 L-4.2 -19" fill="none" stroke="#A5D6A7" stroke-width=".9" opacity=".7" stroke-linecap="round"/>
  </g>
  <g transform="translate(33 51) rotate(40)">
    <path d="M0 0 C-7 -5 -11 -13 -8 -22 C-4 -20 -1 -22 0 -27 C3 -22 6 -20 9 -22 C10 -13 6 -5 0 0 Z" fill="url(#ic-xm-leaf)" stroke="#A5D6A7" stroke-width=".8" stroke-opacity=".6"/>
    <path d="M0 -2 V-22 M0 -8 L-4.4 -12 M0 -14 L4.2 -18 M0 -14 L-4.2 -19" fill="none" stroke="#A5D6A7" stroke-width=".9" opacity=".7" stroke-linecap="round"/>
  </g>
  <g transform="translate(32 50) rotate(-2) scale(.84)">
    <path d="M0 0 C-7 -5 -11 -13 -8 -22 C-4 -20 -1 -22 0 -27 C3 -22 6 -20 9 -22 C10 -13 6 -5 0 0 Z" fill="url(#ic-xm-leaf)" stroke="#81C784" stroke-width=".8" stroke-opacity=".55"/>
    <path d="M0 -2 V-21" fill="none" stroke="#81C784" stroke-width=".9" opacity=".65" stroke-linecap="round"/>
  </g>
  <!-- 홀리 베리 -->
  <circle cx="32" cy="49" r="5.6" fill="url(#ic-xm-berry)"/>
  <circle cx="25" cy="53.4" r="5" fill="url(#ic-xm-berry)"/>
  <circle cx="39" cy="53.4" r="5" fill="url(#ic-xm-berry)"/>
  <circle cx="30.2" cy="46.8" r="1.5" fill="#FFFFFF" opacity=".55"/>
  <circle cx="23.4" cy="51.4" r="1.3" fill="#FFFFFF" opacity=".5"/>
  <circle cx="37.4" cy="51.4" r="1.3" fill="#FFFFFF" opacity=".5"/>
  <!-- 반짝이 -->
  <path d="M9 10 L9.8 12.4 L12.2 13.2 L9.8 14 L9 16.4 L8.2 14 L5.8 13.2 L8.2 12.4 Z" fill="#FFFFFF" opacity=".85"/>
  <circle cx="55" cy="14" r="1.4" fill="#FFFFFF" opacity=".8"/>
</svg>`,
}

/* ------------------------------------------------------------ 배경 장식 (400×110) */
const bdOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 110" preserveAspectRatio="xMidYMid slice">`

export const BACKDROPS = {
  /* 설날 — 금박 창살(격자) + 금박 구름 */
  seollal: `${bdOpen}
  <defs>
    <pattern id="bd-se-pat" width="46" height="46" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#F6C95A" stroke-width="1.1" opacity=".17">
        <rect x="1" y="1" width="44" height="44" rx="4"/>
        <path d="M23 1 V45 M1 23 H45"/>
        <rect x="8.5" y="8.5" width="29" height="29" rx="2"/>
        <path d="M23 8.5 V37.5 M8.5 23 H37.5"/>
      </g>
      <circle cx="23" cy="23" r="2.4" fill="none" stroke="#F6C95A" stroke-width="1.1" opacity=".2"/>
    </pattern>
    <radialGradient id="bd-se-glow" cx="78%" cy="38%" r="55%">
      <stop offset="0%" stop-color="#FFD98A" stop-opacity=".2"/>
      <stop offset="100%" stop-color="#FFD98A" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-se-pat)"/>
  <rect width="400" height="110" fill="url(#bd-se-glow)"/>
  <g fill="#F6C95A" opacity=".14">
    <path d="M250 100 C254 92 264 91 268 96 C272 87 286 87 290 96 C298 93 306 97 307 103 H246 C243 103 243 100 246 99 Z"/>
    <path d="M312 42 C315 36 323 35 326 39 C329 32 341 32 344 39 C350 37 357 40 358 45 H309 C307 45 307 43 309 42 Z"/>
    <path d="M196 30 C199 25 206 24 209 28 C212 22 222 22 225 28 C230 26 236 29 236 33 H194 C192 33 192 31 194 30 Z"/>
  </g>
</svg>`,

  /* 발렌타인데이 — 하트·코코아 도트 */
  valentine: `${bdOpen}
  <defs>
    <pattern id="bd-va-pat" width="42" height="42" patternUnits="userSpaceOnUse">
      <path d="M13 17 C13 12.6 7.4 11.6 6.4 16 C5.4 19.4 9.6 22.6 13 26 C16.4 22.6 20.6 19.4 19.6 16 C18.6 11.6 13 12.6 13 17 Z" fill="#FFB3C7" opacity=".16"/>
      <circle cx="31" cy="31" r="2.2" fill="#F7D6A8" opacity=".16"/>
      <circle cx="34" cy="9" r="1.3" fill="#FFB3C7" opacity=".22"/>
      <circle cx="7" cy="34" r="1.2" fill="#F7D6A8" opacity=".2"/>
      <circle cx="21" cy="6" r="1" fill="#FFB3C7" opacity=".2"/>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-va-pat)"/>
</svg>`,

  /* 삼일절 — 사선 빛줄기 */
  samil: `${bdOpen}
  <g fill="#A9CBFF">
    <polygon points="34,-10 64,-10 194,120 164,120" opacity=".06"/>
    <polygon points="152,-10 170,-10 300,120 282,120" opacity=".05"/>
    <polygon points="286,-10 322,-10 452,120 416,120" opacity=".06"/>
  </g>
  <g fill="#FFFFFF">
    <polygon points="96,-10 104,-10 234,120 226,120" opacity=".045"/>
    <polygon points="236,-10 246,-10 376,120 366,120" opacity=".04"/>
  </g>
</svg>`,

  /* 화이트데이 — 파스텔 별빛·반짝이 */
  whiteday: `${bdOpen}
  <defs>
    <pattern id="bd-wh-pat" width="46" height="46" patternUnits="userSpaceOnUse">
      <path d="M13 4 L14.6 10.4 L21 12 L14.6 13.6 L13 20 L11.4 13.6 L5 12 L11.4 10.4 Z" fill="#FFFFFF" opacity=".2"/>
      <path d="M35 26 L36 29.6 L39.6 30.6 L36 31.6 L35 35.2 L34 31.6 L30.4 30.6 L34 29.6 Z" fill="#FFE3F1" opacity=".24"/>
      <circle cx="27" cy="8" r="1.5" fill="#CDEBFF" opacity=".3"/>
      <circle cx="38" cy="18" r="1" fill="#FFFFFF" opacity=".3"/>
      <circle cx="7" cy="33" r="1.2" fill="#FFE3F1" opacity=".3"/>
      <circle cx="24" cy="40" r="1.1" fill="#CDEBFF" opacity=".28"/>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-wh-pat)"/>
</svg>`,

  /* 근로자의 날 — 다이아몬드 기하 패턴 */
  worker: `${bdOpen}
  <defs>
    <pattern id="bd-wo-pat" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M24 4 L44 24 L24 44 L4 24 Z" fill="none" stroke="#7FE3D4" stroke-width="1.2" opacity=".12"/>
      <path d="M24 14 L34 24 L24 34 L14 24 Z" fill="#7FE3D4" opacity=".055"/>
    </pattern>
    <radialGradient id="bd-wo-glow" cx="20%" cy="20%" r="60%">
      <stop offset="0%" stop-color="#7FE3D4" stop-opacity=".14"/>
      <stop offset="100%" stop-color="#7FE3D4" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-wo-pat)"/>
  <rect width="400" height="110" fill="url(#bd-wo-glow)"/>
</svg>`,

  /* 어린이날 — 구름·컨페티 */
  child: `${bdOpen}
  <defs>
    <pattern id="bd-ch-pat" width="52" height="46" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="9" r="2.1" fill="#FFFFFF" opacity=".3"/>
      <rect x="30" y="5" width="4.6" height="4.6" rx="1.2" fill="#FFE066" opacity=".5" transform="rotate(24 32 7)"/>
      <circle cx="45" cy="20" r="1.8" fill="#FFA9C8" opacity=".45"/>
      <rect x="16" y="30" width="3.8" height="3.8" rx="1" fill="#FFFFFF" opacity=".32" transform="rotate(-18 18 32)"/>
      <circle cx="36" cy="37" r="1.5" fill="#FFE066" opacity=".5"/>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-ch-pat)"/>
  <g fill="#FFFFFF" opacity=".17">
    <path d="M226 96 C232 86 246 85 251 92 C257 80 277 80 283 92 C294 88 305 94 306 102 H220 C216 102 220 98 226 96 Z"/>
    <path d="M316 34 C320 27 330 26 334 31 C338 22 353 22 357 31 C365 28 373 32 374 38 H312 C309 38 312 35 316 34 Z"/>
    <path d="M40 104 C44 98 52 97 56 101 C59 94 71 94 74 101 C80 99 87 102 87 107 H36 C34 107 37 105 40 104 Z" opacity=".75"/>
  </g>
</svg>`,

  /* 현충일 — 절제된 사선 텍스처 */
  hyunchung: `${bdOpen}
  <defs>
    <pattern id="bd-hy-pat" width="12" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 12 L12 0" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".045"/>
    </pattern>
    <linearGradient id="bd-hy-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".05"/>
      <stop offset="100%" stop-color="#000000" stop-opacity=".12"/>
    </linearGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-hy-pat)"/>
  <rect width="400" height="110" fill="url(#bd-hy-v)"/>
</svg>`,

  /* 광복절 — 태양광선·희망 빛무늬 */
  gwangbok: `${bdOpen}
  <defs>
    <radialGradient id="bd-gw-sun" cx="86%" cy="22%" r="70%">
      <stop offset="0%" stop-color="#FFE9A8" stop-opacity=".34"/>
      <stop offset="42%" stop-color="#FFD36B" stop-opacity=".1"/>
      <stop offset="100%" stop-color="#FFD36B" stop-opacity="0"/>
    </radialGradient>
    <pattern id="bd-gw-dots" width="44" height="44" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="10" r="1.2" fill="#FFFFFF" opacity=".2"/>
      <circle cx="30" cy="26" r="1" fill="#FFE9A8" opacity=".3"/>
      <circle cx="18" cy="38" r=".9" fill="#FFFFFF" opacity=".18"/>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-gw-dots)"/>
  <g fill="#FFE9A8">
    <polygon points="344,24 400,-8 400,14" opacity=".08"/>
    <polygon points="344,24 400,30 400,58" opacity=".065"/>
    <polygon points="344,24 400,76 400,116" opacity=".075"/>
    <polygon points="344,24 358,110 326,110" opacity=".06"/>
    <polygon points="344,24 300,110 252,110" opacity=".055"/>
    <polygon points="344,24 220,66 200,40" opacity=".05"/>
  </g>
  <rect width="400" height="110" fill="url(#bd-gw-sun)"/>
</svg>`,

  /* 추석 — 별빛 + 밤구름 실루엣 */
  chuseok: `${bdOpen}
  <defs>
    <pattern id="bd-cs-pat" width="74" height="62" patternUnits="userSpaceOnUse">
      <circle cx="10" cy="12" r="1.1" fill="#FFF3C4" opacity=".5"/>
      <path d="M28 8 L29 11.4 L32.4 12.4 L29 13.4 L28 16.8 L27 13.4 L23.6 12.4 L27 11.4 Z" fill="#FFF3C4" opacity=".62"/>
      <circle cx="52" cy="22" r=".9" fill="#FFFFFF" opacity=".45"/>
      <circle cx="38" cy="38" r="1.3" fill="#FFF3C4" opacity=".45"/>
      <path d="M64 44 L64.7 46 L66.7 46.7 L64.7 47.4 L64 49.4 L63.3 47.4 L61.3 46.7 L63.3 46 Z" fill="#FFF3C4" opacity=".5"/>
      <circle cx="14" cy="50" r=".9" fill="#FFFFFF" opacity=".38"/>
      <circle cx="58" cy="10" r=".8" fill="#FFFFFF" opacity=".4"/>
    </pattern>
    <linearGradient id="bd-cs-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2B2B78"/>
      <stop offset="100%" stop-color="#11113C"/>
    </linearGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-cs-pat)"/>
  <path d="M0 110 V92 C22 86 44 90 60 96 C78 84 108 84 124 96 C142 86 176 84 196 96 C218 84 250 88 268 98 C288 88 320 88 340 98 C360 90 384 90 400 96 V110 Z" fill="url(#bd-cs-cloud)" opacity=".92"/>
  <path d="M0 96 C22 90 44 93 60 99 M124 99 C142 89 176 88 196 99 M268 101 C288 91 320 91 340 101" fill="none" stroke="#7E7ED4" stroke-width="1" opacity=".45"/>
</svg>`,

  /* 한글날 — 훈민정음 자모(ㄱㄴㄷㄹㅁ) 워터마크 */
  hangul: `${bdOpen}
  <defs>
    <pattern id="bd-hg-pat" width="104" height="72" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#D6ECFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".11">
        <path d="M8 10 H24 V26" transform="rotate(-8 16 18)"/>
        <path d="M36 6 V22 H52" transform="rotate(6 44 14)"/>
        <path d="M70 12 H55 V28 H70" transform="rotate(-5 62 20)"/>
        <path d="M14 44 H30 V53 H14 V62 H30" transform="rotate(7 22 53)"/>
        <rect x="56" y="44" width="16" height="15" rx="1.5" transform="rotate(-6 64 51)"/>
        <path d="M84 44 H96 V64" opacity=".7" transform="rotate(9 90 54)"/>
      </g>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-hg-pat)"/>
</svg>`,

  /* 할로윈 — 보름달·박쥐·거미줄 실루엣 */
  halloween: `${bdOpen}
  <defs>
    <pattern id="bd-hw-pat" width="88" height="70" patternUnits="userSpaceOnUse">
      <circle cx="14" cy="14" r="1" fill="#FFE066" opacity=".4"/>
      <circle cx="56" cy="44" r="1.2" fill="#FFFFFF" opacity=".3"/>
      <path d="M40 8 L40.8 10.6 L43.4 11.4 L40.8 12.2 L40 14.8 L39.2 12.2 L36.6 11.4 L39.2 10.6 Z" fill="#FFE066" opacity=".42"/>
    </pattern>
    <radialGradient id="bd-hw-moon" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#FFF3C4" stop-opacity=".22"/>
      <stop offset="100%" stop-color="#FFF3C4" stop-opacity=".06"/>
    </radialGradient>
    <linearGradient id="bd-hw-web" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".2"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity=".04"/>
    </linearGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-hw-pat)"/>
  <circle cx="322" cy="34" r="24" fill="url(#bd-hw-moon)"/>
  <circle cx="322" cy="34" r="17" fill="#FFF3C4" opacity=".12"/>
  <!-- 박쥐 -->
  <g fill="#0B0418" opacity=".5">
    <path d="M252 28 C246 22 238 21 232 25 C235 26 236 29 235 32 C240 29 245 30 248 34 C249 32 251 31 252 31 C253 31 255 32 256 34 C259 30 264 29 269 32 C268 29 269 26 272 25 C266 21 258 22 252 28 Z"/>
    <path d="M152 52 C148 48 142 47 138 50 C140 51 141 53 140 55 C144 53 147 54 149 57 C150 55 151 55 152 55 C153 55 154 55 155 57 C157 54 160 53 164 55 C163 53 164 51 166 50 C162 47 156 48 152 52 Z"/>
    <path d="M356 74 C352 71 347 70 344 72 C345 73 346 75 345 76 C348 75 351 76 352 78 C353 77 354 77 356 77 C357 77 358 78 359 79 C361 77 363 76 366 77 C365 75 366 73 367 72 C364 70 359 71 356 74 Z" opacity=".8"/>
  </g>
  <!-- 거미줄 (오른쪽 위 모서리) -->
  <g fill="none" stroke="url(#bd-hw-web)" stroke-width=".9">
    <path d="M400 0 L330 0 M400 0 L400 48 M400 0 L352 48 M400 0 L316 28 M400 0 L372 68"/>
    <path d="M372 0 Q374 15 362 24 Q352 32 352 48 M348 0 Q352 24 332 38 Q322 46 326 58 M384 0 Q390 30 372 68"/>
  </g>
</svg>`,

  /* 빼빼로데이 — 크림 사선·도트 */
  pepero: `${bdOpen}
  <defs>
    <pattern id="bd-pe-pat" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M-4 36 L36 -4 M6 46 L46 6" fill="none" stroke="#FFE2B8" stroke-width="5" opacity=".055"/>
      <circle cx="9" cy="9" r="1.5" fill="#FFE2B8" opacity=".16"/>
      <circle cx="27" cy="26" r="1.3" fill="#FFB3C7" opacity=".16"/>
    </pattern>
  </defs>
  <rect width="400" height="110" fill="url(#bd-pe-pat)"/>
</svg>`,

  /* 크리스마스 — 6각 결정 눈송이 패턴 */
  christmas: `${bdOpen}
  <defs>
    <pattern id="bd-xm-pat" width="66" height="66" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity=".17">
        <g transform="translate(33 33)">
          <path d="M0 -19 V19"/>
          <path d="M0 -12 L-5.4 -17.4 M0 -12 L5.4 -17.4 M0 -5 L-4 -9 M0 -5 L4 -9 M0 12 L-5.4 17.4 M0 12 L5.4 17.4 M0 5 L-4 9 M0 5 L4 9"/>
          <g transform="rotate(60)">
            <path d="M0 -19 V19"/>
            <path d="M0 -12 L-5.4 -17.4 M0 -12 L5.4 -17.4 M0 -5 L-4 -9 M0 -5 L4 -9 M0 12 L-5.4 17.4 M0 12 L5.4 17.4 M0 5 L-4 9 M0 5 L4 9"/>
          </g>
          <g transform="rotate(120)">
            <path d="M0 -19 V19"/>
            <path d="M0 -12 L-5.4 -17.4 M0 -12 L5.4 -17.4 M0 -5 L-4 -9 M0 -5 L4 -9 M0 12 L-5.4 17.4 M0 12 L5.4 17.4 M0 5 L-4 9 M0 5 L4 9"/>
          </g>
        </g>
      </g>
      <circle cx="5" cy="6" r="1.2" fill="#FFFFFF" opacity=".2"/>
      <circle cx="61" cy="58" r="1" fill="#FFFFFF" opacity=".18"/>
      <circle cx="10" cy="60" r=".9" fill="#FFFFFF" opacity=".16"/>
      <circle cx="58" cy="8" r="1.1" fill="#FFFFFF" opacity=".18"/>
    </pattern>
    <radialGradient id="bd-xm-glow" cx="50%" cy="20%" r="70%">
      <stop offset="0%" stop-color="#FF8A80" stop-opacity=".2"/>
      <stop offset="100%" stop-color="#FF8A80" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="110" fill="url(#bd-xm-pat)"/>
  <rect width="400" height="110" fill="url(#bd-xm-glow)"/>
</svg>`,
}

/* ------------------------------------------------------------ 산타모자 (로고 모서리) */
export const SANTA_HAT = `${svgOpen('0 0 48 40', 'ha-santa')}
  <defs>
    <linearGradient id="ic-xm-hat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F44336"/>
      <stop offset="65%" stop-color="#D32F2F"/>
      <stop offset="100%" stop-color="#A31515"/>
    </linearGradient>
  </defs>
  <!-- 모자 -->
  <path d="M8 30 C6 19 14 8 31 5 C24.4 9.4 22.4 18 25.6 30 Z" fill="url(#ic-xm-hat)" stroke="#8E1010" stroke-width=".7"/>
  <path d="M14.4 15 C17 11.4 21 9 25.4 8" fill="none" stroke="#FF9E9E" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>
  <!-- 흰 털 장식 -->
  <path d="M4.6 29.4 C11.4 25.4 23.6 26.2 31.4 30.2 C32.4 33.4 30.4 36.4 26.4 36.4 C19.4 34.6 12.6 34.6 6.4 35.4 C3.6 34.4 3.2 31.4 4.6 29.4 Z" fill="#FFFFFF" stroke="#D7DEE8" stroke-width=".7"/>
  <path d="M8 32.4 C13.4 31.2 20.4 31.6 26 33.6" fill="none" stroke="#D7DEE8" stroke-width="1" opacity=".8" stroke-linecap="round"/>
  <!-- 방울 -->
  <circle cx="35" cy="7.4" r="5.4" fill="#FFFFFF" stroke="#D7DEE8" stroke-width=".7"/>
  <circle cx="33.6" cy="5.8" r="1.5" fill="#EDF2F7"/>
</svg>`

/** 헤더 아이콘 SVG 문자열 */
export function getHolidayIconSvg(id) {
  return ICONS[id] || ''
}

/** 헤더 배경 장식 SVG 문자열 */
export function getHolidayBackdropSvg(id) {
  return BACKDROPS[id] || ''
}
