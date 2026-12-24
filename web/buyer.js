// The buyer's screens: shop, item, order or ask for a price, pay, follow the order, chat.
// No sign-in. A private link opens each request and order, and this phone remembers those links.
import { again, api, bigPhoto, brand, CHANNEL, choose, clock, clockOf, copy, count, day, due, empty, field, fill, go, h, HANDOVER, icon, input, inOf, isoDay, keep, link, live, money, newId, onLeave, phoneInput, photoBox, pic, pickPhoto, press, rupees, say, sheet, shopPhoto, show, start, sure, talk, toast, toPaise, top, words, writer } from './ui.js'
import { clockOff, clockOn, note } from './usage.js'

const path = () => location.pathname.split('/').slice(1).map(decodeURIComponent)
const TAPE = { bust: 'Bust', waist: 'Waist', hip: 'Hip', shoulder: 'Shoulder', sleeve: 'Sleeve', blouse_length: 'Blouse length' }

// ───────── this phone remembers ─────────
const mine = () => keep.get('orders', [])
const remember = o => { const old = mine().find(m => m.link === o.link); if (!old || old.state !== o.state || old.item !== o.item) keep.set('orders', [{ ...old, ...o, at: old?.at ?? Date.now() }, ...mine().filter(m => m.link !== o.link)].slice(0, 30)) }
/** Someone who came from an Instagram, Facebook or WhatsApp talk. Then what they ask or buy stays in that talk. */
function fromTalk(handle) {
  const key = `from:${handle}`, given = new URLSearchParams(location.search).get('from')
  if (given) { keep.set(key, { from: given, at: Date.now() }); history.replaceState(history.state, '', location.pathname) }
  // Two hours, because Instagram and WhatsApp often close a page and open it again. Not longer, because phones are shared.
  const old = keep.get(key); return old?.at > Date.now() - 7_200_000 ? old.from : null
}
const whose = async handle => { const from = fromTalk(handle); if (!from) return null; try { return { from, ...await api('GET', `/api/shops/${handle}/talk?from=${encodeURIComponent(from)}`) } } catch { keep.set(`from:${handle}`, null); return null } }
const whoNote = (handle, who, then) => who && h('div', { class: 'note lilac' }, icon(who.channel), h('div', { class: 'grow' }, `The shop will see this in your ${CHANNEL[who.channel]} chat${who.name ? `, ${who.name}` : ''}.`), h('button', { class: 'strong under-line', onclick: () => { keep.set(`from:${handle}`, null); then() } }, 'Not you?'))

// ───────── the shop ─────────
const cache = {}
const shopOf = async (handle, fresh) => !fresh && cache[handle] ? cache[handle] : (cache[handle] = await api('GET', `/api/shops/${handle}`))
const least = i => i.sizes.length ? Math.min(...i.sizes.map(s => s.pricePaise)) : null
const priceOf = i => i.startsFromPaise ? `From ${rupees(i.startsFromPaise)}` : i.sizes.length > 1 ? `From ${rupees(least(i))}` : rupees(least(i) ?? 0)
const soldOut = i => !i.startsFromPaise && i.sizes.length > 0 && i.sizes.every(s => s.stock === 0)
const face = (s, cls = 't') => pic(shopPhoto(s.theme?.logo), `${cls} round-pic`)
const REPLY = ['timings', 'lead_time', 'delivery', 'payment_methods', 'booking']

async function shopScreen(handle) {
  const s = await shopOf(handle, true); fromTalk(handle)
  const yours = mine().filter(o => o.handle === s.handle), live = yours.filter(o => !['handed_over', 'completed', 'cancelled', 'expired', 'declined', 'accepted'].includes(o.state)).slice(0, 2)
  return h('main', { class: 'page shop' },
    h('header', { class: 'top' }, face(s), h('div', { class: 'grow' }, h('h1', { class: 'cut t3' }, s.name), h('div', { class: 'small soft cut' }, [s.reviews.count > 0 && `${s.reviews.average} stars from ${count(s.reviews.count, 'buyer')}`, `${s.area}, ${s.city}`].filter(Boolean).join(' · '))), link('/orders', { class: 'round', 'aria-label': 'Your orders' }, icon('orders'))),
    s.theme?.cover && pic(shopPhoto(s.theme.cover), 'wide-pic'),
    s.links.length > 0 && h('nav', { class: 'pills', 'aria-label': 'Links' }, s.links.map(l => h('a', { class: 'pill', href: l.url, target: '_blank', rel: 'noopener noreferrer nofollow' }, icon('link'), l.title))),
    !s.takingOrders && h('div', { class: 'note warn' }, icon('clock'), 'This shop is taking a short break. You can look around, and order when it opens again.'),
    live.map(o => link(`/${o.kind}/${o.link}`, { class: 'card s night' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'label' }, o.kind === 'q' ? 'Your request' : 'Your order'), h('div', { class: 'strong cut' }, o.item)), icon('next')))),
    s.items.length ? h('section', { class: 'stack' }, h('h2', {}, s.kind === 'service' ? 'Book a visit' : s.kind === 'project' ? 'Services' : 'Shop'), ...finder(s, i => link(`/@${s.handle}/item/${i.id}`, { class: 'card' }, pic(shopPhoto(i.photos[0]), 'tall', i.title), h('h3', { class: 'cut2' }, i.title), h('div', { class: 'row between' }, h('span', { class: 'strong' }, priceOf(i)), soldOut(i) && h('span', { class: 'chip bad' }, 'Sold out'))))) : empty('items', 'Nothing here yet', 'This shop is still adding its items.'),
    s.takingOrders && link(`/@${s.handle}/ask`, { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'round plain', style: { background: 'var(--blush)', color: 'var(--pink-ink)' } }, icon('quote')), h('div', { class: 'grow' }, h('h3', {}, 'Want something of your own?'), h('div', { class: 'small soft' }, 'Send a photo and your date. The shop answers with a price.')), icon('next'))),
    h('div', { class: 'card' }, h('h2', {}, 'Good to know'), REPLY.filter(k => s.answers[k]).map(k => h('div', {}, h('div', { class: 'label' }, words(k)), h('div', {}, s.answers[k]))), h('div', {}, h('div', { class: 'label' }, 'Cancelling'), h('div', {}, s.refundRule)), s.fssai && h('div', { class: 'small soft' }, `FSSAI ${s.fssai}`)),
    s.latestReviews.length > 0 && h('div', { class: 'card' }, h('div', {}, h('h2', {}, 'What buyers say'), h('div', { class: 'small soft' }, 'Only people who ordered and paid can write here.')), s.latestReviews.slice(0, 5).map(r => h('div', { class: 'stack s' }, h('div', { class: 'row between' }, h('b', { class: 'strong' }, r.by), h('span', { class: 'chip good' }, icon('star'), `${r.rating} of 5`)), r.body && h('p', {}, r.body), r.reply && h('p', { class: 'small soft' }, `${s.name}: ${r.reply}`)))),
    h('footer', { class: 'row', style: { justifyContent: 'center', padding: '8px' } }, brand(), h('span', { class: 'small soft' }, 'Made with TheZeroApp')))
}

