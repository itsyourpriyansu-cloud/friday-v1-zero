// Runs a language model on this PC with llama.cpp. Only this PC can reach it.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const file = process.env.MODEL_FILE ?? '.local/models/Qwen3.5-2B-Q4_K_M.gguf', program = '.local/llama/llama-server.exe'
for (const f of [file, program]) if (!existsSync(f)) { console.error(`Missing: ${f}`); process.exit(1) }
const model = spawn(program, ['-m', file, '--host', '127.0.0.1', '--port', '8088', '-c', '4096', '-np', '1', '-t', '4',
  '--prio', '-1', '--reasoning', 'off', '--no-mmproj', '--offline'], { stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => model.kill())
model.on('exit', code => process.exit(code ?? 0))
