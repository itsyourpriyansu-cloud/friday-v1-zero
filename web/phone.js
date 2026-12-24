// The pretend phone of a buyer, only on this PC. What you write here travels the same road as real news from Meta.
import { api, bigPhoto, CHANNEL, choose, clock, field, fill, h, icon, input, linked, onLeave, pickPhoto, press, say, show, start, toast } from './ui.js'

const PEOPLE = [['priya_m', 'Priya M'], ['ananya.r', 'Ananya R'], ['rahul_k', 'Rahul K']]
start(() => show(async () => {
  const accounts = await api('GET', '/demo/accounts'), shops = [...new Set(accounts.map(a => a.shop))]; let shop = shops[0], channel = 'instagram', view = 'dm', person = PEOPLE[0], post = null, last = ''
  const talk = h('div', { class: 'talk buyer', role: 'log' }), who = h('div', { class: 'stack' }), under = h('div'), text = input({ rows: 2, placeholder: 'Write as the buyer' }), account = () => accounts.find(a => a.shop === shop && a.channel === channel)
  const id = () => channel === 'whatsapp' ? `9190000001${String(10 + PEOPLE.indexOf(person)).padStart(2, '0')}` : `${channel}_${person[0]}`
  const load = async () => {
    const a = account(); if (!a) return fill(talk, h('p', { class: 'soft center' }, `${shop} has not connected ${CHANNEL[channel]}.`))
    const all = await api('GET', `/demo/phone?channel=${channel}&account=${encodeURIComponent(a.account)}&person=${encodeURIComponent(id())}`), list = all.filter(m => view === 'dm' ? m.kind === 'dm' : m.kind !== 'dm'), key = JSON.stringify(list.map(m => [m.id, m.body])) + view + id()
    if (key === last) return
    last = key
    fill(talk, list.length ? list.map(m => [view !== 'dm' && m.on && !m.fromShop && h('div', { class: 'when' }, `${m.person === id() ? 'You' : m.person}, under "${m.on}"`), h('div', { class: `msg ${m.fromShop || (view !== 'dm' && m.person !== id()) ? '' : 'me'}` }, m.photo && h('button', { 'aria-label': 'Open photo', onclick: () => bigPhoto(`/demo/photos/${m.photo}`) }, h('img', { src: `/demo/photos/${m.photo}`, alt: 'Photo' })), linked(m.body ?? '')), h('div', { class: `under ${m.fromShop ? 'left' : ''}` }, clock(m.at), !m.fromShop && view === 'dm' && m.body !== 'You deleted this message' && h('button', { class: 'text small', style: { minHeight: '24px', marginLeft: '8px' }, onclick: () => send({ kind: 'delete', id: m.id }) }, 'Unsend'))]) : h('p', { class: 'soft center' }, view === 'dm' ? 'No messages yet.' : 'No comments yet.'))
  }
  const send = async b => { try { await api('POST', '/demo/phone', { channel, account: account().account, person: id(), name: person[1], ...b }); text.value = ''; last = ''; await load() } catch (e) { toast(say(e)) } }
  const draw = () => {
    const a = account(); post ??= a?.posts?.[0] ?? 'New post'; last = ''
    fill(who, field('Shop', h('select', { class: 'in', onchange: e => { shop = e.target.value; post = null; draw() } }, shops.map(s => h('option', { selected: s === shop }, s)))), choose(Object.entries(CHANNEL), channel, v => { channel = v; if (v === 'whatsapp') view = 'dm'; draw() }), choose(PEOPLE.map(p => [p, p[1]]), person, v => { person = v; draw() }), channel !== 'whatsapp' && choose([['dm', 'Messages'], ['comment', 'Comments']], view, v => { view = v; draw() }))
    fill(under, view === 'comment' && a?.posts?.length ? h('select', { class: 'in', 'aria-label': 'Under which post', onchange: e => { post = e.target.value } }, a.posts.map(p => h('option', { selected: p === post }, p))) : null); load().catch(e => toast(say(e)))
  }
  draw(); const t = setInterval(() => load().catch(() => {}), 2000); onLeave(() => clearInterval(t))
  return h('main', { class: 'page split' }, h('header', { class: 'top' }, h('span', { class: 'round' }, icon('phone')), h('h1', { class: 'grow', style: { fontSize: '19px' } }, 'Pretend phone of a buyer')), h('div', { class: 'stack' }, h('div', { class: 'card' }, talk), h('div', { class: 'card' }, under, text, h('div', { class: 'row' }, h('div', { class: 'grow' }, press('Send', () => send(view === 'comment' ? { kind: 'comment', text: text.value, post } : { kind: 'dm', text: text.value }), { class: 'btn m' })), view === 'dm' && h('button', { class: 'round', style: { background: 'var(--fill)' }, 'aria-label': 'Send a photo', onclick: () => pickPhoto('/demo/photos', p => send({ kind: 'dm', photo: p.id, text: text.value || null })) }, icon('photo'))))), h('div', { class: 'stack' }, h('div', { class: 'card' }, who), view === 'dm' && h('button', { class: 'btn quiet m', onclick: () => send({ kind: 'seller_app', text: text.value || 'Sent from the Instagram app' }) }, 'Send as the seller, from their own app'), h('p', { class: 'small soft' }, 'Open the seller’s Chats in another window to see it arrive.')))
}))
