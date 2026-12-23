// Starts everything on this PC: database, server and AI worker. Then open http://localhost:8787/demo
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { start } from './db/local.ts'

start()
if (!existsSync('.local/demo.json')) { console.error('No demo data yet. Run: npm run db:reset'); process.exit(1) }
const parts = ['server.ts', 'worker/index.ts'].map(file => spawn(process.execPath, [file], { stdio: 'inherit', env: { ...process.env, DEMO: '1' } }))
const stop = () => { for (const p of parts) p.kill() }
for (const p of parts) p.on('exit', stop)
process.on('SIGINT', stop).on('SIGTERM', stop).on('exit', stop)
