// Corre vue-tsc y falla si aparece un error que no esté en la lista base.
// La lista (scripts/typecheck-baseline.txt) recoge errores que ya existían y aún no se corrigen.
// Hoy está vacía: no debe volver a crecer; al corregir una entrada se borra de la lista.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baselinePath = join(root, 'scripts', 'typecheck-baseline.txt')
const update = process.argv.includes('--update')

const run = spawnSync('pnpm', ['exec', 'vue-tsc', '--noEmit'], {
  cwd: root,
  encoding: 'utf8',
  shell: process.platform === 'win32',
  maxBuffer: 64 * 1024 * 1024
})

if (run.error) {
  console.error('No se pudo ejecutar vue-tsc:', run.error.message)
  process.exit(2)
}

// «archivo(línea,col): error TSxxxx: …» → «archivo TSxxxx» (sin la línea, que cambia con cualquier edición)
const found = new Map()
for (const line of (run.stdout + run.stderr).split(/\r?\n/)) {
  const match = line.match(/^(.+?)\(\d+,\d+\): error (TS\d+):/)
  if (!match) continue
  const key = `${match[1].replaceAll('\\', '/')} ${match[2]}`
  found.set(key, (found.get(key) ?? 0) + 1)
}

const format = map =>
  [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => `${key} x${count}`)
    .join('\n') + '\n'

if (update) {
  writeFileSync(baselinePath, format(found))
  console.log(`Lista base actualizada: ${found.size} entradas.`)
  process.exit(0)
}

const baseline = new Map()
for (const line of readFileSync(baselinePath, 'utf8').split(/\r?\n/)) {
  const match = line.match(/^(.+) x(\d+)$/)
  if (match) baseline.set(match[1], Number(match[2]))
}

const added = []
const fixed = []
for (const [key, count] of found) {
  const allowed = baseline.get(key) ?? 0
  if (count > allowed) added.push(`${key} (${count}, permitidos ${allowed})`)
}
for (const [key, allowed] of baseline) {
  if ((found.get(key) ?? 0) < allowed) fixed.push(key)
}

if (fixed.length > 0) {
  console.log('Errores de la lista base ya corregidos; bórralos de scripts/typecheck-baseline.txt:')
  fixed.forEach(key => console.log(`  - ${key}`))
}

if (added.length > 0) {
  console.error('Errores de tipos nuevos:')
  added.forEach(key => console.error(`  - ${key}`))
  console.error(
    '\nCorrígelos; la lista base no admite entradas nuevas. Detalle: pnpm exec vue-tsc --noEmit'
  )
  process.exit(1)
}

const total = [...found.values()].reduce((sum, count) => sum + count, 0)
console.log(`Tipos correctos: ${total} errores, todos en la lista base.`)
