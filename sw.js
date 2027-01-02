/* ===================================================================
   ㅊㄱㅅ 자료검색 — Service Worker
   - PWA 설치 조건(Service Worker + fetch 핸들러) 충족
   - 앱 셸(index.html, 아이콘, manifest)과 해시된 번들(assets/*.js, *.css)을 캐시
   - GitHub Pages 하위 경로(/cgs-search-app/)와 루트 배포 모두에서 동작하도록
     모든 주소는 등록 범위(self.registration.scope) 기준 상대 경로로 계산합니다.
   =================================================================== */

const CACHE_VERSION = 'cgs-search-v58'
const SHELL_FILES = ['', 'index.html', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'store-icon-512.png']

const scopeUrl = (path = '') => new URL(path, self.registration.scope).href

/** index.html 안의 <script src>·<link href> 주소를 읽어 해시된 번들까지 미리 캐시합니다. */
async function precacheBuildAssets(cache) {
  const indexUrl = scopeUrl('index.html')
  let html = ''
  try {
    const response = await fetch(indexUrl, { cache: 'no-cache' })
    if (response.ok) {
      html = await response.text()
      const headers = { 'Content-Type': 'text/html; charset=utf-8' }
      await cache.put(indexUrl, new Response(html, { headers }))
      await cache.put(scopeUrl(''), new Response(html, { headers }))
    }
  } catch (error) {
    // 오프라인이거나 첫 설치 시 네트워크 실패 — 셸 캐시만으로 동작합니다.
  }

  const origin = self.location.origin
  const targets = new Set()
  const pattern = /(?:src|href)="([^"]+)"/g
  let match
  while ((match = pattern.exec(html))) {
    let url
    try {
      url = new URL(match[1], indexUrl)
    } catch (error) {
      continue
    }
    if (url.origin !== origin) continue
    if (!url.href.startsWith(self.registration.scope)) continue
    targets.add(url.href)
  }

  await Promise.all(
    [...targets].map(async (href) => {
      try {
        const cached = await cache.match(href)
        if (cached) return
        const response = await fetch(href, { cache: 'reload' })
        if (response.ok) await cache.put(href, response)
      } catch (error) {
        // 개별 자산 실패는 무시 (런타임 캐시가 나중에 채웁니다)
      }
    })
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION)
      await Promise.all(
        SHELL_FILES.map(async (path) => {
          try {
            const request = new Request(scopeUrl(path), { cache: 'reload' })
            const response = await fetch(request)
            if (response.ok) await cache.put(scopeUrl(path), response)
          } catch (error) {
            // 항목별 실패는 무시
          }
        })
      )
      await precacheBuildAssets(cache)
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
      await self.clients.claim()
    })()
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING' || event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

/** 캐시에 있는 응답을 먼저 주고, 뒤에서 최신본으로 조용히 갱신합니다. (정책 이미지·아이콘 등 고정 이름 자산) */
async function cacheFirstWithRefresh(request) {
  const cache = await caches.open(CACHE_VERSION)
  const cached = await cache.match(request, { ignoreSearch: true })
  if (cached) {
    fetch(request)
      .then((response) => (response.ok ? cache.put(request, response.clone()) : null))
      .catch(() => null)
    return cached
  }
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  } catch (error) {
    return cached || Response.error()
  }
}

/** 파일 이름에 해시가 붙은 번들(/assets/*.js, *.css)인지 — 내용이 바뀌면 이름도 바뀌므로 재확인 없이 캐시를 그대로 씁니다. */
function isHashedAsset(url) {
  let scopePath = '/'
  try {
    scopePath = new URL(self.registration.scope).pathname
  } catch (error) {
    scopePath = '/'
  }
  return url.pathname.startsWith(`${scopePath}assets/`) && /\.(js|css)$/.test(url.pathname)
}

/** 해시된 번들 전용 Cache-First (v58) — 한 번 받은 청크는 네트워크 요청 없이 즉시 반환 */
async function cacheFirstImmutable(request) {
  const cache = await caches.open(CACHE_VERSION)
  const cached = await cache.match(request, { ignoreSearch: true })
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  } catch (error) {
    return Response.error()
  }
}

/** 페이지 이동은 네트워크 우선 → 실패하면 캐시된 앱 셸로 오프라인 동작 */
async function navigationNetworkFirst(request) {
  const cache = await caches.open(CACHE_VERSION)
  try {
    const response = await fetch(request)
    if (response.ok) {
      const html = await response.clone().text()
      const headers = { 'Content-Type': 'text/html; charset=utf-8' }
      await cache.put(scopeUrl('index.html'), new Response(html, { headers }))
      await cache.put(scopeUrl(''), new Response(html, { headers }))
    }
    return response
  } catch (error) {
    const cached = (await cache.match(scopeUrl('index.html'))) || (await cache.match(scopeUrl('')))
    return cached || Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch (error) {
    return
  }

  // 외부(Supabase, 이미지 CDN 등)는 서비스 워커가 가로채지 않습니다.
  if (url.origin !== self.location.origin) return

  const inScope = url.href.startsWith(self.registration.scope)
  const isServiceWorker = url.pathname.endsWith('/sw.js')

  if (isServiceWorker) return

  if (request.mode === 'navigate') {
    event.respondWith(navigationNetworkFirst(request))
    return
  }

  // 해시된 번들(첫 화면 엔트리 + 탭별 청크 assets/*.js, *.css)은 Cache-First 로 즉시 꺼내 쓰고,
  // 정책 이미지(policies/*.png)·아이콘처럼 이름이 고정된 자산은 즉시 캐시 반환 + 백그라운드 갱신입니다.
  // (index.html·페이지 이동은 위에서 Network-First 로 배포를 놓치지 않습니다)
  if (inScope && !url.pathname.endsWith('.html')) {
    if (isHashedAsset(url)) event.respondWith(cacheFirstImmutable(request))
    else event.respondWith(cacheFirstWithRefresh(request))
  }
})
