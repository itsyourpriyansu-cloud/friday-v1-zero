// Checks everything that arrives from a screen. Nothing reaches a module or the database without passing one of these.
import { AppError } from './db.ts'

const bad = (field: string) => new AppError('BAD_INPUT', 400, { field })
export type Body = Record<string, unknown>

export function text(v: unknown, field: string, max = 200): string {
  if (typeof v !== 'string' || !v.trim() || v.trim().length > max || v.includes('\0')) throw bad(field)
  return v.trim()
}
/** For words our replies are built from. Curly brackets mark a blank there, so they are refused. */
export function name(v: unknown, field: string, max = 80): string {
  const t = text(v, field, max)
  if (/[{}\n]/.test(t)) throw bad(field)
  return t
}
export function int(v: unknown, field: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw bad(field)
  return v
}
/** Money is always whole paise. The top is ₹50 lakh. */
export const paise = (v: unknown, field: string, min = 100) => int(v, field, min, 500_000_000)
export function oneOf<T extends string>(v: unknown, field: string, choices: readonly T[]): T {
  if (!choices.includes(v as T)) throw bad(field)
  return v as T
}
export function uuid(v: unknown, field: string): string {
  if (typeof v !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)) throw bad(field)
  return v.toLowerCase()
}
export function phone(v: unknown, field = 'phone'): string {
  const n = typeof v === 'string' ? v.replace(/[\s()-]/g, '').replace(/^0?([6-9]\d{9})$/, '+91$1') : ''
  if (!/^\+[1-9]\d{7,14}$/.test(n)) throw bad(field)
  return n
}
export function date(v: unknown, field = 'date'): string {
  if (typeof v !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(v) || new Date(v + 'T00:00:00Z').toJSON()?.slice(0, 10) !== v) throw bad(field)
  return v
}
export function time(v: unknown, field = 'time'): string {
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw bad(field)
  return v
}
export function list(v: unknown, field: string, max: number, min = 0): unknown[] {
  if (!Array.isArray(v) || v.length > max || v.length < min) throw bad(field)
  return v
}
export function object(v: unknown, field: string): Body {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(field)
  return v as Body
}
/** Empty when nothing was given. Otherwise it must pass the check. */
export const maybe = <T>(v: unknown, check: (v: unknown) => T): T | null => v == null || v === '' ? null : check(v)
/** A small set of named answers, such as flavour or lining. Only names we know are kept. */
export function answers(v: unknown, field: string, allowed: string[], max = 200): Record<string, string> {
  const o = v == null ? {} : object(v, field)
  return Object.fromEntries(Object.entries(o).filter(([, a]) => a != null && a !== '').map(([k, a]) => {
    if (!allowed.includes(k)) throw bad(`${field}.${k}`)
    return [k, text(typeof a === 'number' ? String(a) : a, `${field}.${k}`, max)]
  }))
}
/** A day and time in India. */
export const india = (day: string, at: string) => new Date(`${day}T${at.slice(0, 5)}:00+05:30`)
