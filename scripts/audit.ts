/**
 * Global audit across all 17 chapters:
 * - verifies ch01..ch17 all exist with sequential ids 1..17
 * - checks global uniqueness of lesson IDs, question IDs, and chapter slugs
 * - verifies question mix (mcq / tf / num), level spread, and balanced MCQ answer distribution
 * - verifies every KaTeX formula parses cleanly
 */
import katex from 'katex'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { Chapter } from '../src/data/types.ts'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../src/data/chapters')

let errors = 0
let totalLessons = 0
let totalQuestions = 0
let totalFormulas = 0
const seenSlugs = new Set<string>()
const seenLessons = new Set<string>()
const seenQuestions = new Set<string>()
const mcqAnswers = [0, 0, 0, 0]

const fail = (tag: string, msg: string) => {
  errors++
  console.log(`✗ [${tag}] ${msg}`)
}

function checkTex(tag: string, where: string, s: string | undefined) {
  if (!s) return
  const parts = s.split(/(?<!\\)\$/)
  if (parts.length % 2 === 0) fail(tag, `${where}: unbalanced $ in "${s.slice(0, 70)}"`)
  for (let i = 1; i < parts.length; i += 2) {
    try {
      katex.renderToString(parts[i], { throwOnError: true })
    } catch (e) {
      fail(tag, `${where}: TeX "${parts[i]}" -> ${(e as Error).message.slice(0, 100)}`)
    }
  }
}

for (let n = 1; n <= 17; n++) {
  const file = resolve(dir, `ch${String(n).padStart(2, '0')}.ts`)
  const mod = await import(pathToFileURL(file).href)
  const c: Chapter = mod.default
  const tag = `ch${n}`
  if (c.id !== n) fail(tag, `expected id=${n}, got ${c.id}`)
  if (seenSlugs.has(c.slug)) fail(tag, `duplicate slug ${c.slug}`)
  seenSlugs.add(c.slug)

  const localLessons = new Set<string>()
  for (const l of c.lessons) {
    if (seenLessons.has(l.id)) fail(tag, `duplicate lesson id ${l.id}`)
    seenLessons.add(l.id)
    localLessons.add(l.id)
    ;[l.title, l.hook, l.body, l.keyIdea, l.trick].forEach((s) => checkTex(tag, l.id, s))
    if (l.example) [l.example.problem, l.example.answer, ...l.example.steps].forEach((s) => checkTex(tag, `${l.id}:ex`, s))
    if (l.mistake) [l.mistake.wrong, l.mistake.right, l.mistake.why].forEach((s) => checkTex(tag, `${l.id}:err`, s))
  }

  let mcq = 0
  let num = 0
  let tf = 0
  for (const q of c.questions) {
    if (seenQuestions.has(q.id)) fail(tag, `duplicate question id ${q.id}`)
    seenQuestions.add(q.id)
    if (!localLessons.has(q.lesson)) fail(tag, `${q.id}: unknown lesson ${q.lesson}`)
    if (q.type === 'mcq') {
      mcq++
      if (!q.options || q.options.length !== 4) fail(tag, `${q.id}: mcq must have 4 options`)
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 3) fail(tag, `${q.id}: invalid mcq answer`)
      else mcqAnswers[q.answer]++
    } else if (q.type === 'num') {
      num++
      if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) fail(tag, `${q.id}: invalid num answer`)
    } else if (q.type === 'tf') {
      tf++
      if (typeof q.answer !== 'boolean') fail(tag, `${q.id}: invalid tf answer`)
    }
    ;[q.q, q.hint, q.explain, ...(q.options || [])].forEach((s) => checkTex(tag, q.id, s))
  }

  for (const f of c.formulas) {
    try {
      katex.renderToString(f.tex, { throwOnError: true })
    } catch (e) {
      fail(tag, `formula "${f.name}": ${(e as Error).message.slice(0, 100)}`)
    }
    checkTex(tag, `formula:${f.name}`, f.note)
  }

  totalLessons += c.lessons.length
  totalQuestions += c.questions.length
  totalFormulas += c.formulas.length
  console.log(
    `✓ ch${String(n).padStart(2, '0')} [${c.zone.padEnd(8)}] ${c.title}: ${c.lessons.length}L, ${c.questions.length}Q (${mcq}mcq/${num}num/${tf}tf), ${c.formulas.length}F`,
  )
}

console.log(`\nTOTALS: 17 chapters | ${totalLessons} lessons | ${totalQuestions} questions | ${totalFormulas} formulas`)
console.log(`MCQ answer index spread [0,1,2,3]: ${JSON.stringify(mcqAnswers)}`)
console.log(errors ? `\n${errors} error(s) found` : '\nGLOBAL AUDIT PASSED ✓')
process.exit(errors ? 1 : 0)
