// How well the screens work: speed, how long things take, and where people get stuck.
// Only fixed names and numbers are kept. There is no shop, person, link, message or address in here, so nothing can point at anyone.
import { AppError, pool } from '../../db.ts'
import { type Body, list, object } from '../../input.ts'

/** What a screen may report, and the largest number we believe. `ms` is thousandths of a second, `s` is seconds. */
const EVENTS: Record<string, number> = { load_ms: 60_000, tap_ms: 60_000, jump: 10_000, order_s: 3600, ask_s: 3600, pay_s: 3600, pay_slow: 3600, nothing_found: 1, error: 1, broken: 1 }
const PLACES = ['instagram', 'facebook', 'whatsapp', 'installed', 'browser']

export async function keep(b: Body): Promise<void> {
  const rows = list(b.events, 'events', 50, 1).map(e => object(e, 'events')).map(e => {
    const most = Object.hasOwn(EVENTS, String(e.event)) ? EVENTS[String(e.event)]! : -1, value = Number(e.value ?? 1), detail = e.detail ?? null
    // `detail` is one of our own codes, such as BAD_INPUT.phone. No digits and no spaces, so a number or a sentence cannot get in.
    if (most < 0 || !(value >= 0 && value <= most) || !/^[a-z_]{1,20}$/.test(String(e.screen)) || !PLACES.includes(String(e.place)) || !(detail === null || /^[A-Z_]{2,40}(\.[A-Za-z.]{1,40})?$/.test(String(detail)))) throw new AppError('BAD_INPUT', 400, { field: 'events' })
    return { event: e.event, screen: e.screen, place: e.place, wide: e.wide === true, value: Math.round(value), detail }
  })
  await pool.query('insert into ux_events (event, screen, place, wide, value, detail) select event, screen, place, wide, value, detail from jsonb_to_recordset($1::jsonb) as x(event text, screen text, place text, wide boolean, value int, detail text)', [JSON.stringify(rows)])
}

/** The aims come from the plan. `ok` is null while there is too little to judge. */
const AIMS: Record<string, [name: string, unit: string, most: number]> = {
  load_ms: ['Main picture or words are on the screen', 'ms', 2500], tap_ms: ['Slowest answer to a tap', 'ms', 200], jump: ['Page jumping while it loads, thousandths', '', 100],
  order_s: ['Filling in an order', 's', 90], ask_s: ['Asking for a price', 's', 120], pay_s: ['From paid to confirmed', 's', 15],
}
/** For you, the founder. Numbers for all shops together. */
export async function report(days = 30) {
  const rows = async (sql: string) => (await pool.query(sql, [days])).rows, since = 'at > now() - make_interval(days => $1)'
  const seen = new Map((await rows(`select event, count(*)::int n, percentile_disc(0.5) within group (order by value)::int middle, percentile_disc(0.75) within group (order by value)::int "mostPeople" from ux_events where ${since} group by event`)).map(r => [r.event, r]))
  return {
    days, times: Object.entries(AIMS).map(([event, [name, unit, aim]]) => { const r = seen.get(event); return { name, unit, aim, count: r?.n ?? 0, middle: r?.middle ?? null, mostPeople: r?.mostPeople ?? null, ok: (r?.n ?? 0) < 20 ? null : r.mostPeople <= aim } }),
    slowPayments: seen.get('pay_slow')?.n ?? 0, searchesWithNothing: seen.get('nothing_found')?.n ?? 0, broken: seen.get('broken')?.n ?? 0,
    refusals: await rows(`select detail "code", screen, count(*)::int n from ux_events where ${since} and event = 'error' group by 1, 2 order by n desc, 1, 2 limit 15`),
    places: await rows(`select place, count(*)::int n from ux_events where ${since} and event = 'load_ms' group by 1 order by n desc`),
    replies: await rows('select * from ai_health($1)'),
  }
}
