/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// Notificaciones push (FCM manda los datos en `data`)
self.addEventListener('push', e => {
  let p: any = {}
  try { p = e.data?.json() ?? {} } catch { p = { body: e.data?.text() } }
  const d = p.data ?? p.notification ?? p
  e.waitUntil(self.registration.showNotification(d.title || 'Safe Place', {
    body: d.body || '', tag: d.tag, icon: '/icon-v2-192.png', badge: '/icon-v2-192.png', data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const c = all[0] as WindowClient | undefined
    if (c) { c.postMessage({ go: new URL(url).searchParams.get('go') }); return c.focus() }
    return self.clients.openWindow(url)
  })())
})
