// Rules every screen keeps: a plain sentence for each refusal, readable colours, and nothing outside the design system's scale.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (p: string) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const css = read('web/app.css'), ui = read('web/ui.js')

test('every refusal the server can give has a plain sentence on the screen', () => {
  // These never reach a person: they answer a broken program, a bank or Meta.
  const never = new Set(['BAD_CLIENT_ID', 'BAD_DRAFT', 'BAD_DRAFTS', 'BAD_JSON', 'JSON_ONLY', 'BAD_MODEL_ANSWER', 'MODEL_OFF', 'BAD_REPORT', 'BAD_SIGNATURE', 'NOT_META', 'SELLERS_ONLY', 'BAD_INPUT'])
  const files = ['server.ts', ...readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts')).map(f => `src/${f}`)]
  const codes = new Set(files.flatMap(f => [...read(f).matchAll(/AppError\([^)]*?'([A-Z][A-Z_]{3,})'/g)].map(m => m[1]!)))
  for (const m of read('server.ts').match(/FROM_DATABASE[^}]+/)![0].matchAll(/([A-Z_]{4,}): 4/g)) codes.add(m[1]!)
  assert.ok(codes.size > 60)
  assert.deepEqual([...codes].filter(c => !never.has(c) && !new RegExp(`\\b${c}: '`).test(ui)), [])
})

const token = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{3,6})`).exec(css)![1]!
function light(hex: string) {
  const full = hex.length === 4 ? [...hex.slice(1)].map(c => c + c).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map(i => { const v = parseInt(full.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05) }
test('words can be read: every colour pair passes 4.5 to 1', () => {
  assert.match(css, /\.btn \{[^}]*background: var\(--pink-ink\); color: #fff/)
  for (const [words, behind] of [['card', 'pink-ink'], ['ink', 'surface'], ['soft', 'surface'], ['soft', 'card'], ['soft', 'fill'], ['pink-ink', 'card'], ['pink-ink', 'surface'], ['pink-ink', 'blush'], ['lilac-ink', 'lilac-bg'], ['green', 'green-bg'], ['orange', 'orange-bg'], ['red', 'red-bg'], ['blue', 'blue-bg']] as const)
    assert.ok(contrast(token(words), token(behind)) >= 4.5, `${words} on ${behind}: ${contrast(token(words), token(behind)).toFixed(2)}`)
})

test('every state of returned money has its own words, and only finished ones are green', () => {
  const states = /status text not null default 'queued'\s+check \(status in \(([^)]+)\)/.exec(read('db/schema.sql'))![1]!.match(/[a-z_]+/g)!, words = /const REFUND = \{([\s\S]*?)\n\}/.exec(read('web/buyer.js'))![1]!
  assert.equal(states.length, 6)
  for (const s of states) assert.match(words, new RegExp(`\\b${s}: \\S* ?=> \\['${s === 'processed' ? 'good' : '(info|warn|bad)'}'`), s)
})

test('corners and title sizes come from the design system, never typed by hand', () => {
  assert.deepEqual([...css.matchAll(/border-radius: ([^;}]+)/g)].map(m => m[1]!.trim()).filter(v => !v.split(' ').every(p => /^(0|50%|var\(--r-(xs|sm|md|lg|xl|pill)\))$/.test(p))), [])
  for (const f of readdirSync('web').filter(f => f.endsWith('.js'))) assert.doesNotMatch(read(`web/${f}`), /borderRadius: '\d|fontWeight:|#[0-9a-f]{6}\b/i, f)
})
