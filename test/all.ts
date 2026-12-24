// Every test, in parts that run side by side:  npm test
import { spawn } from 'node:child_process'
import { start } from '../db/local.ts'

const LOAD = '50 chats at once|realistic pace', REPLIES = 'prepare themselves|no longer true|missing detail|never even loaded|floods a chat|worker killed|something, no old fact', began = performance.now()
start()                                                          // once, before the parts need it
const parts: Record<string, string[]> = {
  'server and worker': ['--test', `--test-skip-pattern=${LOAD}|${REPLIES}`, 'test/backend.test.ts'],
  'replies and worker': ['--test', `--test-name-pattern=${REPLIES}`, 'test/backend.test.ts'],
  'buying and selling': ['--test', 'test/shop.test.ts'],
  'one inbox': ['--test', 'test/inbox.test.ts'],
  'seller assistant': ['--test', 'test/assistant.test.ts'],
  'database rules': ['test/rules.ts'],
  types: ['node_modules/typescript/bin/tsc'],
  'rules and wording': ['--test', 'test/checks.test.ts', 'test/topics.test.ts', 'test/screens.test.ts'],
  'live chat under load': ['--test', `--test-name-pattern=${LOAD}`, 'test/backend.test.ts'],
}
// Four at a time, longest first: more than that and they slow each other down. The speed test runs last, alone, or it would measure the other tests.
const queue = Object.entries(parts).map(([name, args], i) => () => new Promise<boolean>(done => {
  let out = ''
  const p = spawn(process.execPath, args[0] === '--test' ? ['--test-timeout=240000', '--test-force-exit', ...args] : args, { env: { ...process.env, PART: `_${i}` } })
  for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d })
  p.on('close', code => {
    const lines = out.split('\n').filter(l => !l.startsWith('{')), count = (k: string) => lines.filter(l => l.startsWith(`ℹ ${k} `)).map(l => l.split(' ')[2]).join('+')
    console.log(`${code ? '✖' : '✔'} ${name}${count('pass') ? `: ${count('pass')} passed, ${count('fail')} failed` : ''}, ${((performance.now() - began) / 1000).toFixed(0)} s`)
    for (const l of lines) if (code || (/^ℹ/.test(l) && !/^ℹ (?:tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) /.test(l))) console.log('   ' + l)
    // On GitHub the reason is shown on the run's page, so nobody has to search the log.
    if (code && process.env.GITHUB_ACTIONS) console.log(`::error title=${name}::${lines.filter(l => /✖ failing|[Ee]rror|\.test\.ts:|^\s+(?:actual|expected|[+-]) /.test(l)).slice(0, 25).join('%0A')}`)
    done(!code)
  })
}))
const speed = queue.pop()!; let good = true
await Promise.all([1, 2, 3, 4].map(async () => { for (let next; next = queue.shift();) good = await next() && good }))
good = await speed() && good
process.exitCode = good ? 0 : 1
