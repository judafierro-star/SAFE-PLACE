/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { rango } from './logic/caja'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
// Paquete con hora: sus archivos salen de la copia guardada (src/firebase/caja.ts), nunca de internet
registerRoute(({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/caja/'), async ({ url, request }) => {
  if (url.pathname === '/caja/_/ok') return new Response('ok', { headers: { 'x-caja': '1' } })
  if (url.pathname.startsWith('/caja/_/')) return new Response('', { status: 404 })
  const c = await caches.open('caja')
  let r = await c.match(url.pathname)
  // los videos pueden venir todavía en camino
  for (let i = 0; !r && /\.mp4$/.test(url.pathname) && i < 40; i++) { await new Promise(f => setTimeout(f, 1000)); r = await c.match(url.pathname) }
  if (!r) return new Response('', { status: 404 })
  const h = request.headers.get('range'); if (!h) return r
  const b = await r.blob(), g = rango(h, b.size), t = r.headers.get('Content-Type') ?? ''
  if (!g) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } })
  return new Response(b.slice(g[0], g[1] + 1, t), { status: 206, headers: { 'Content-Type': t, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${g[0]}-${g[1]}/${b.size}`, 'Content-Length': String(g[1] - g[0] + 1) } })
})
// Nuestra ruta (public/ruta): va aparte para no pesar en la instalación. Lo ya visto queda guardado y abre sin internet.
registerRoute(({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/ruta/'), async ({ request, url }) => {
  const c = await caches.open('ruta'), fija = /^\/ruta\/(f|c)\/|\.woff2$|\/pdf\./.test(url.pathname), hay = await c.match(url.pathname)
  if (hay && fija) return hay
  try {
    const r = await fetch(request.mode === 'navigate' ? url.pathname : request)
    if (r.ok) await c.put(url.pathname, r.clone()).catch(() => {})
    return r
  } catch (e) { if (hay) return hay; throw e }
})
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/ruta\//] }))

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
