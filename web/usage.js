// Tells us how the screens feel: speed, time taken and refusals. Fixed names and numbers only, never who, what shop or what was typed.
const waiting = [], began = {}
const inside = /Instagram/.test(navigator.userAgent) ? 'instagram' : /FBAN|FBAV/.test(navigator.userAgent) ? 'facebook' : /WhatsApp/.test(navigator.userAgent) ? 'whatsapp' : matchMedia('(display-mode: standalone)').matches ? 'installed' : 'browser'
/** The kind of screen, such as "order" or "studio_chats". Never the address itself, because a private link is in it. */
function screenName() {
  const [a = '', b = '', c = ''] = location.pathname.slice(1).split('/'), known = (x, list, or) => list.includes(x) ? x : or
  if (a.startsWith('@')) return known(b, ['item', 'order', 'ask'], 'shop')
  if (a === 'studio') return `studio_${known(c, ['home', 'orders', 'order', 'quote', 'chats', 'chat', 'items', 'item', 'more', 'setup'], 'start')}`
  return a === 'o' ? known(c, ['pay', 'check'], 'my_order') : { q: 'my_price', c: 'my_chat', orders: 'my_orders', admin: 'admin' }[a] ?? 'front'
}
export function note(event, value = 1, detail, screen = screenName()) { if (waiting.length < 50) waiting.push({ event, value: Math.round(value), detail, screen, place: inside, wide: innerWidth >= 900 }) }
/** Starts a clock, and stops it when the thing is done. It lives in this tab only. */
export const clockOn = what => { began[what] = performance.now() }
export const clockOff = what => { if (began[what] !== undefined) note(what, Math.min(3600, (performance.now() - began[what]) / 1000)); delete began[what] }

// Loading is judged for the screen that was opened first. Screens reached later inside the app would look like a very slow load.
const first = location.pathname, opened = screenName(); let load = 0, tap = 0, jump = 0
const watch = (type, f, more) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true, ...more }) } catch { /* an older browser. We just know less. */ } }
watch('largest-contentful-paint', e => { if (location.pathname === first) load = e.startTime })
watch('event', e => { if (e.interactionId) tap = Math.max(tap, e.duration) }, { durationThreshold: 40 })
watch('layout-shift', e => { if (!e.hadRecentInput && location.pathname === first) jump += e.value })
addEventListener('error', () => note('broken')); addEventListener('unhandledrejection', () => note('broken'))
let told = false
addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return
  if (!told && load) { told = true; note('load_ms', Math.min(60_000, load), undefined, opened); note('jump', Math.min(10_000, jump * 1000), undefined, opened) }
  if (tap) { note('tap_ms', Math.min(60_000, tap)); tap = 0 }
  if (waiting.length) navigator.sendBeacon('/api/usage', new Blob([JSON.stringify({ events: waiting.splice(0) })], { type: 'application/json' }))
})
