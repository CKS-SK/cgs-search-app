import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

/* Service Worker 등록 (PWA 설치 조건 + 오프라인 캐시)
   - GitHub Pages 하위 경로(/cgs-search-app/)에서도 맞도록 BASE_URL 기준으로 계산합니다.
   - 네이티브 앱(WebView)·file:// 등 https/http 가 아닌 환경에서는 건너뜁니다. */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  if (!/^https?:$/.test(window.location.protocol)) return
  // 네이티브 앱(Capacitor WebView)은 APK 업데이트 후 옛 번들이 캐시에 남지 않도록 등록하지 않습니다.
  if (window.Capacitor?.isNativePlatform?.()) return

  const swUrl = new URL(`${import.meta.env.BASE_URL}sw.js`, document.baseURI).href
  navigator.serviceWorker
    .register(swUrl, { scope: './' })
    .then((registration) => {
      registration.update?.()
    })
    .catch((error) => {
      console.warn('[PWA] Service Worker 등록 실패:', error)
    })
}

if (document.readyState === 'complete') {
  registerServiceWorker()
} else {
  window.addEventListener('load', registerServiceWorker, { once: true })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