/** The items, with a search once there are more than a screen can show. Details count too, so "eggless" finds the eggless ones. */
function finder(s, card) {
  const grid = h('div', { class: 'grid' }), none = h('div'), all = s.items.map(i => [`${i.title} ${i.description} ${Object.entries(i.details).flat().join(' ')} ${i.sizes.map(z => z.label).join(' ')}`.toLowerCase(), card(i)]); let told = false
  const draw = () => {
    const asked = box.value.trim().toLowerCase().split(/\s+/), found = all.filter(([text]) => asked.every(w => text.includes(w)))
    if (!found.length && !told) { told = true; note('nothing_found') }
    fill(grid, found.map(([, el]) => el)); fill(none, !found.length && h('div', { class: 'card' }, empty('items', 'Nothing matches that', s.takingOrders ? `Ask ${s.name} for it. A price costs you nothing.` : 'Try another word.', s.takingOrders && link(`/@${s.handle}/ask`, { class: 'btn m auto' }, 'Ask for it'))))
  }
  const box = input({ type: 'search', placeholder: 'Search this shop', 'aria-label': 'Search this shop', maxlength: 60, oninput: draw }); draw()
  return [s.items.length > 5 && box, grid, none]
}
/** The same form keeps the same key until the answer arrives. If the page closes in between, sending it again finds the first order. A changed form gets a new key. */
function keyFor(form) {
  let n = 5381; for (const c of JSON.stringify(form)) n = (n * 33 ^ c.codePointAt(0)) >>> 0
  const old = keep.get('sending'); if (old?.n === n && old.at > Date.now() - 1_800_000) return old.key
  const key = newId(); keep.set('sending', { n, key, at: Date.now() }); return key
}
const sent = () => keep.set('sending', null)
/** The finished form becomes the order in the phone's history, so Back never shows it again and nobody orders twice. */
function payFor(l) { history.replaceState({}, '', `/o/${l}`); return go(`/o/${l}/pay`) }
const HIDE = ['minutes']
async function itemScreen(handle, id) {
  const s = await shopOf(handle), i = s.items.find(x => x.id === id); fromTalk(handle)
  if (!i) throw Object.assign(new Error(), { code: 'ITEM_NOT_FOUND' })
  const quote = Boolean(i.startsFromPaise), visit = s.kind === 'service'; let size = i.sizes.find(z => z.stock !== 0) ?? i.sizes[0]
  const price = h('div', { class: 'big' }), draw = () => fill(price, quote ? priceOf(i) : rupees(size?.pricePaise ?? 0)); draw()
  const photos = i.photos.length ? i.photos : [null]
  return h('main', { class: 'page split' }, top(`/@${s.handle}`, s.name),
    h('div', { class: 'stack' }, photos.map((p, n) => pic(shopPhoto(p), n ? '' : 'tall', i.title))),
    h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h2', { class: 't2' }, i.title), price, i.description && h('p', { class: 'soft' }, i.description),
      !quote && i.sizes.length > 1 && h('fieldset', {}, h('legend', {}, 'Choose one'), choose(i.sizes.map(z => [z, `${z.label} · ${rupees(z.pricePaise)}`, { disabled: z.stock === 0 }]), size, z => { size = z; draw() })),
      visit && size?.minutes && h('div', { class: 'row' }, icon('clock'), `${size.minutes} minutes`),
      i.fabric === 'buyer_brings' && h('div', { class: 'note info' }, icon('box'), 'You give your own fabric for this one.'), i.trial && h('div', { class: 'note info' }, icon('check'), 'A trial is included.'),
      size?.stock > 0 && size.stock <= 5 && h('span', { class: 'chip warn start' }, `Only ${size.stock} left`)),
      Object.keys(i.details).some(k => !HIDE.includes(k)) && h('div', { class: 'card' }, h('h3', {}, 'Details'), Object.entries(i.details).filter(([k, v]) => !HIDE.includes(k) && v !== '').map(([k, v]) => h('div', { class: 'kv' }, h('span', {}, words(k)), h('span', {}, String(v))))),
      h('div', { class: 'small soft' }, s.refundRule),
      h('div', { class: 'bar' }, h('div', {}, !s.takingOrders ? h('button', { class: 'btn', disabled: true }, 'The shop is closed for now') : quote ? link(`/@${s.handle}/ask/${i.id}`, { class: 'btn' }, 'Ask for a price') : soldOut(i) ? h('button', { class: 'btn', disabled: true }, 'Sold out') : h('button', { class: 'btn', onclick: () => go(`/@${s.handle}/order/${size.id}`) }, visit ? 'Pick a time' : size.stock === null ? 'Pick a day' : 'Order this'), quote && h('div', { class: 'center small soft' }, 'Free to ask. You decide after seeing the price.')))))
}

// ───────── parts of the forms ─────────
const me = () => keep.get('me', {})
/** Name and phone, filled in from last time. */
function youPart(known = {}) {
  const old = me(), n = input({ autocomplete: 'name', maxlength: 60, value: old.name ?? known.name ?? '', placeholder: 'Your name' }), p = phoneInput({ value: old.phone ?? known.phone?.replace(/^\+91/, '') ?? '' })
  return { el: h('div', { class: 'card' }, h('h3', {}, 'You'), field('Name', n), field('Phone', p, 'Only this shop sees it, to reach you about this order.')), read: () => { keep.set('me', { name: n.value.trim(), phone: inOf(p).value.trim() }); return { name: n.value.trim(), phone: inOf(p).value } } }
}
function questions(q, title = 'Your choices') {
  const boxes = Object.entries(q).filter(([k]) => k !== 'size_source').map(([k, label]) => [k, input({ maxlength: 200, placeholder: 'If you like' }), label])
  return { el: boxes.length ? h('div', { class: 'card' }, h('h3', {}, title), boxes.map(([, box, label]) => field(label, box))) : null, read: () => Object.fromEntries(boxes.map(([k, box]) => [k, box.value.trim()]).filter(([, v]) => v)) }
}
function sizePart() {
  let how = 'at_boutique'; const boxes = Object.fromEntries(Object.entries(TAPE).map(([k, l]) => [k, input({ inputmode: 'decimal', 'aria-label': `${l} in inches`, placeholder: 'in' })])), area = h('div')
  const draw = () => fill(area, how === 'typed' ? h('div', { class: 'two' }, Object.entries(TAPE).map(([k, l]) => field(l, boxes[k]))) : h('p', { class: 'small soft' }, 'The shop will measure you, or use a blouse that fits you well.')); draw()
  return { el: h('div', { class: 'card' }, h('h3', {}, 'Your size'), choose([['at_boutique', 'Measure me at the shop'], ['typed', 'I know my inches']], how, v => { how = v; draw() }), area), read: () => how === 'typed' ? { source: 'typed', sizes: Object.fromEntries(Object.entries(boxes).map(([k, b]) => [k, b.value.trim()]).filter(([, v]) => v)) } : { source: 'at_boutique' } }
}
function handoverPart(options, onpick = () => {}, extra = {}) {
  let how = options[0]; const old = me().shipTo ?? {}, a = input({ rows: 2, autocomplete: 'street-address', value: old.address ?? '', maxlength: 300 }), c = input({ autocomplete: 'address-level2', value: old.city ?? '' }), p = input({ inputmode: 'numeric', maxlength: 6, autocomplete: 'postal-code', value: old.pincode ?? '' })
  const area = h('div'), draw = () => fill(area, how === 'courier' && h('div', { class: 'stack' }, field('Address', a), h('div', { class: 'two' }, field('City', c), field('PIN code', p))), ['pickup', 'buyer_cab', 'at_studio'].includes(how) && h('p', { class: 'small soft' }, 'The full address appears on your order page after the advance is paid.')); draw()
  const read = () => { if (how !== 'courier') return { handover: how }; const shipTo = { address: a.value.trim(), city: c.value.trim(), pincode: p.value.trim() }; keep.set('me', { ...me(), shipTo }); return { handover: how, shipTo } }
  return { el: h('div', { class: 'card' }, h('h3', {}, 'How you get it'), options.length > 1 ? choose(options.map(o => [o, extra[o] ? `${HANDOVER[o]}, ${extra[o]}` : HANDOVER[o]]), how, v => { how = v; draw(); onpick(v) }) : h('p', {}, HANDOVER[how]), area), read, get how() { return how } }
}
/** Free days only, and for a visit the free times of that day. */
async function datePart(handle, need, title, onpick = () => {}) {
  let who = null, free; const people = need.people?.length > 1 ? need.people : []
  const load = async () => { free = (await api('GET', `/api/shops/${handle}/dates?days=45${who ? `&with=${who}` : ''}${need.minutes ? `&minutes=${need.minutes}${need.cleanup ? `&cleanup=${need.cleanup}` : ''}` : `&places=${need.places ?? 1}`}`)).filter(d => d.free) }; await load()
  let date = null, time = null, all = false; const grid = h('div'), times = h('div')
  const drawTimes = () => fill(times, need.minutes && date && h('fieldset', {}, h('legend', {}, `Time on ${day(date)}`), choose(free.find(d => d.date === date).times.map(t => [t, clock(`2000-01-01T${t}:00+05:30`)]), time, t => { time = t; onpick(date, time) })))
  const draw = () => { const shown = all ? free : free.slice(0, 8); fill(grid, h('div', { class: 'days' }, shown.map(d => h('button', { type: 'button', class: 'day', 'aria-pressed': String(d.date === date), 'aria-label': day(d.date), onclick: () => { date = d.date; time = null; draw(); drawTimes(); onpick(date, time) } }, h('small', {}, day(d.date).split(',')[0]), d.date.slice(8).replace(/^0/, ''), h('small', {}, day(d.date).split(' ').at(-1))))), free.length > 8 && !all && h('button', { type: 'button', class: 'text', onclick: () => { all = true; draw() } }, 'More days')) }
  draw()
  const pick = async id => { const was = who; who = id; try { await load() } catch (e) { who = was; return toast(say(e)) } if (!free.some(d => d.date === date)) date = null; time = null; draw(); drawTimes(); onpick(date, time) }
  return { el: h('div', { class: 'card' }, h('h3', {}, title), people.length > 0 && h('fieldset', {}, h('legend', {}, 'With'), choose([[null, 'Anyone free'], ...people.map(p => [p.id, p.name])], null, pick)), free.length ? grid : h('div', { class: 'note warn' }, icon('calendar'), 'No free day in the next weeks. Please ask the shop.'), times), read: () => ({ date, time, ...(who ? { bookedWith: who } : {}) }), ready: () => date && (!need.minutes || time) }
}

