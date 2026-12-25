/* PlainSight service worker (round 37): installable + offline.
   Strategy, chosen so a new deploy is never masked by a stale shell:
   - navigations: network-first, cache fallback (offline still opens)
   - hashed assets + fonts + icons: cache-first / stale-while-revalidate
   Only same-origin GET requests are handled; nothing is sent anywhere. */
const VERSION = 'plainsight-v37'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone()
          caches.open(VERSION).then(cache => cache.put('./index.html', copy))
          return response
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    )
    return
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: false }).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(VERSION).then(cache => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
