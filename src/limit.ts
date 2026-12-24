import { AppError } from './db.ts'

const TIMES = Number(process.env.LIMIT_TIMES ?? 1)               // tests are faster than people
const used = new Map<string, number[]>()

/** Refuses the action after `most` times in the window. shortcut: counted in this server's memory, move it to PostgreSQL when a second server is added. */
export function limit(key: string, most: number, minutes: number) {
  const now = Date.now(), recent = (used.get(key) ?? []).filter(t => t > now - minutes * 60_000)
  if (recent.length >= most * TIMES) throw new AppError('TOO_MANY_TRIES', 429, { waitMinutes: Math.ceil((recent[0]! + minutes * 60_000 - now) / 60_000) })
  used.set(key, [...recent, now])
}
setInterval(() => { for (const [k, t] of used) if (t.at(-1)! < Date.now() - 86_400_000) used.delete(k) }, 3_600_000).unref()