// ───────── order something with a fixed price ─────────
async function orderScreen(handle, sizeId) {
  const s = await shopOf(handle, true), i = s.items.find(x => x.sizes.some(z => z.id === sizeId)), z = i?.sizes.find(x => x.id === sizeId)
  if (!z) throw Object.assign(new Error(), { code: 'ITEM_NOT_FOUND' })
  const visit = Boolean(z.minutes), who = await whose(handle); let qty = 1
  const handovers = s.handover.filter(x => x !== 'courier' || i.courierFeePaise != null), days = await datePart(handle, visit ? { minutes: z.minutes, cleanup: z.cleanupMinutes, people: s.people } : { places: z.places }, visit ? 'When will you come?' : s.kind === 'project' ? 'Finished by' : 'When do you need it?', () => draw())
  const get = handoverPart(handovers, () => draw(), { courier: i.courierFeePaise ? rupees(i.courierFeePaise) : 'free' }), tape = s.tailored && z.stock === null ? sizePart() : null, asks = questions(s.orderQuestions), you = youPart(who ?? {}), notes = input({ rows: 2, maxlength: 1000, placeholder: 'If you like' })
  const total = () => z.pricePaise * qty + (get.how === 'courier' ? i.courierFeePaise : 0), percent = i.advancePercent ?? s.advancePercent, bill = h('div', { class: 'stack s' }), err = h('p', { class: 'err', role: 'alert' })
  const most = Math.min(z.stock ?? 20, 20), up = (paise, p) => Math.min(paise, Math.ceil(paise * p / 10_000) * 100), advance = () => up(z.pricePaise * qty, percent) + (get.how === 'courier' ? up(i.courierFeePaise, s.advancePercent) : 0), number = h('b', { class: 'big', style: { minWidth: '32px', textAlign: 'center' } }), draw = () => { fill(number, String(qty)); const at = days.read(); fill(bill, at.date && h('div', { class: 'kv' }, h('span', {}, visit ? 'Your visit' : 'For'), h('b', {}, `${day(at.date)}${at.time ? `, ${clockOf(at.time)}` : ''}`)), h('div', { class: 'kv' }, h('span', {}, `${i.title}${qty > 1 ? ` × ${qty}` : ''}`), rupees(z.pricePaise * qty)), get.how === 'courier' && h('div', { class: 'kv' }, h('span', {}, 'Courier'), i.courierFeePaise ? rupees(i.courierFeePaise) : 'Free'), h('div', { class: 'kv strong' }, h('span', { style: { color: 'inherit' } }, 'Total'), rupees(total())), advance() < total() && [h('div', { class: 'kv' }, h('span', {}, 'To pay now'), h('b', {}, rupees(advance()))), h('div', { class: 'kv' }, h('span', {}, visit ? 'At your visit' : 'When it is ready'), rupees(total() - advance()))], h('div', { class: 'small soft' }, 'No extra fees are added.')) }; draw(); clockOn('order_s')
  // Said before paying, so nothing on the next page is a surprise.
  const step = (n, label, ic) => h('button', { type: 'button', class: 'round', 'aria-label': label, onclick: () => { qty = Math.max(1, Math.min(most, qty + n)); draw() } }, ic)
  return h('main', { class: 'page split' }, top(`/@${handle}/item/${i.id}`, visit ? 'Book a visit' : 'Your order', h('span', { class: 'chip' }, 'Step 1 of 2')),
    h('div', { class: 'stack' }, whoNote(handle, who, () => show(() => orderScreen(handle, sizeId))), days.el, !visit && s.kind === 'product' && most > 1 && h('div', { class: 'card s' }, h('div', { class: 'row' }, h('h3', { class: 'grow' }, 'How many?'), step(-1, 'One less', '–'), number, step(1, 'One more', icon('plus')))), handovers[0] !== 'online' && handovers[0] !== 'at_studio' && get.el, tape?.el, asks.el, h('div', { class: 'card' }, field('Anything else the shop should know?', notes)), you.el),
    h('div', { class: 'stack' }, h('div', { class: 'card' }, h('div', { class: 'row' }, pic(shopPhoto(i.photos[0]), 't', i.title), h('div', { class: 'grow' }, h('h3', {}, i.title), z.label !== 'Standard' && h('div', { class: 'small soft' }, z.label), h('div', { class: 'small soft' }, s.name))), h('hr', { class: 'line' }), bill), h('div', { class: 'small soft' }, s.refundRule),
      h('div', { class: 'bar' }, h('div', {}, err, press('Go to payment', async () => {
        fill(err); if (!days.ready()) { fill(err, visit ? 'Please pick a day and a time.' : 'Please pick a day.'); days.el.scrollIntoView({ block: 'center' }); return }
        const form = { from: who?.from, ...you.read(), ...days.read(), ...get.read(), measurements: tape?.read(), notes: notes.value.trim(), items: [{ sizeId, quantity: qty, choices: asks.read() }], expectedPaise: total() }, o = await api('POST', `/api/shops/${handle}/checkout`, { screenKey: keyFor([handle, form]), ...form })
        sent(); clockOff('order_s'); remember({ kind: 'o', link: o.link, handle, item: i.title, state: 'pending_payment' }); payFor(o.link)
      }, { onfail: e => { fill(err, say(e)); if (e.code === 'PRICE_CHANGED') { delete cache[handle]; setTimeout(() => show(() => orderScreen(handle, sizeId)), 1500) } } })))))
}

