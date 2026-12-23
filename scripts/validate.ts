/**
 * Content validator: `npx tsx scripts/validate.ts [chapterFile...]`
 * Checks schema rules + that every $...$ TeX segment parses with KaTeX.
 */
import katex from 'katex'
import { readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { Chapter } from '../src/data/types.ts'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../src/data/chapters')
const files = process.argv.slice(2).length
  ? process.argv.slice(2).map((f) => resolve(f))
  : readdirSync(dir).filter((f) => /^ch\d\d\.ts$/.test(f)).map((f) => resolve(dir, f))

let errors = 0
const err = (ch: string, msg: string) => {
  errors++
  console.log(`✗ [${ch}] ${msg}`)
}

function checkTex(ch: string, where: string, s: string | undefined) {
  if (!s) return
  const parts = s.split(/(?<!\\)\$/)
  if (parts.length % 2 === 0) err(ch, `${where}: unbalanced $ in "${s.slice(0, 80)}"`)
  for (let i = 1; i < parts.length; i += 2) {
    try {
      katex.renderToString(parts[i], { throwOnError: true })
    } catch (e) {
      err(ch, `${where}: TeX error "${parts[i]}" → ${(e as Error).message.slice(0, 120)}`)
    }
  }
}

for (const f of files) {
  const mod = await import(pathToFileURL(f).href)
  const c: Chapter = mod.default
  const tag = `ch${c?.id}`
  if (!c || typeof c.id !== 'number') {
    err(f, 'default export missing or invalid')
    continue
  }
  const lessonIds = new Set<string>()
  c.lessons.forEach((l, i) => {
    if (lessonIds.has(l.id)) err(tag, `duplicate lesson id ${l.id}`)
    lessonIds.add(l.id)
    const w = `lesson ${i + 1}`
    ;[l.title, l.hook, l.body, l.keyIdea, l.trick].forEach((s) => checkTex(tag, w, s))
    if (l.example) [l.example.problem, l.example.answer, ...l.example.steps].forEach((s) => checkTex(tag, w + ' example', s))
    if (l.mistake) [l.mistake.wrong, l.mistake.right, l.mistake.why].forEach((s) => checkTex(tag, w + ' mistake', s))
  })
  const qIds = new Set<string>()
  c.questions.forEach((q) => {
    const w = `question ${q.id}`
    if (qIds.has(q.id)) err(tag, `duplicate question id ${q.id}`)
    qIds.add(q.id)
    if (!lessonIds.has(q.lesson)) err(tag, `${w}: unknown lesson ${q.lesson}`)
    if (![1, 2, 3].includes(q.level)) err(tag, `${w}: bad level`)
    if (q.type === 'mcq') {
      if (!q.options || q.options.length !== 4) err(tag, `${w}: mcq needs 4 options`)
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 3 || !Number.isInteger(q.answer)) err(tag, `${w}: mcq answer must be 0-3`)
      if (q.options && new Set(q.options).size !== q.options.length) err(tag, `${w}: duplicate options`)
    } else if (q.type === 'tf') {
      if (typeof q.answer !== 'boolean') err(tag, `${w}: tf answer must be boolean`)
    } else if (q.type === 'num') {
      if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) err(tag, `${w}: num answer must be a number`)
    } else err(tag, `${w}: unknown type`)
    ;[q.q, q.hint, q.explain, ...(q.options || [])].forEach((s) => checkTex(tag, w, s))
  })
  c.formulas.forEach((fm, i) => {
    try {
      katex.renderToString(fm.tex, { throwOnError: true })
    } catch (e) {
      err(tag, `formula ${i + 1} TeX error: ${(e as Error).message.slice(0, 120)}`)
    }
    checkTex(tag, `formula ${i + 1} note`, fm.note)
  })
  console.log(`• ${tag} ${c.title}: ${c.lessons.length} lessons, ${c.questions.length} questions, ${c.formulas.length} formulas`)
}
console.log(errors ? `\n${errors} problem(s) found` : '\nAll good ✓')
process.exit(errors ? 1 : 0)
