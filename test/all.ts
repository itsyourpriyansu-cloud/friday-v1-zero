// Every test, in parts that run side by side:  npm test
import { spawn } from 'node:child_process'
import { start } from '../db/local.ts'

const LOAD = '50 chats at once|realistic pace', began = performance.now()
start()                                                          // once, before the parts need it
const parts: Record<string, string[]> = {
  types: ['node_modules/typescript/bin/tsc'],
  'rules and wording': ['--test', 'test/checks.test.ts', 'test/topics.test.ts'],
  'seller assistant': ['--test', 'test/assistant.test.ts'],
  'buying and selling': ['--test', 'test/shop.test.ts'],
  'one inbox': ['--test', 'test/inbox.test.ts'],
  'database rules': ['test/rules.ts'],
  'live chat under load': ['--test', `--test-name-pattern=${LOAD}`, 'test/backend.test.ts'],
  'server and worker': ['--test', `--test-skip-pattern=${LOAD}`, 'test/backend.test.ts'],
}
const results = await Promise.all(Object.entries(parts).map(([name, args], i) => new Promise<boolean>(done => {
  let out = ''
  const p = spawn(process.execPath, args, { env: { ...process.env, PART: `_${i}` } })
  for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d })
  p.on('close', code => {
    const lines = out.split('\n').filter(l => !l.startsWith('{')), count = (k: string) => lines.filter(l => l.startsWith(`ℹ ${k} `)).map(l => l.split(' ')[2]).join('+')
    console.log(`${code ? '✖' : '✔'} ${name}${count('pass') ? `: ${count('pass')} passed, ${count('fail')} failed` : ''}, ${((performance.now() - began) / 1000).toFixed(0)} s`)
    for (const l of lines) if (code || (/^ℹ/.test(l) && !/^ℹ (?:tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) /.test(l))) console.log('   ' + l)
    done(!code)
  })
})))
process.exitCode = results.every(Boolean) ? 0 : 1