// ───────── ask for a price ─────────
async function askScreen(handle, itemId) {
  const s = await shopOf(handle), i = s.items.find(x => x.id === itemId), who = await whose(handle), photos = []
  let useOld = Boolean(who?.photos.length); clockOn('ask_s')
  const what = input({ maxlength: 80, placeholder: s.kind === 'service' ? 'For example, bridal makeup at home' : 'For example, a blouse like this photo' }), wish = input({ type: 'date', min: isoDay(1), max: isoDay(365) }), budget = money(), notes = input({ rows: 3, maxlength: 1000, placeholder: 'Colours, design, people, anything that matters' })
  const tape = s.tailored ? sizePart() : null, asks = questions(s.orderQuestions), you = youPart(who ?? {}), err = h('p', { class: 'err', role: 'alert' })
  return h('main', { class: 'page split' }, top(i ? `/@${handle}/item/${i.id}` : `/@${handle}`, 'Ask for a price'),
    h('div', { class: 'stack' }, whoNote(handle, who, () => show(() => askScreen(handle, itemId))), h('div', { class: 'card' }, i ? h('div', { class: 'row' }, pic(shopPhoto(i.photos[0]), 't', i.title), h('div', { class: 'grow' }, h('h3', {}, i.title), h('div', { class: 'small soft' }, priceOf(i)))) : field('What would you like?', what), who?.photos.length > 0 && h('button', { type: 'button', class: 'pick', 'aria-pressed': 'true', onclick: e => { useOld = !useOld; e.currentTarget.setAttribute('aria-pressed', String(useOld)); e.currentTarget.lastChild.textContent = useOld ? 'Added' : 'Tap to add' } }, icon('photo'), h('span', { class: 'grow' }, `The ${count(who.photos.length, 'photo')} you sent on ${CHANNEL[who.channel]}`), h('span', { class: 'small strong' }, 'Added')),
      h('div', { class: 'field' }, h('span', {}, who?.photos.length ? 'More photos' : 'Photos of what you like'), photoBox(photos, `/api/shops/${handle}/photos`, 6 - (who?.photos.length ?? 0)))),
      h('div', { class: 'card' }, field(s.kind === 'service' ? 'Which day?' : 'When do you need it?', wish), field('Your budget', budget, 'If you like. It helps the shop suggest something that fits.'), field('Tell the shop more', notes)), tape?.el, asks.el, you.el),
    h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h3', {}, 'What happens next'), h('div', { class: 'steps' }, ['You send this. It is free', `${s.name} answers with a price and a ready day`, 'You say yes and pay the advance, or say no'].map((t, n) => h('div', { class: `step ${n ? '' : 'now'}` }, t)))),
      h('div', { class: 'bar' }, h('div', {}, err, press('Send my request', async () => {
        fill(err)
        const form = { from: who?.from, ...you.read(), ...(i ? { itemId: i.id } : { item: what.value.trim() }), wantedOn: wish.value, budgetPaise: toPaise(inOf(budget).value), notes: notes.value.trim(), choices: asks.read(), measurements: tape?.read(), photos: [...(useOld ? who.photos : []), ...photos.map(p => p.id)] }, { link: l } = await api('POST', `/api/shops/${handle}/quotes`, { screenKey: keyFor([handle, form]), ...form }); sent()
        clockOff('ask_s'); remember({ kind: 'q', link: l, handle, item: i?.title ?? what.value.trim(), state: 'requested' }); go(`/q/${l}`, true)
      }, { onfail: e => fill(err, say(e)) })))))
}

