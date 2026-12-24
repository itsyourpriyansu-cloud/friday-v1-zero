// Runs a private PostgreSQL for this project in .local/pg. Your other databases are never touched.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import pg from 'pg'
import { dress, seed } from './demo.ts'

const BIN = process.env.PG_BIN ?? 'C:/Program Files/PostgreSQL/18/bin'
const DATA = '.local/pg'
export const PORT = 55432
const run = (tool: string, ...args: string[]) => execFileSync(`${BIN}/${tool}`, args, { stdio: 'ignore' })
const owner = (database: string) => `postgres://postgres@127.0.0.1:${PORT}/${database}`

export function start() {
  if (!existsSync(DATA)) {
    mkdirSync('.local', { recursive: true })
    // shortcut: no password. Only this PC can connect and it holds made-up data. Never use this for real data.
    run('initdb', '-D', DATA, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-locale')
  }
  try { run('pg_ctl', '-D', DATA, 'status') } catch {
    run('pg_ctl', '-D', DATA, '-w', '-l', '.local/pg.log', '-o', `-p ${PORT} -c listen_addresses=127.0.0.1`, 'start')
  }
}

/** Wipes one local database, builds it from schema.sql and fills it with demo data. */
export async function reset(database: 'thezeroapp' | `thezeroapp_test${string}`) {
  const admin = new pg.Client(owner('postgres'))
  await admin.connect()
  // One at a time: several test parts start together, and on a new database they would all create this user at once.
  await admin.query(`select pg_advisory_lock(hashtext('app_user'))`)
  if (!(await admin.query(`select from pg_roles where rolname = 'app_user' and rolcanlogin`)).rowCount) await admin.query(`do $$ begin create role app_user login; exception when duplicate_object then alter role app_user login; end $$`)
  await admin.query(`select pg_advisory_unlock(hashtext('app_user'))`)
  await admin.query(`drop database if exists ${database} with (force)`)
  await admin.query(`create database ${database}`)
  await admin.end()
  const db = new pg.Client(owner(database))
  await db.connect()
  try {
    await db.query(readFileSync('db/schema.sql', 'utf8'))
    const demo = await seed(db)
    if (database === 'thezeroapp') await dress(db, '.local/photos')
    return demo
  } finally { await db.end() }
}

if (import.meta.main) {
  const command = process.argv[2]
  if (command === 'stop') run('pg_ctl', '-D', DATA, 'stop')
  else if (command === 'start' || command === 'reset') {
    start()
    if (command === 'reset') {
      const demo = await reset('thezeroapp')
      writeFileSync('.local/demo.json', JSON.stringify(demo))
      console.log(`Ready: ${demo.sellers.length} shops, ${demo.chats.length} chats`)
    } else console.log(`Database running on port ${PORT}`)
  } else { console.error('Use: start, stop or reset'); process.exit(1) }
}
