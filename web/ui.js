// What every screen shares: making elements, calling the server, wording, photos, sheets and live updates.
// Text from people always becomes plain text here, never HTML, so nobody can put a script into a name or a message.
import { note } from './usage.js'

/** h('p', { class: 'soft' }, 'words', otherElement) */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'class') el.className = v
    else if (k === 'value') el.value = v
    else if (k === 'style') Object.assign(el.style, v)
    else el.setAttribute(k, v === true ? '' : v)
  }
  add(el, kids)
  return el
}
export const add = (el, kids) => { for (const k of [kids].flat(9)) if (k != null && k !== false && k !== '') el.append(k); return el }
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids) }

const PATHS = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', orders: 'M9 4h6v3H9zM9 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.500a1 1 0 0 0-1-1h-3M8.500 12h7M8.500 16h5', chat: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2z', items: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  back: 'M19 12H5M11 6l-6 6 6 6', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', check: 'M5 12.500l4.500 4.500L19 7', send: 'M5 12l14-7-5 14-3-6z', photo: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  comment: 'M12 20a8 8 0 1 0-7-4l-1 4 4-1a8 8 0 0 0 4 1zM9 12h6', quote: 'M12 3l2.200 6.300L21 12l-6.800 2.700L12 21l-2.200-6.300L3 12l6.800-2.700z', money: 'M4 7h16v11H4zM4 10.500h16M8 15h3', work: 'M14 4a5 5 0 0 0-5 6.500L3.500 16 8 20.500 13.500 15A5 5 0 0 0 20 9l-3 2-3-3z', bag: 'M6 8h12l1 12H5zM9 8V7a3 3 0 0 1 6 0v1', box: 'M4 7h16v13H4zM4 7l2-3h12l2 3M12 4v7', ruler: 'M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l2 2M5 13l2 2', warning: 'M12 4l9 16H3zM12 10v4M12 17v.1', setup: 'M5 20V10M12 20V4M19 20v-7M3 10h4M10 14h4M17 13h4', idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11c.500.500.800 1 .800 2h5.400c0-1 .300-1.500.800-2A6 6 0 0 0 12 3z',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', pin: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', star: 'M12 4l2.500 5.200 5.500.800-4 4 1 5.600-5-2.700-5 2.700 1-5.600-4-4 5.500-.800z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c.500-4 3.500-6 7-6s6.500 2 7 6', shop: 'M4 10l1.500-6h13L20 10M4 10v10h16V10M4 10h16M9 20v-5h6v5', settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM8 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', chart: 'M5 20V9M12 20V4M19 20v-8', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', edit: 'M4 20h4L19 9l-4-4L4 16z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', out: 'M14 4h5v16h-5M4 12h10M10 8l4 4-4 4', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', phone: 'M8 3h8v18H8zM11 18h2',
  // Plain shapes, not the companies' own logos.
  instagram: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM16.500 7.500v.1', facebook: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12.500 20.500V11a2 2 0 0 1 2-2H15.500M9.500 13h5.500', whatsapp: 'M4 20l1.300-4A8 8 0 1 1 8.300 19zM9 9c0 3.500 2.500 6 6 6l.800-1.800-2-1-1 .900c-1-.500-1.500-1-2-2l.900-1-1-2z',
}
export function icon(name, title) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); p.setAttribute('d', PATHS[name] ?? PATHS.idea)
  if (title) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', title) } else s.setAttribute('aria-hidden', 'true')
  s.append(p)
  return s
}
export function brand() {
  const s = icon('home'); s.setAttribute('viewBox', '0 0 24 24'); s.firstChild.setAttribute('d', 'M6 6h12L6 18h12'); s.style.stroke = '#fff'; s.style.strokeWidth = '3.6'
  return h('span', { class: 'brand' }, s)
}
export const CHANNEL = { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp' }

// ───────── wording ─────────
export const rupees = paise => '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })
const inIndia = (at, how) => new Date(at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...how })
export const day = at => inIndia(/^\d{4}-\d\d-\d\d$/.test(at) ? at + 'T12:00:00+05:30' : at, { weekday: 'short', day: 'numeric', month: 'short' })
export const clock = at => inIndia(at, { hour: 'numeric', minute: '2-digit' }).toUpperCase()
export const isoDay = (plus = 0) => new Date(Date.now() + 5.5 * 3_600_000 + plus * 86_400_000).toJSON().slice(0, 10)
const dayOf = at => new Date(new Date(at).getTime() + 5.5 * 3_600_000).toJSON().slice(0, 10)
export const when = at => dayOf(at) === isoDay() ? clock(at) : dayOf(at) === isoDay(-1) ? 'Yesterday' : day(at)
export const due = at => { const d = /^\d{4}-\d\d-\d\d$/.test(at) ? at : dayOf(at); return d < isoDay() ? 'Late' : d === isoDay() ? 'Today' : d === isoDay(1) ? 'Tomorrow' : day(at) }
/** For a time in words: "4:15 PM" from the shop's "16:15". */
export const clockOf = hhmm => clock(`2000-01-01T${hhmm}:00+05:30`)
export const leftUntil = at => { const m = Math.round((new Date(at) - Date.now()) / 60_000); return m <= 0 ? 'Ended' : m < 60 ? `${m} min left` : `${Math.floor(m / 60)} h left` }
export const words = key => { const t = key.replaceAll('_', ' '); return t[0].toUpperCase() + t.slice(1) }
export const HANDOVER = { pickup: 'Pick it up', buyer_cab: 'Send my own cab', courier: 'Courier to me', at_studio: 'At the studio', online: 'Sent online' }
export const count = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`

/** What the screen says when the server says no. */
const SAY = {
  SOMETHING_BROKE: 'Something went wrong on our side. Nothing was lost. Please try again.', OFFLINE: 'No internet right now. Please try again.', NOT_FOUND: 'We could not find this.', LINK_NOT_FOUND: 'This link does not work. Please open the newest one you have.', CHAT_NOT_FOUND: 'We could not find this chat.', ORDER_NOT_FOUND: 'We could not find that order.', ITEM_NOT_FOUND: 'This item is no longer sold.', SHOP_NOT_FOUND: 'There is no shop at this address.', STORE_NOT_FOUND: 'There is no shop at this address.',
  LOGIN_NEEDED: 'Please sign in again.', NOT_YOUR_STORE: 'This shop belongs to another number. Sign in with that number.', OWNER_ONLY: 'Only the shop owner can do this.', TOO_MANY_TRIES: 'Too many tries. Please wait a little and try again.', TOO_FAST: 'That was quick. Wait a minute and try again.', WRONG_CODE: 'That code is not right. Please check it.', CODE_ENDED: 'This code has ended. Ask for a new one.',
  CAPACITY_FULL: 'That day just filled up. Please pick another one.', OUT_OF_STOCK: 'Sorry, this just sold out.', DATE_NOT_FREE: 'That time was just taken. Please pick another one.', TOO_SOON: 'That is too soon for this shop. Please pick a later day.', SHOP_CLOSED: 'The shop is closed that day. Please pick another one.', STORE_NOT_TAKING_ORDERS: 'This shop is not taking orders right now.', PRICE_CHANGED: 'The price changed. Please check the new total.', QUOTE_NEEDED: 'This one needs a price from the seller first.', HOLD_ENDED: 'Your place was kept for a short time and has ended. Please order again.',
  QUOTE_EXPIRED: 'This price was open for 48 hours and has ended.', QUOTE_CLOSED: 'This request is already closed.', QUOTE_FROZEN: 'This price was already sent.', TOO_LATE_TO_CANCEL: 'It is too late to cancel here. Please message the shop.', NO_COURIER: 'This one cannot be sent by courier.', ALREADY_REVIEWED: 'You have already left a review. Thank you.', PROVE_PHONE: 'Please confirm your phone number first.', NO_PHONE_YET: 'Add your number when you say yes to the price.', NOT_A_PHOTO: 'Please choose a photo.', TOO_BIG: 'That file is too big.', PHOTO_NOT_FOUND: 'That photo is gone. Please add it again.',
  PLACE_CHANGED: 'They just wrote from another place, so nothing was sent. See where it goes now, then send it.',
  ANSWER_CHANGED: 'A price changed since you opened this. Please read the new answer.', ALREADY_ANSWERED: 'This one is already answered.', COMMENT_TOO_OLD: 'After 7 days a private answer is not allowed. You can still answer in public.', REPLY_TIME_OVER: 'More than 24 hours passed, so we cannot send it from here. Answer in the app itself, or wait until they write again.', CHANNEL_OFF: 'This account is not connected right now.', TOO_LONG_FOR_INSTAGRAM: 'Instagram allows shorter messages only. Please cut it down.', DRAFT_OUT_OF_DATE: 'Something changed since this was written. Please read the new one.', NOTHING_TO_DECIDE: 'This is already done.', CHANGED: 'Something changed since this was written. A new one is being prepared.',
  MEASUREMENTS_NOT_CONFIRMED: 'Confirm the sizes first.', FABRIC_NOT_RECEIVED: 'Mark the fabric as received first.', FILES_NEEDED: 'Add the finished files first.', NOT_PAID: 'The balance is not paid yet.', ORDER_CHANGED: 'This order was changed on another screen, so nothing was saved. This is the newest one. Please do it again if you still need to.', SAME_DATE: 'That is the same day as now.', AI_OFF: 'Written replies are stopped for now. Please answer this one yourself.', BAD_ORDER_STEP: 'This order has moved on. The screen shows the newest state now.', SIMPLE_MUST_COST_LESS: 'The simpler version must cost less.', HANDLE_TAKEN: 'That name is taken. Try another one.', PRICE_NEEDED: 'Add a price before showing it to buyers.', MINUTES_NEEDED: 'Add how long it takes, so nobody is booked twice.', NOT_READY: 'A few things are still missing.', BAD_MESSAGE: 'Please write a message.', CODE_LOCKED: 'Five wrong codes. Please contact TheZeroApp to unlock it.', PAYMENT_UNDERWAY: 'A buyer is paying right now. Try again in a while.',
  ALREADY_PAID: 'This is already paid. Nothing more is taken.', FULLY_PAID: 'This order is already fully paid.', NOTHING_TO_PAY_YET: 'There is nothing to pay right now.', PAYMENT_BEING_CHECKED: 'A payment is being checked. Please answer that first.', BALANCE_DUE: 'The balance is not paid yet.', MORE_THAN_LEFT: 'That is more than what is still to come.', SAME_PRICE: 'That is the same as the price now.', BELOW_PAID: 'The new price cannot be less than what they already paid.', BANK_NOT_CONNECTED: 'This way of paying is not ready yet.', TOO_MANY_UNPAID: 'You have two orders waiting for payment here. Pay or cancel one first.',
  CLOSED_THAT_DAY: 'The shop is closed that day. Please pick another one.', OUTSIDE_HOURS: 'The shop is not open at that time. Please pick another one.', TOO_EARLY: 'You can close it 15 days after it was ready.', NOT_NEEDED: 'This order does not need that step.', NOT_FINISHED_YET: 'You can do this when the order is finished.', NO_CHANGES_NOW: 'Changes are not possible at this step.', CHANGE_ALREADY_OPEN: 'One change is still open. Finish that one first.', PRICE_CHANGE_CLOSED: 'This new price was already answered.', TOO_MANY_FILES: 'This order has 50 files, which is the most.',
  ALREADY_LIVE: 'Your shop is already open.', NOT_LIVE_YET: 'Your shop is not open yet.', TOO_MANY_TASKS: 'Your list has 200 open tasks. Tick some off first.', TOO_MANY_SHOPS: 'You have the most shops one number can have.', TOO_MANY_ITEMS: 'Your shop has the most items it can hold.', TOO_MANY_HELPERS: 'You have the most helpers a shop can have.', CHANNEL_NOT_READY: 'This app cannot be connected yet.', KEY_REFUSED: 'Meta did not allow this. Please connect again and leave every box on.', SIGN_IN_STOPPED: 'You stopped before the end, so nothing was connected.', NOTHING_SHARED: 'Meta gave us no account. Please connect again and choose your account. It must be a business or creator account.', SHARE_ONE: 'You chose more than one account. Please connect again and choose only the one of this shop.', WHATSAPP_APP_NEEDED: 'This number is not in the WhatsApp Business app. Set it up there first, then connect again.', META_SILENT: 'Meta did not answer. Please try again.', ACCOUNT_IN_USE: 'Another shop here already uses this account.', OTHER_ACCOUNT: 'This shop has chats from another account. Use a new shop for this one.', WHATSAPP_NOT_CONNECTED: 'WhatsApp is not connected yet.',
  DRAFT_NOT_FOUND: 'This reply is gone. A new one may be on its way.', BAD_ANSWER: 'Please write a shorter answer, without curly brackets.', ACTION_CLOSED: 'This was already answered.', ACTION_NOT_FOUND: 'This was already answered.', CANNOT_UNDO: 'This one cannot be changed back.', TOO_OLD: 'This is too old to use now. Please ask again.',
}
const FIELD = { link: 'the web address. It starts with https, or type it like youtube.com/yourname', linkTitle: 'the words on the button', name: 'your name', phone: 'a 10-digit phone number', date: 'a day', time: 'a time', item: 'what it is for', address: 'the full address', wantedOn: 'the day', readyOn: 'the ready day', totalPaise: 'the price', included: 'what is included', title: 'a name', body: 'your message', handle: 'a shop name with small letters, numbers or _', upi: 'your UPI ID, like name@bank', instagram: 'your Instagram name', whatsapp: 'a 10-digit WhatsApp number', fssai: 'your 14-digit FSSAI number', reference: 'the 12-digit UPI reference', reason: 'a reason', minutes: 'the minutes', closes: 'a closing time after opening', pincode: 'a 6-digit PIN code', area: 'the area', city: 'the city', 'sizes.pricePaise': 'a price' }
export const say = err => err.code === 'BAD_INPUT' ? `Please check ${FIELD[err.data?.field] ?? words(String(err.data?.field ?? 'this').split('.').at(-1)).toLowerCase()}.` : err.code === 'TOO_MANY_TRIES' && err.data?.waitMinutes ? `Too many tries. Please wait ${count(err.data.waitMinutes, 'minute')}.` : SAY[err.code] ?? 'That did not work. Please try again.'

export async function api(method, path, body) {
  const isPhoto = body instanceof Blob
  let res
  try { res = await fetch(path, { method, headers: body === undefined ? {} : { 'content-type': isPhoto ? body.type : 'application/json' }, body: body === undefined ? undefined : isPhoto ? body : JSON.stringify(body) }) } catch { throw Object.assign(new Error('OFFLINE'), { code: 'OFFLINE' }) }
  const data = await res.json().catch(() => ({}))
  if (!res.ok && method !== 'GET' && path !== '/api/usage') note('error', 1, data.code === 'BAD_INPUT' && /^[A-Za-z.]{1,40}$/.test(data.field ?? '') ? `BAD_INPUT.${data.field}` : /^[A-Z_]{2,40}$/.test(data.code ?? '') ? data.code : 'SOMETHING_BROKE')
  if (!res.ok) throw Object.assign(new Error(data.code), { code: data.code ?? 'SOMETHING_BROKE', status: res.status, data })
  return data
}
export const newId = () => crypto.randomUUID()

// ───────── pages ─────────
let render = () => {}, turn = 0, quiet = false
export const start = draw => { render = draw; addEventListener('popstate', () => { if (returning) { returning = false; return } if (unsaved) { returning = true; history.forward(); return leaving(() => history.back()) } draw() }); return draw() }
/** A page with a Save button (`data-save`) asks before typed changes are lost. */
let unsaved = false, returning = false
const EDITS = '[role="switch"], [aria-pressed], .photo .x, .photos .add, button.text:not(.danger), button[aria-label^="Remove"]'
for (const type of ['input', 'change', 'click']) addEventListener(type, e => { if ((type !== 'click' || e.target.closest?.(EDITS)) && !e.target.closest?.('[data-save], .top') && e.target.closest?.('main')?.querySelector('[data-save]')) unsaved = true }, true)
addEventListener('beforeunload', e => { if (unsaved) e.preventDefault() })
const leaving = then => unsaved ? sheet('Leave without saving?', close => [h('p', { class: 'soft' }, 'What you changed on this page is not saved yet.'), h('button', { class: 'btn', onclick: close }, 'Stay here'), h('button', { class: 'btn quiet', onclick: () => { unsaved = false; close(); then() } }, 'Leave')]) : then()
/** Draws the same screen again with fresh facts. The person stays where they were reading. */
export async function again() { const y = scrollY, here = location.href; quiet = true; const done = render(); quiet = false; await done; if (location.href === here) scrollTo(0, y) }
export const go = (path, replace) => { unsaved = false; history[replace ? 'replaceState' : 'pushState']({}, '', path); scrollTo(0, 0); return render() }
/** Goes back inside our app, or to a sensible page when this one was opened from a link. */
export const back = to => h('button', { class: 'round', 'aria-label': 'Back', onclick: () => leaving(() => history.state && history.length > 1 ? history.back() : go(to, true)) }, icon('back'))
export const link = (to, props, ...kids) => h('a', { href: to, ...props, onclick: e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leaving(() => go(to)) } }, ...kids)
export const root = () => document.getElementById('app')
let stops = []
/** For live lines and timers that must end when the person leaves the screen. */
export const onLeave = f => { stops.push(f) }
/** Shows a page. When the person has already moved on, the late answer is dropped. */
export async function show(make, frame = x => x) {
  for (const f of stops.splice(0)) f()
  // Grey shapes only when it is slow, and never while a screen refreshes itself.
  const mine = ++turn, still = quiet, wait = still ? 0 : setTimeout(() => mine === turn && fill(root(), frame(h('main', { class: 'page', role: 'status', 'aria-label': 'Loading' }, h('div', { class: 'skel low' }), h('div', { class: 'skel' }), h('div', { class: 'skel tall' })))), 180)
  let page
  try { page = await make() } catch (err) { if (mine === turn && !err.code) console.error(err); page = mine === turn ? trouble(err) : null }
  clearTimeout(wait)
  if (mine === turn && page) { fill(root(), frame(page)); const head = page.querySelector?.('h1'); if (head) { head.tabIndex = -1; head.style.outline = 'none'; document.title = `${head.textContent} · TheZeroApp`; if (!still) head.focus({ preventScroll: true }) } }
}
export const trouble = err => h('main', { class: 'page' }, h('div', { class: 'empty' }, h('span', { class: 'ic' }, icon('warning')), h('h1', {}, err.code === 'OFFLINE' ? 'You are offline' : /NOT_FOUND/.test(err.code) ? 'Not here' : 'That did not work'), h('p', {}, say(err)), h('button', { class: 'btn quiet auto', onclick: () => render() }, 'Try again'), err.code === 'LINK_NOT_FOUND' && link('/orders', { class: 'btn auto' }, 'Find my order'), link(/^\/(@[^/]+|studio|admin)?/.exec(location.pathname)[0], { class: 'text' }, 'Go back to the start')))
export const empty = (ic, title, text, ...more) => h('div', { class: 'empty' }, h('span', { class: 'ic' }, icon(ic)), h('h2', {}, title), h('p', {}, text), ...more)
export const top = (to, title, ...more) => h('header', { class: 'top' }, to && back(to), h('h1', { class: 'grow cut t3' }, title), ...more)

export function toast(text) {
  document.querySelector('.toast')?.remove()
  const t = h('div', { class: 'toast', role: 'status' }, text)
  ;(document.querySelector('dialog[open]') ?? document.body).append(t); setTimeout(() => t.remove(), 3800)
}
/** Runs once however often it is tapped, and says in plain words when it fails. */
export function press(label, run, props = {}) {
  const b = h('button', { class: 'btn', type: 'button', ...props, onclick: async () => {
    if (b.disabled) return
    b.disabled = true; b.setAttribute('aria-busy', 'true'); document.querySelector('.toast')?.remove()
    try { await run(b) } catch (err) { if (!err.code) console.error(err); props.onfail ? props.onfail(err) : toast(say(err)) } finally { b.disabled = false; b.removeAttribute('aria-busy') }
  } }, label)
  return b
}
/** A sheet from the bottom on a phone, a window in the middle on a laptop. Escape and the dark area close it. */
export function sheet(title, make) {
  const box = h('div', { class: 'sheet' }), d = h('dialog', { 'aria-label': title, onclick: e => { if (e.target === d) d.close() }, onclose: () => { d.remove() } }, box)
  const close = () => d.close()
  add(box, [h('div', { class: 'row' }, h('h2', { class: 'grow' }, title), h('button', { class: 'round', 'aria-label': 'Close', onclick: close }, icon('close'))), make(close)])
  document.body.append(d); d.showModal(); onLeave(() => d.open && d.close())
  return close
}
export const sure = (title, text, yes, run, kind = 'red') => sheet(title, close => [h('p', { class: 'soft' }, text), press(yes, async () => { await run(); close() }, { class: `btn ${kind}` }), h('button', { class: 'btn quiet', onclick: close }, 'Go back')])

// ───────── forms ─────────
let nth = 0
export function field(label, input, hint) { const id = `f${++nth}`; (input.matches('input,textarea,select') ? input : input.querySelector('input,textarea,select'))?.setAttribute('id', id); return h('div', { class: 'field' }, h('label', { for: id, class: 'strong small' }, label), hint && h('small', { class: 'hint' }, hint), input) }
export const input = (props = {}) => h(props.rows ? 'textarea' : 'input', { class: 'in', ...props })
export const money = (props = {}) => h('div', { class: 'with rs' }, h('i', {}, '₹'), input({ inputmode: 'decimal', placeholder: '0', ...props }))
export const phoneInput = (props = {}) => h('div', { class: 'with' }, h('i', {}, '+91'), input({ type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', placeholder: '98765 43210', ...props }))
export const inOf = el => el.matches('input,textarea') ? el : el.querySelector('input,textarea')
export const toPaise = v => { const n = Number(String(v).replace(/[₹,\s]/g, '')); return v !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null }
/** One choice out of a few. */
export function choose(options, value, onpick, cls = 'pill') {
  const box = h('div', { class: cls === 'pill' ? 'row wrap' : 'stack', role: 'group' }), draw = () => fill(box, options.map(([v, label, props]) => h('button', { type: 'button', class: cls, 'aria-pressed': String(v === value), ...props, onclick: () => { value = v; draw(); onpick(v) } }, label)))
  draw()
  return box
}
export function toggle(label, on, onchange, hint) {
  const b = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: () => { on = !on; b.setAttribute('aria-checked', String(on)); onchange(on) } })
  return h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'strong' }, label), hint && h('div', { class: 'small soft' }, hint)), b)
}

// ───────── photos ─────────
export const pic = (src, cls = '', alt = '') => src ? h('img', { class: `pic ${cls}`, src, alt, loading: 'lazy', onerror: e => e.target.replaceWith(pic(null, cls)) }) : h('div', { class: `pic ${cls}`, 'aria-hidden': 'true' }, icon('photo'))
export const shopPhoto = id => id ? `/api/photos/${id}` : null
/** Made smaller on the phone first, so it uploads fast on a slow network. The place where it was taken is dropped too. */
async function smaller(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw Object.assign(new Error('NOT_A_PHOTO'), { code: 'NOT_A_PHOTO' }) }), k = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = h('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height)
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8))
}
/** `busy` hears true while photos are on their way, so nobody taps twice or leaves too early. */
export function pickPhoto(to, done, many = false, busy = on => on && toast('Adding your photo')) {
  const el = h('input', { type: 'file', accept: 'image/*', multiple: many, style: { display: 'none' }, onchange: async () => {
    if (el.files.length) busy(true)
    for (const f of el.files) { try { const small = await smaller(f), { id } = await api('POST', to, small); done({ id, src: URL.createObjectURL(small) }) } catch (err) { toast(say(err)) } }
    busy(false); el.remove()
  } })
  document.body.append(el); el.click()
}
/** A row of photos with an add button. `list` is changed in place: [{ id, src }]. */
export function photoBox(list, to, most = 6, label = 'Add photo') {
  let busy = false
  const box = h('div', { class: 'photos' }), draw = () => fill(box, list.map((p, i) => h('div', { class: 'photo' }, pic(p.src, '', `Photo ${i + 1}`), h('button', { type: 'button', class: 'x', 'aria-label': `Remove photo ${i + 1}`, onclick: () => { list.splice(i, 1); draw() } }, icon('close')))),
    list.length < most && h('button', { type: 'button', class: 'add', disabled: busy, 'aria-busy': String(busy), onclick: () => pickPhoto(to, p => { if (list.length < most) { list.push(p); draw() } }, true, on => { busy = on; draw() }) }, busy ? h('span', { class: 'wait' }) : icon('plus'), busy ? 'Adding' : label))
  draw()
  return box
}
export const bigPhoto = src => sheet('Photo', () => h('img', { src, alt: 'Photo', style: { borderRadius: 'var(--r-md)', width: '100%' } }))

// ───────── chat, used by both sides ─────────
/** One calm line at the top while there is no internet. It leaves by itself. */
let line
export function connected(yes) { if (yes) { line?.remove(); line = undefined } else if (!line) document.body.append(line = h('div', { class: 'offline', role: 'status' }, 'No internet. We keep trying.')) }
addEventListener('offline', () => connected(false)); addEventListener('online', () => connected(true))
/** Keeps one live line open. The browser reconnects by itself and carries on from the last message. */
export function live(url, on) {
  const s = new EventSource(url)
  for (const [name, f] of Object.entries(on)) s.addEventListener(name, e => f(e.data === undefined ? undefined : JSON.parse(e.data)))
  // A short break is normal, so nothing is said for the first 3 seconds.
  let slow; const well = () => { clearTimeout(slow); slow = undefined; connected(true) }
  s.onopen = well; s.onerror = () => { slow ??= setTimeout(() => connected(false), 3000) }
  onLeave(() => { s.close(); clearTimeout(slow); if (navigator.onLine) connected(true) })
  return s
}
/** Only our own links open inside the app. Other links open in a new tab, and never learn where the person came from. */
export function linked(text, mine) {
  return text.split(/(https?:\/\/[^\s]+)/).map((part, i) => { if (i % 2 === 0) return part
    let u; try { u = new URL(part) } catch { return part }
    const ours = u.origin === location.origin
    return h('a', { href: u.href, target: '_blank', rel: 'noopener noreferrer' }, ours && mine ? 'Private link' : ours ? 'Open the link' : part) })
}
/** Draws messages in order and keeps the newest in view. `photo(id)` gives a photo's address. */
export function talk(side, photo) {
  const box = h('div', { class: `talk ${side}`, role: 'log', 'aria-label': 'Messages' }), seen = new Map(); let lastDay = ''
  const bottom = () => { const s = box.closest('.scroll'); s && getComputedStyle(s).overflowY === 'auto' ? s.scrollTop = s.scrollHeight : scrollTo(0, document.documentElement.scrollHeight) }
  return { box, seen, bottom,
    add(m) {
      if (seen.has(m.seq)) return
      const d = dayOf(m.at); if (d !== lastDay) { lastDay = d; box.append(h('div', { class: 'when' }, d === isoDay() ? 'Today' : day(m.at))) }
      const text = h('div'), el = h('div', { class: `msg ${m.sender === side ? 'me' : ''} ${m.deleted ? 'gone' : ''}`, title: clock(m.at) }, m.photos.map(id => h('button', { 'aria-label': 'Open photo', onclick: () => bigPhoto(photo(id)) }, h('img', { src: photo(id), alt: 'Photo in the chat', onload: bottom }))), text)
      if (!(m.photos.length && m.body === 'Photo')) add(text, linked(m.body, m.sender === side && side === 'seller'))
      const under = h('div', { class: `under ${m.sender === side ? '' : 'left'}` }, clock(m.at)); box.append(el, under); seen.set(m.seq, { el, under, m }); requestAnimationFrame(bottom)
    },
    gone(list) { for (const seq of list) { const s = seen.get(seq); if (s && !s.m.deleted) { s.m.deleted = true; s.el.className += ' gone'; fill(s.el, 'Message deleted') } } } }
}
/** The box to type in. Enter sends on a laptop, and makes a new line on a phone. */
export function writer(send, { photo, placeholder = 'Write a message' } = {}) {
  const box = input({ rows: 1, placeholder, 'aria-label': 'Message', maxlength: 2000, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); run() } }, oninput: () => { b.disabled = !box.value.trim() } })
  let id = newId(), busy = false
  const run = async () => {
    const body = box.value.trim(); if (!body || busy) return
    busy = b.disabled = true
    // The same ID is used again after a failure, so a message that did arrive is not saved twice.
    try { await send({ clientId: id, body }); id = newId(); box.value = '' } catch (err) { toast(say(err)) } finally { busy = false; b.disabled = !box.value.trim(); box.focus() }
  }
  const b = h('button', { class: 'send', 'aria-label': 'Send', disabled: true, onclick: run }, icon('send'))
  return { el: h('div', { class: 'write' }, photo && h('button', { class: 'round', 'aria-label': 'Send a photo', onclick: photo }, icon('photo')), h('div', { class: 'grow' }, box), b), set: t => { box.value = t; b.disabled = !t; box.focus() } }
}
// ───────── remembered on this phone ─────────
export const keep = { get: (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or } catch { return or } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private window */ } } }
export async function copy(text, said = 'Copied') { try { await navigator.clipboard.writeText(text); toast(said) } catch { sheet('Copy this', () => input({ value: text, readonly: true, rows: 4 })) } }