// ───────── the price ─────────
async function quoteScreen(l) {
  const q = await api('GET', `/api/quotes/${l}`), b = q.brief, src = id => `/api/quotes/${l}/photos/${id}`
  // They already said yes on this phone: go straight to that order.
  const done = mine().find(o => o.kind === 'o' && o.quote === l); if (q.orderState && q.orderState !== 'expired' && done) return go(`/o/${done.link}`, true)
  if (!q.needsYourNumber) remember({ kind: 'q', link: l, handle: q.handle, item: b.item, state: q.status })
  const brief = h('div', { class: 'card' }, h('h3', {}, 'What you asked for'), h('div', { class: 'strong' }, b.item), b.photos?.length > 0 && h('div', { class: 'photos' }, b.photos.map(id => h('button', { 'aria-label': 'Open photo', onclick: () => bigPhoto(src(id)) }, pic(src(id), '', 'Your photo')))), h('div', { class: 'kv' }, h('span', {}, 'For'), day(q.wantedOn)), b.notes && h('p', { class: 'soft pre' }, b.notes), Object.entries(b.choices ?? {}).map(([k, v]) => h('div', { class: 'kv' }, h('span', {}, words(k)), v)))
  const chat = q.canChat ? link(`/c/${l}`, { class: 'btn quiet' }, icon('chat'), `Message ${q.shop}`) : q.channel && h('p', { class: 'center small soft' }, `Questions? Write to ${q.shop} on ${CHANNEL[q.channel]}, where you got this.`)
  const page = (title, ...parts) => h('main', { class: 'page split' }, top(`/@${q.handle}`, title), ...parts)
  if (q.status === 'requested') { const t = setInterval(async () => { const n = await api('GET', `/api/quotes/${l}`).catch(() => q); if (n.status !== q.status) again() }, 8000); onLeave(() => clearInterval(t)); return page(q.shop, h('div', { class: 'stack' }, h('div', { class: 'card night' }, h('span', { class: 'chip dark start' }, 'Sent'), h('h2', {}, `${q.shop} is working out your price`), h('p', { class: 'soft' }, 'It will appear on this page. Keep the page, or come back to it from Your orders.')), !q.updatesOnWhatsapp && q.canChat && whatsappPart(`/api/quotes/${l}`, q.phoneEnds, 'when the price is ready'), chat), h('div', { class: 'stack' }, brief)) }
  if (['declined', 'accepted'].includes(q.status) || (q.orderState && q.orderState !== 'expired' && q.orderState !== 'pending_payment')) {
    if (q.status === 'declined') return page(q.shop, h('div', { class: 'stack' }, h('div', { class: 'card' }, empty('close', 'This request is closed', 'No price is open here any more. You can always ask again.'), link(`/@${q.handle}/ask`, { class: 'btn' }, 'Ask for something else'), chat)), h('div', { class: 'stack' }, brief))
    if (q.orderState !== 'pending_payment' && q.orderState !== 'expired') return page(q.shop, h('div', { class: 'stack' }, h('div', { class: 'card' }, empty('check', 'You said yes to this one', `Order ${q.orderRef ?? ''} has its own private page.`), link(`/o/${l}`, { class: 'btn' }, 'Open my order'), chat)), h('div', { class: 'stack' }, brief))
  }
  if (q.status === 'expired') { const again = input({ type: 'date', min: isoDay(1), value: q.wantedOn >= isoDay(1) ? q.wantedOn : '' }); return page(q.shop, h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h2', {}, 'This price has ended'), h('p', { class: 'soft' }, 'Prices stay open for 48 hours, because the shop keeps a place for you. Ask again with one tap.'), field('When do you need it?', again), press('Ask again', async () => { const form = { wantedOn: again.value }, { link: n } = await api('POST', `/api/quotes/${l}/ask-again`, { screenKey: keyFor(['ask-again', l, form]), ...form }); sent(); remember({ kind: 'q', link: n, handle: q.handle, item: b.item, state: 'requested' }); go(`/q/${n}`, true) })), chat), h('div', { class: 'stack' }, brief)) }
  let version = 'main'; const main = { t: q.terms, total: q.totalPaise, adv: q.advancePaise }, simple = q.simpleTerms && { t: q.simpleTerms, total: q.simpleTotalPaise, adv: q.simpleAdvancePaise }, now = () => version === 'main' ? main : simple
  const get = handoverPart(q.handover, () => draw(), { courier: q.terms.courierPaise ? rupees(q.terms.courierPaise) : 'free' }), you = q.needsYourNumber ? youPart({ name: q.buyer, phone: q.knownPhone }) : null, err = h('p', { class: 'err', role: 'alert' }), go1 = h('span'), bill = h('div', { class: 'card s' })
  const draw = () => { const x = now(), sent = get.how === 'courier' ? x.t.courierPaise : 0, later = x.total + sent - x.adv; fill(go1, `Say yes, pay ${rupees(x.adv)}`); fill(bill, h('div', { class: 'kv' }, h('span', {}, 'To pay now'), h('b', {}, rupees(x.adv))), later > 0 && h('div', { class: 'kv' }, h('span', {}, `${x.t.time ? 'At your visit' : 'When it is ready'}${sent ? `, with ${rupees(sent)} courier` : ''}`), rupees(later))) }
  draw()
  const card = (v, x, name) => { const el = h('button', { type: 'button', class: 'card', 'aria-pressed': String(v === version), onclick: () => { version = v; for (const e of cards) e.style.boxShadow = e === el ? 'inset 0 0 0 2px var(--pink), var(--lift)' : ''; draw() } }, h('div', { class: 'row between' }, h('h3', {}, name), h('span', { class: 'big' }, rupees(x.total))), h('p', { class: 'pre' }, x.t.included), h('div', { class: 'kv' }, h('span', {}, x.t.time ? 'On' : 'Ready'), `${day(x.t.readyOn)}${x.t.time ? `, ${clock(`2000-01-01T${x.t.time}:00+05:30`)}` : ''}`), x.t.revisions != null && h('div', { class: 'kv' }, h('span', {}, 'Rounds of changes'), String(x.t.revisions)), h('div', { class: 'kv' }, h('span', {}, 'To pay now'), h('b', {}, rupees(x.adv))), x.t.notes && h('p', { class: 'small soft pre' }, x.t.notes)); return el }
  const cards = [card('main', main, simple ? 'As you asked' : 'Your price'), simple && card('simple', simple, `Simpler, saves ${rupees(main.total - simple.total)}`)].filter(Boolean); if (simple) cards[0].style.boxShadow = 'inset 0 0 0 2px var(--pink), var(--lift)'
  return page(q.shop, h('div', { class: 'stack' }, h('div', { class: 'row between' }, h('h2', {}, `Your price is here${q.buyer ? `, ${q.buyer.split(' ')[0]}` : ''}`), h('span', { class: 'chip warn' }, icon('clock'), leftUntil(q.openUntil))), cards, brief),
    h('div', { class: 'stack' }, q.handover[0] !== 'online' && q.handover[0] !== 'at_studio' && get.el, you?.el, bill, chat, h('button', { class: 'text mid', onclick: () => sure('Say no to this price?', 'The shop will be told. You can ask again at any time.', 'Say no', async () => { await api('POST', `/api/quotes/${l}/decline`, {}); again() }) }, 'No, thank you'),
      h('div', { class: 'bar' }, h('div', {}, err, press(go1, async () => { fill(err); const form = { version, ...get.read(), ...you?.read() }, o = await api('POST', `/api/quotes/${l}/accept`, { screenKey: keyFor(['accept', l, form]), ...form }); sent(); remember({ kind: 'o', link: o.link, quote: l, handle: q.handle, item: b.item, state: 'pending_payment' }); keep.set('orders', mine().filter(m => m.link !== l)); payFor(o.link) }, { onfail: e => fill(err, say(e)) })))))
}
/** One code, once. After that every update for this shop comes to WhatsApp. */
function whatsappPart(base, ends, what, after = () => {}, [title, ask] = ['Get a WhatsApp message', 'Yes, tell me']) {
  const box = h('div', { class: 'card' }), code = input({ inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '6-digit code' })
  fill(box, h('div', { class: 'row' }, icon('whatsapp'), h('div', { class: 'grow' }, h('h3', {}, title), h('div', { class: 'small soft' }, `${words(what)}. Only about what you order from this shop.`))), press(ask, async () => { await api('POST', `${base}/updates/code`, {}); fill(box, h('h3', {}, 'Type the code'), h('p', { class: 'small soft' }, `We sent it on WhatsApp to the number ending in ${ends}.`), code, press('Turn on', async () => { const r = await api('POST', `${base}/updates`, { code: code.value.trim() }); fill(box, h('div', { class: 'note good' }, icon('check'), 'Done. We will tell you on WhatsApp.')); after(r) })); code.focus() }, { class: 'btn quiet m' }))
  return box
}

// ───────── pay ─────────
async function payScreen(l) {
  const o = await api('GET', `/api/orders/${l}`)
  if (!o.can.pay) return go(`/o/${l}`, true)
  const bill = await api('POST', `/api/orders/${l}/pay`, {}).catch(e => { if (e.code === 'HOLD_ENDED') return null; throw e })
  if (!bill) return h('main', { class: 'page' }, top(`/o/${l}`, 'Payment'), h('div', { class: 'card' }, empty('clock', 'The time to pay has ended', 'Your place was given back. Pick a day again, and it is kept for you while you pay.', link(`/@${o.shop.handle}`, { class: 'btn auto' }, 'Pick again'))))
  if (bill.status === 'claimed') return go(`/o/${l}`, true)
  const what = o.state === 'pending_payment' ? 'Advance' : 'Balance', ref = input({ maxlength: 30, placeholder: '12 digits, from your UPI app' })
  const paid = () => { keep.set('paying', l); clockOn('pay_s'); go(`/o/${l}/check`, true) }
  const t = o.heldUntil && h('div', { class: 'note warn' }, icon('clock'), h('span', {}, `We are keeping this place for you until ${clock(o.heldUntil)}.`))
  const upiId = bill.upiLink && new URL(bill.upiLink).searchParams.get('pa')
  const how = bill.upiLink ? [h('p', {}, 'Pay with any UPI app. Then come back here and type the reference, so the shop can find your payment.'), h('a', { class: 'btn', href: bill.upiLink }, `Pay ${rupees(bill.amountPaise)} with UPI`), h('div', { class: 'row between' }, h('div', { class: 'small' }, h('div', { class: 'soft' }, 'On a laptop? Pay to this UPI ID'), h('b', { class: 'strong' }, upiId)), h('button', { class: 'text', onclick: () => copy(upiId) }, 'Copy')), field('UPI reference number', ref), press('I have paid', async () => { await api('POST', `/api/orders/${l}/claim-upi`, { reference: ref.value.replace(/\s/g, '') }); go(`/o/${l}`, true) }, { class: 'btn dark' })]
    : [h('div', { class: 'note lilac' }, icon('idea'), 'This is the pretend bank. No real money moves. The real one is Cashfree, with UPI and cards.'), press(`Pay ${rupees(bill.amountPaise)}`, async () => { await api('POST', '/demo/bank', { paymentId: bill.paymentId, result: 'pay' }); paid() }), h('div', { class: 'two' }, press('Let it fail', async () => { await api('POST', '/demo/bank', { paymentId: bill.paymentId, result: 'fail' }); toast('The payment did not go through. No money was taken. Try again.') }, { class: 'btn quiet m' }), press('Try a slow bank', () => { setTimeout(() => api('POST', '/demo/bank', { paymentId: bill.paymentId, result: 'silent' }).catch(() => {}), 8000); paid() }, { class: 'btn quiet m' }))]
  return h('main', { class: 'page' }, top(`/o/${l}`, 'Payment', o.state === 'pending_payment' && h('span', { class: 'chip' }, 'Step 2 of 2')), h('div', { class: 'card night' }, h('div', { class: 'label' }, `${what} for ${o.shop.name}`), h('div', { class: 't0' }, rupees(bill.amountPaise)), h('div', { class: 'soft small' }, o.items.map(i => i.title).join(', '))), t, h('div', { class: 'card' }, how), h('p', { class: 'small soft center' }, o.refundRule), h('button', { class: 'text mid', onclick: () => go(`/o/${l}`, true) }, 'Pay later'))
}

/** Back from the bank. There is no Pay button here, so nobody pays twice while we ask. A real bank sends the buyer to this address too. */
async function checkScreen(l) {
  const began = Date.now(), title = h('h2', {}, 'Checking with your bank'), text = h('p', { class: 'soft' }, 'This usually takes 5 to 15 seconds. Please keep this page open.'), more = h('div', { class: 'stack' }); let slow = false, asking = false
  const ask = async () => {
    if (asking) return
    asking = true
    const o = await api('POST', `/api/orders/${l}/check`, {}).catch(() => null); asking = false
    // Nothing left to pay means it arrived, or the order ended. The order page says which.
    if (o && !o.can.pay) { clearInterval(t); keep.set('paying', null); const came = ['confirmed', 'ready'].includes(o.state); if (came) clockOff('pay_s'); return go(`/o/${l}${came ? '?new' : ''}`, true) }
    if (!slow && Date.now() - began > 45_000) { slow = true; note('pay_slow', 45); fill(title, 'Your bank is slow today'); fill(text, 'You can leave this page. If the money left your account, your order updates by itself.'); fill(more, link(`/o/${l}`, { class: 'btn quiet' }, 'See my order')) }
  }
  const t = setInterval(ask, 3000); onLeave(() => clearInterval(t)); ask()
  return h('main', { class: 'page' }, top(`/o/${l}`, 'Payment'), h('div', { class: 'card night', role: 'status' }, h('span', { class: 'wait' }), title, text), h('div', { class: 'note info' }, icon('lock'), 'Please do not pay again. We are still asking about the first payment.'), more)
}

// ───────── the order ─────────
const NEXT = { confirmed: 'in_progress', in_progress: 'ready', ready: 'handed_over' }
const HISTORY = { 'price.asked': 'A new price was suggested', 'price.accepted': 'You agreed to the new price', 'price.refused': 'You kept the old price', 'photo.added': 'A photo was added', 'fabric.received': 'Your fabric arrived', 'trial.done': 'Trial done', 'sizes.confirmed': 'Your sizes were confirmed', 'payment.captured': 'Payment received', 'cash.recorded': 'Cash received' }
const STAGES = kind => kind === 'courier' ? ['Booked', 'Being made', 'Ready', 'Sent'] : kind === 'online' ? ['Booked', 'Being made', 'Ready to check', 'Delivered'] : kind === 'at_studio' ? ['Booked', 'In session', 'Finished', 'Done'] : ['Booked', 'Being made', 'Ready', 'Picked up']
async function orderPage(l) {
  let o
  try { o = await api('GET', `/api/orders/${l}`) } catch (err) { if (err.code !== 'PROVE_PHONE') throw err; return proveScreen(l, err.data) }
  const fresh = location.search === '?new', src = id => `/api/orders/${l}/photos/${id}`, m = o.money, title = o.items.map(i => i.title).join(', ')
  if (fresh) history.replaceState(history.state, '', location.pathname)
  remember({ kind: 'o', link: l, handle: o.shop.handle, item: title, state: o.state })
  if (!['completed', 'cancelled', 'expired'].includes(o.state)) { const was = JSON.stringify([o.state, m, o.paymentBeingChecked, o.paymentNotFound, o.refunds, o.priceChange, o.changes, o.files.length, o.history.length]), t = setInterval(async () => { const n = await api('GET', `/api/orders/${l}`).catch(() => null); if (n && JSON.stringify([n.state, n.money, n.paymentBeingChecked, n.paymentNotFound, n.refunds, n.priceChange, n.changes, n.files.length, n.history.length]) !== was && !document.querySelector('dialog[open]')) again() }, 10_000); onLeave(() => clearInterval(t)) }
  const maybePaid = o.can.pay && keep.get('paying') === l
  const at = ['confirmed', 'in_progress', 'ready', 'handed_over', 'completed'].indexOf(o.state), over = ['cancelled', 'expired'].includes(o.state)
  const visit = o.handover === 'at_studio', HEAD = o.paymentBeingChecked ? ['Checking your payment', `${o.shop.name} is looking for it in their bank app. This page changes by itself.`] : { pending_payment: ['One step left', `Pay the advance to book your place.${new Date(o.heldUntil) > new Date() ? ` We are keeping it for you until ${clock(o.heldUntil)}.` : ''}`], confirmed: ['You are booked', visit ? `Come on ${day(o.due)} at ${clock(o.due)}.${o.bookedWith ? ` You are booked with ${o.bookedWith}.` : ''}` : `${o.shop.name} has your order.`], in_progress: [words(o.stage), 'You will see it here when it is ready.'], ready: m.leftPaise > 0 ? o.handover === 'online' ? ['Ready for you to check', `Ask for a change, or pay ${rupees(m.leftPaise)} and the final files open.`] : ['It is ready', `Pay the balance of ${rupees(m.leftPaise)} to get it.`] : ['It is ready', o.code ? 'Show this code when you collect it.' : o.handover === 'courier' ? 'It will be sent soon.' : 'Everything is paid.'], handed_over: ['All done', 'We hope you love it.'], completed: ['All done', 'We hope you love it.'], cancelled: ['Cancelled', 'This order has ended.'], expired: ['This order ended', 'The advance was not paid in time, so the place was given back. No money was taken.'] }[o.state]
  const hero = h('div', { class: 'card night' }, h('div', { class: 'row between' }, h('span', { class: 'label' }, `Order ${o.ref}`), fresh && h('span', { class: 'chip dark' }, icon('check'), 'Paid')), h('h2', { class: 't2' }, HEAD[0]), h('p', { class: 'soft' }, HEAD[1]), o.code && h('div', { class: 'code', 'aria-label': `Pickup code ${[...o.code].join(' ')}` }, o.code))
  const ask = o.priceChange && h('div', { class: 'card', style: { boxShadow: 'inset 0 0 0 2px var(--pink), var(--lift)' } }, h('h3', {}, 'The shop suggests a new price'), h('div', { class: 'row' }, h('s', { class: 'soft' }, rupees(m.totalPaise)), h('span', { class: 'big' }, rupees(o.priceChange.newTotalPaise))), h('p', {}, o.priceChange.reason), h('p', { class: 'small soft' }, 'Nothing changes until you say yes.'), h('div', { class: 'two' }, press('Keep old price', async () => { await api('POST', `/api/orders/${l}/price`, { changeId: o.priceChange.id, accept: false }); again() }, { class: 'btn quiet m' }), press('Say yes', async () => { await api('POST', `/api/orders/${l}/price`, { changeId: o.priceChange.id, accept: true }); again() }, { class: 'btn m' })))
  const place = o.address && h('div', { class: 'card' }, h('div', { class: 'row' }, icon('pin'), h('h3', { class: 'grow' }, 'Where to go')), h('p', { class: 'pre' }, o.address.text), o.address.note && h('p', { class: 'small soft' }, o.address.note), h('div', { class: 'two' }, h('button', { class: 'btn quiet m', onclick: () => copy([o.address.text, o.address.map, o.code && `Code ${o.code}`].filter(Boolean).join('\n'), 'Copied, ready to share') }, 'Copy'), h('a', { class: 'btn dark m', target: '_blank', rel: 'noreferrer', href: o.address.map ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address.text)}` }, 'Open map')))
  const files = o.files.length > 0 && h('div', { class: 'card' }, h('h3', {}, 'Your files'), o.files.map(f => f.locked ? h('div', { class: 'row soft' }, icon('lock'), 'The final file opens after the balance is paid') : f.photo ? h('button', { 'aria-label': 'Open file', onclick: () => bigPhoto(src(f.photo)) }, pic(src(f.photo), 'wide-pic', f.preview ? 'Preview' : 'Final file')) : h('a', { class: 'row strong', href: f.link, target: '_blank', rel: 'noreferrer' }, icon('open'), f.preview ? 'Open the preview' : 'Open the final file')))
  const changes = (o.can.askChange || o.changes.asked.length > 0) && h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', {}, 'Changes'), h('span', { class: 'chip' }, `${o.changes.included ?? 0} included`)), o.changes.asked.map(c => h('div', { class: 'row top' }, h('div', { class: 'grow pre' }, c.request), h('span', { class: `chip ${c.status === 'done' ? 'good' : 'warn'}` }, c.status === 'done' ? 'Done' : 'Asked'))), o.can.askChange && !o.changes.asked.some(c => c.status === 'open') && h('button', { class: 'btn quiet m', onclick: () => sheet('Ask for a change', close => { const t = input({ rows: 4, maxlength: 1000 }); return [o.changes.asked.length >= (o.changes.included ?? 0) && h('div', { class: 'note warn' }, icon('money'), 'The included rounds are used. The shop may suggest an extra price first.'), field('What should be different?', t), press('Send', async () => { await api('POST', `/api/orders/${l}/change`, { request: t.value }); close(); again() })] }) }, 'Ask for a change'))
  const moved = ['confirmed', 'in_progress'].includes(o.state) && o.history.filter(e => e.kind === 'date.changed').at(-1)?.data
  const photos = o.history.filter(e => e.photo), stage = STAGES(o.handover)
  const review = o.review ? h('div', { class: 'card' }, h('h3', {}, 'Your review'), h('span', { class: 'chip good start' }, icon('star'), `${o.review.stars} of 5`), o.review.words && h('p', {}, o.review.words), o.review.reply && h('p', { class: 'small soft' }, `${o.shop.name}: ${o.review.reply}`)) : o.can.review && reviewPart(l, again)
  return h('main', { class: 'page split' }, top(`/@${o.shop.handle}`, o.shop.name, link(`/c/${l}`, { class: 'round', 'aria-label': `Message ${o.shop.name}` }, icon('chat'))),
    h('div', { class: 'stack' }, hero, o.paymentNotFound && h('div', { class: 'note bad' }, icon('warning'), h('span', {}, h('b', {}, `${o.shop.name} could not find your payment. `), 'Look up the reference number in your UPI app and send it again. If the money left your account, message the shop before you pay again.')), maybePaid && !o.paymentNotFound && h('div', { class: 'note warn' }, icon('clock'), h('span', { class: 'grow' }, 'You started a payment and we have not seen it yet. ', link(`/o/${l}/check`, { class: 'strong under-line' }, 'Check again before you pay'), '.')), moved && h('div', { class: 'note warn' }, icon('clock'), h('span', {}, h('b', {}, `New date: ${day(moved.to)}${visit ? ` at ${clock(moved.to)}` : ''}. `), `It was ${day(moved.from)}${visit ? ` at ${clock(moved.from)}` : ''}.${moved.reason ? ` ${o.shop.name} says: ${moved.reason}` : ''}`)), ask, review, !over && at >= 0 && h('div', { class: 'card' }, h('div', { class: 'steps' }, stage.map((t, n) => h('div', { class: `step ${n < at || at >= 3 ? 'on' : n === at ? 'now' : ''}`, 'aria-current': n === at ? 'step' : null }, h('div', { class: n === at ? 'strong' : 'soft' }, n === at ? words(o.stage) : t, n === (visit ? 1 : 2) && at < n && h('div', { class: 'small soft' }, `${day(o.due)}${visit ? `, ${clock(o.due)}` : ''}`))))), o.tracking && h('div', { class: 'kv' }, h('span', {}, 'Parcel number'), o.tracking)),
      o.fabric === 'waiting' && h('div', { class: 'note info' }, icon('box'), 'Next: bring or send your fabric. Work starts when it arrives.'), o.measurements && !o.measurements.confirmed && !over && h('div', { class: 'note info' }, icon('ruler'), o.measurements.source === 'at_boutique' ? 'Next: visit the shop once, so they can measure you.' : 'The shop is checking the sizes you typed.'), place, files, changes, photos.length > 0 && h('div', { class: 'card' }, h('h3', {}, 'Photos from the shop'), h('div', { class: 'photos' }, photos.map(e => h('button', { 'aria-label': 'Open photo', onclick: () => bigPhoto(src(e.photo)) }, pic(src(e.photo), '', 'Photo from the shop')))))),
    h('div', { class: 'stack' }, h('div', { class: 'card' }, h('h3', {}, 'Your order'), o.items.map(i => h('div', {}, h('div', { class: 'kv' }, h('b', { class: 'strong', style: { color: 'var(--ink)' } }, `${i.title}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`), rupees(i.pricePaise * i.quantity)), Object.entries(i.choices ?? {}).map(([k, v]) => h('div', { class: 'small soft' }, `${words(k)}: ${v}`)))), m.courierPaise > 0 && h('div', { class: 'kv' }, h('span', {}, 'Courier'), rupees(m.courierPaise)), h('hr', { class: 'line' }), h('div', { class: 'kv strong' }, h('span', { style: { color: 'inherit' } }, 'Total'), rupees(m.totalPaise)), h('div', { class: 'kv' }, h('span', {}, 'Paid'), rupees(m.paidPaise + m.cashPaise)), m.leftPaise > 0 && !over && h('div', { class: 'kv' }, h('span', {}, 'Left to pay'), rupees(m.leftPaise)), o.refunds.map(r => { const [tone, text] = REFUND[r.status](o.shop.name); return h('div', { class: `note ${tone}` }, icon('money'), `${rupees(r.amountPaise)} ${text}`) })),
      !o.updatesOnWhatsapp && !over && at < 3 && o.state !== 'pending_payment' && whatsappPart(`/api/orders/${l}`, o.phoneEnds, 'when it is ready'), link(`/c/${l}`, { class: 'btn quiet' }, icon('chat'), `Message ${o.shop.name}`),
      ['handed_over', 'completed'].includes(o.state) && h('a', { class: 'btn quiet', target: '_blank', rel: 'noopener noreferrer', href: `https://wa.me/?text=${encodeURIComponent(`I ordered from ${o.shop.name}: ${location.origin}/@${o.shop.handle}`)}` }, icon('whatsapp'), 'Tell a friend about this shop'),
      over && link(`/@${o.shop.handle}`, { class: 'btn' }, 'Order again'), o.can.cancel && h('button', { class: 'text mid', onclick: () => sure('Cancel this order?', m.paidPaise ? `${o.refundRule} You can still cancel in time, so ${rupees(m.paidPaise)} comes back to you.` : 'Nothing was paid, so nothing is owed.', 'Cancel my order', async () => { await api('POST', `/api/orders/${l}/cancel`, {}); again() }) }, 'Cancel this order'),
      o.can.pay && h('div', { class: 'bar' }, h('div', {}, link(`/o/${l}/pay`, { class: 'btn' }, o.paymentNotFound ? 'Open the payment again' : o.state === 'pending_payment' ? `Pay ${rupees(m.advancePaise)} to book` : `Pay the balance, ${rupees(m.leftPaise)}`)))))
}
/** What really happened to the money. Green only when it is back. */
const REFUND = {
  processed: () => ['good', 'was returned to you.'], sent: () => ['info', 'is on its way. Your bank may take a few days to show it.'], queued: () => ['info', 'is being sent back to you.'],
  manual: shop => ['warn', `will be sent by ${shop} from their UPI app. This changes when they have sent it.`],
  on_hold: shop => ['warn', `is waiting at the bank. ${shop} has been told, and we keep trying.`], failed: () => ['bad', 'could not be sent yet. We have been told and are working on it. You are still owed this money.'],
}
/** Ready words, so a review takes two taps. The unhappy ones are just as easy to pick. */
const REVIEW = [['Not like the photos', 'It was late', 'Finish could be better', 'Slow to answer'], ['Just like the photos', 'Right on time', 'Lovely finish', 'Easy to talk to']]
function reviewPart(l, again) {
  let stars = 0; const t = input({ rows: 3, maxlength: 1000, placeholder: 'If you like', 'aria-label': 'Say more, if you like' }), row = h('div', { class: 'row', role: 'radiogroup', 'aria-label': 'Stars' }), draw = () => fill(row, [1, 2, 3, 4, 5].map(n => { const s = icon('star'); s.style.width = s.style.height = '32px'; if (n <= stars) s.style.fill = 'var(--pink)'; return h('button', { role: 'radio', 'aria-checked': String(n === stars), 'aria-label': count(n, 'star'), style: { width: '44px', height: '44px', color: 'var(--pink)', display: 'grid', placeItems: 'center' }, onclick: () => { stars = n; draw(); fill(chips, REVIEW[n > 3 ? 1 : 0].map(w => h('button', { type: 'button', class: 'pill', onclick: () => { if (!t.value.includes(w)) t.value = [t.value.trim().replace(/[.]$/, ''), w].filter(Boolean).join('. ') } }, w))) } }, s) })), chips = h('div', { class: 'row wrap' }); draw()
  return h('div', { class: 'card' }, h('h3', {}, 'How was it?'), row, chips, t, press('Send review', async () => { if (!stars) return toast('Tap the stars first'); await api('POST', `/api/orders/${l}/review`, { stars, words: t.value.trim() }); again() }))
}
/** The link came through a chat the seller can read too. One code proves who this is, and gives them a link of their own. */
const proveScreen = (l, d) => { const own = mine().find(o => o.kind === 'o' && o.ref === d.ref); if (own) return go(`/o/${own.link}`, true); return h('main', { class: 'page' }, h('header', { class: 'top' }, brand(), h('h1', { class: 'grow t3' }, `Order ${d.ref ?? ''}`)), h('div', { class: 'card night' }, h('h2', {}, 'Is this your order?'), h('p', { class: 'soft' }, 'This link was posted in a chat, so we check once that it is you. Your pickup code and address stay safe.')), whatsappPart(`/api/orders/${l}`, d.phoneEnds, 'the code comes on WhatsApp, and later we tell you there when it is ready', r => r.link && setTimeout(() => go(`/o/${r.link}`, true), 700), ['Confirm your number', 'Send me the code'])) }

// ───────── chat ─────────
async function chatScreen(l) {
  const src = id => `/api/chat/${l}/photos/${id}`, known = mine().find(o => o.link === l), t = talk('buyer', src), w = writer(b => api('POST', `/api/chat/${l}/messages`, b).then(t.add), { photo: () => pickPhoto(`/api/chat/${l}/photos`, async p => { try { t.add(await api('POST', `/api/chat/${l}/messages`, { clientId: newId(), photos: [p.id] })) } catch (e) { toast(say(e)) } }) })
  const order = () => api('GET', `/api/orders/${l}`).then(o => ({ to: `/o/${l}`, handle: o.shop.handle, shop: o.shop.name, what: o.items.map(i => i.title).join(', '), state: words(o.stage) })), quote = () => api('GET', `/api/quotes/${l}`).then(q => ({ to: `/q/${l}`, handle: q.handle, canChat: q.canChat, shop: q.shop, what: q.brief.item, state: q.status === 'sent' ? 'Price sent' : 'Waiting for the price' }))
  // A link the seller can read too opens no chat. The order page asks for a code first, and a price has its own page.
  const about = await (known?.kind === 'q' ? quote().catch(order) : order().catch(e => { if (e.code === 'PROVE_PHONE') throw e; return quote() })).catch(e => { if (e.code === 'PROVE_PHONE') return null; throw e })
  if (!about || about.canChat === false) return go(`/${about ? 'q' : 'o'}/${l}`, true)
  const s = await shopOf(about.handle).catch(() => null)
  live(`/api/chat/${l}/events`, { message: t.add, news: n => t.gone(n.deleted) })
  return h('main', { class: 'page' }, top(about.to, about.shop), link(about.to, { class: 'card s' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'strong cut' }, about.what), h('div', { class: 'small soft' }, about.state)), icon('next'))), h('div', { class: 'note info' }, icon('lock'), known?.kind === 'q' ? 'Only you and the shop can read this.' : 'Only you and the shop can read this. Never share your pickup code here.'), t.box, s && h('p', { class: 'center small soft' }, `${about.shop} is open from ${clockOf(s.opens)} to ${clockOf(s.closes)}. A person there sends every reply.`), h('div', { class: 'dock' }, h('div', { style: { maxWidth: '528px', width: '100%', margin: '0 auto' } }, w.el)))
}

