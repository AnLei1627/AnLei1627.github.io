// 2026-12-09 起不再有測試版：舊的 tutorboard-test/ 離線快取（service worker）自己解除，
// 開著的分頁轉到 /tutorboard/。不刪快取：同網域的快取正式站也在用。
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.registration.unregister()
      for (const c of await self.clients.matchAll({ type: 'window' })) {
        const u = new URL(c.url)
        c.navigate('/tutorboard/' + u.search + u.hash).catch(() => {})
      }
    })(),
  )
})
