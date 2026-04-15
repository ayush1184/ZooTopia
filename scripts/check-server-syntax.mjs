/**
 * Fails the process if server/index.js has duplicate top-level function declarations
 * (a common merge mistake that prevents the API from starting).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverPath = path.join(root, 'server', 'index.js')

const syntax = spawnSync(process.execPath, ['--check', serverPath], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
})
if (syntax.status !== 0) {
  console.error(syntax.stderr || syntax.stdout || 'node --check failed')
  process.exit(1)
}

const src = fs.readFileSync(serverPath, 'utf8')
const names = []
for (const line of src.split('\n')) {
  if (/^\s/.test(line)) continue
  let m = line.match(/^async function (\w+)\s*\(/)
  if (!m) m = line.match(/^function (\w+)\s*\(/)
  if (m) names.push(m[1])
}

const counts = new Map()
for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1)
const dups = [...counts.entries()].filter(([, c]) => c > 1)
if (dups.length) {
  console.error('server/index.js: duplicate top-level function(s):')
  for (const [name, c] of dups) console.error(`  ${name} (${c} declarations)`)
  process.exit(1)
}