// ───────── your orders, and a lost link ─────────
const STATE = { requested: ['Waiting for the price', 'warn'], sent: ['Price is here', 'pink'], expired: ['Ended', ''], declined: ['Closed', ''], accepted: ['Ordered', 'good'], pending_payment: ['Pay to book', 'warn'], confirmed: ['Booked', 'info'], in_progress: ['Being made', 'info'], ready: ['Ready', 'good'], handed_over: ['Done', 'good'], completed: ['Done', 'good'], cancelled: ['Cancelled', ''] }
async function ordersScreen() {
  // The newest state of each, asked again. A link that ended is dropped quietly.
  const list = (await Promise.all(mine().slice(0, 15).map(async o => { try { if (o.kind === 'o') { const n = await api('GET', `/api/orders/${o.link}`); return { ...o, state: n.state, shop: n.shop.name, due: n.due } } const n = await api('GET', `/api/quotes/${o.link}`); return n.orderState ? null : { ...o, state: n.status, shop: n.shop } } catch (e) { return e.code === 'LINK_NOT_FOUND' ? null : o } }))).filter(Boolean)
  const p = phoneInput({ value: me().phone ?? '' }), r = input({ placeholder: 'TZ-ABC123', autocapitalize: 'characters', maxlength: 12 })
  return h('main', { class: 'page' }, top('/', 'Your orders'), list.length ? list.map(o => link(`/${o.kind}/${o.link}`, { class: 'card s' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'strong cut' }, o.item), h('div', { class: 'small soft' }, [o.shop, o.due && !['handed_over', 'completed', 'cancelled', 'expired'].includes(o.state) && due(o.due)].filter(Boolean).join(' · '))), h('span', { class: `chip ${STATE[o.state]?.[1] ?? ''}` }, STATE[o.state]?.[0] ?? words(o.state)), icon('next')))) : empty('orders', 'No orders on this phone', 'What you order or ask for appears here by itself.'),
    h('div', { class: 'card' }, h('h3', {}, 'Lost your link?'), h('p', { class: 'small soft' }, 'If you turned on WhatsApp messages, we send the link there again.'), field('Phone', p), field('Order number', r), press('Send me the link', async () => { await api('POST', '/api/orders/recover', { phone: inOf(p).value, ref: r.value }); toast('If the two match, the link is on its way to WhatsApp') }, { class: 'btn quiet' })))
}
/** Meta asks every app for this page. It says only what the app really does. */
const deletePage = async () => h('main', { class: 'page' }, top('/', 'Delete your data'),
  h('div', { class: 'card' }, h('h2', {}, 'If you wrote to a shop'), h('p', {}, 'Take the message back in Instagram, Facebook or WhatsApp. It is then deleted here too, with its photos.'), h('p', {}, 'Every chat deletes itself 30 days after its last message. It stays longer only while an order is open.')),
  h('div', { class: 'card' }, h('h2', {}, 'If you own a shop'), h('p', {}, 'Open your shop, then More, then Instagram, Facebook, WhatsApp, and tap Turn off. Our key to your account is deleted at once, and we ask Meta to stop sending us your messages.')))
