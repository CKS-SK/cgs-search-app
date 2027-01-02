export const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
)

export const AdminIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2 4.5 6.4v5.1c0 4.3 3.1 7.6 7.5 9.3 4.4-1.7 7.5-5 7.5-9.3V6.4L12 3.2Z" />
    <path d="M9.2 12.2 11.3 14.3 15 10.6" />
  </svg>
)

export const RemoteIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="7.5" y="2.5" width="9" height="19" rx="3" />
    <circle cx="12" cy="6.6" r="1.5" />
    <path d="M10 11h4M10 14h4M10 17h4" />
  </svg>
)

export const BranchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
)

export const ContactIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.2 3.8 9.8 8.5 8 10.6c1 2.3 3.1 4.4 5.4 5.4l2.1-1.8 4.7 2.6-.9 3.2c-.2.7-.9 1.1-1.6 1C10.6 20 4 13.4 3 6.3c-.1-.7.3-1.4 1-1.6l3.2-.9Z" />
  </svg>
)

// RNID — 아파트 건물과 단자(회선)를 함께 나타내는 아이콘
export const RnidIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 21V7.4L12 3l7 4.4V21" />
    <path d="M3.2 21h17.6" />
    <path d="M8.8 9h1.8M13.4 9h1.8M8.8 12.4h1.8M13.4 12.4h1.8" />
    <path d="M9.6 21v-4.4h4.8V21" />
    <circle cx="18.4" cy="5.6" r="1.5" />
  </svg>
)

// 정책 — 접힌 모서리가 있는 문서 아이콘
export const PolicyIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 3h7.6L18 7.4V21H6V3Z" />
    <path d="M13.4 3v4.6H18" />
    <path d="M9 12h6M9 15.6h4.2" />
  </svg>
)

// 설정(관리자) — 상단 우측 원형 버튼 안의 톱니바퀴
export const GearIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="3.1" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
)

// 내 정보(회원) — 상단 우측 원형 버튼 안의 사람 아이콘
// viewBox를 거의 가득 채워 다른 헤더 아이콘과 크기가 맞도록 그립니다.
export const UserIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="7.6" r="4.1" />
    <path d="M4.2 20.6c.6-3.9 3.6-6.2 7.8-6.2s7.2 2.3 7.8 6.2" />
  </svg>
)

/* ----------------------------------------------------------------
   하단 탭바 전용 솔리드(채움) 아이콘 — viewBox 24x24를 여백 없이 꽉 채운다.
   (본문에서 쓰는 라인 아이콘과 분리해 기존 화면이 깨지지 않게 함)
   ---------------------------------------------------------------- */

// 검색 — 돋보기 솔리드(렌즈 컷아웃 + 두꺼운 손잡이)
export const TabSearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10.2 1.2a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z"
    />
    <path d="M15.04 18.08 18.08 15.04 23.32 20.28 20.28 23.32Z" />
    <circle cx="21.8" cy="21.8" r="2.15" />
    <circle cx="17.3" cy="17.3" r="2.15" />
  </svg>
)

// 리모컨 코드 — 둥근 리모컨 바디 솔리드(전원·버튼 컷아웃)
export const TabRemoteIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10 1h4a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5Zm2 2.6a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM9.3 11.45a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm5.4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3ZM9.3 15.45a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm5.4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"
    />
  </svg>
)

// RNID — 카드 칩 솔리드(가로 라인·점 컷아웃)
export const TabRnidIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5 3.5h14a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4Zm1.1 3.7a.9.9 0 0 0 0 1.8h5.8a.9.9 0 0 0 0-1.8H6.1Zm0 7.8a.9.9 0 0 0 0 1.8h3.8a.9.9 0 0 0 0-1.8H6.1Zm11.7-8.35a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Zm0 7.8a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Z"
    />
  </svg>
)

// 정책 — 문서 솔리드(가로 텍스트 줄 3개 컷아웃, 접힌 모서리)
export const TabPolicyIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.4 1.5h9.3L21 8.1v11.1a3.3 3.3 0 0 1-3.3 3.3H6.3A3.3 3.3 0 0 1 3 19.2V4.8a3.3 3.3 0 0 1 3.3-3.3Zm2.3 8.7a.9.9 0 0 0 0 1.8h8.6a.9.9 0 0 0 0-1.8H7.7Zm0 4a.9.9 0 0 0 0 1.8h8.6a.9.9 0 0 0 0-1.8H7.7Zm0 4a.9.9 0 0 0 0 1.8h5.6a.9.9 0 0 0 0-1.8H7.7Z"
    />
  </svg>
)

// 지점 안내 — 위치 핀 솔리드(가운데 원 컷아웃)
export const TabBranchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 1.2c-5.5 0-9.3 4-9.3 9 0 6.3 7.5 12.1 8.7 13 .4.3.8.3 1.2 0 1.2-.9 8.7-6.7 8.7-13 0-5-3.8-9-9.3-9Zm0 5.5a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z"
    />
  </svg>
)

// 연락처 — 스마트폰 솔리드(화면·홈버튼 컷아웃)
export const TabContactIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.2.8h7.6a3.6 3.6 0 0 1 3.6 3.6v15.2a3.6 3.6 0 0 1-3.6 3.6H8.2a3.6 3.6 0 0 1-3.6-3.6V4.4A3.6 3.6 0 0 1 8.2.8Zm.3 3.4a1.3 1.3 0 0 0-1.3 1.3v10.8a1.3 1.3 0 0 0 1.3 1.3h7a1.3 1.3 0 0 0 1.3-1.3V5.5a1.3 1.3 0 0 0-1.3-1.3h-7Zm3.5 15a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"
    />
  </svg>
)

// GPS 「거리순」 — 채움형 위치 핀(가운데 홀 뚫림, evenodd) + 핀을 감싸는 바닥 착지 링 (5번 시안)
// 원 색(currentColor)을 그대로 따라가며, 작게(12~18px) 그려도 핀·홀·링이 또렷하게 보이도록 두껍게 잡았습니다.
export const GpsPinRingIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2.6a6.2 6.2 0 0 0-6.2 6.2c0 4.1 4.6 7.7 5.55 8.8.36.43 1.14.43 1.5 0 .95-1.1 5.55-4.7 5.55-8.8A6.2 6.2 0 0 0 12 2.6Zm0 3.7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"
    />
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5.23 20.42A7.2 2.4 0 1 1 18.77 20.42"
    />
  </svg>
)

export const CloseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

export const ImageIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <circle cx="8.5" cy="10" r="1.6" />
    <path d="m4 17 4.6-4.4 3.3 3.1L15.4 12l4.6 5" />
  </svg>
)