const front = async () => h('main', { class: 'page' }, h('header', { class: 'top' }, brand(), h('b', { class: 'strong grow' }, 'TheZeroApp')), h('div', { class: 'card night', style: { padding: '28px 22px', gap: '16px' } }, h('h1', {}, 'From comment to paid order, on one screen'), h('p', { class: 'soft' }, 'For people who sell on Instagram in India. Your shop link, your chats, your orders and your money in one calm place.'), h('a', { class: 'btn', href: '/studio' }, 'Open my shop')), link('/orders', { class: 'card s' }, h('div', { class: 'row' }, icon('orders'), h('div', { class: 'grow strong' }, 'I bought something'), icon('next'))))

start(() => { const [a = '', b, c] = path(); return show(() => a.startsWith('@') ? b === 'item' ? itemScreen(a.slice(1), c) : b === 'order' ? orderScreen(a.slice(1), c) : b === 'ask' ? askScreen(a.slice(1), c) : shopScreen(a.slice(1)) : a === 'o' ? c === 'pay' ? payScreen(b) : c === 'check' ? checkScreen(b) : orderPage(b) : a === 'q' ? quoteScreen(b) : a === 'c' ? chatScreen(b) : a === 'orders' ? ordersScreen() : a === 'delete-data' ? deletePage() : front()) })
