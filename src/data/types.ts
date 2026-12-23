/**
 * MathArtist content schema.
 *
 * All learning content is static TypeScript data (no database).
 * Text fields are Bangla and may contain inline math wrapped in `$...$`
 * (rendered with KaTeX) and **bold** markers. Use `\n` for line breaks.
 *
 * Inside TS string literals remember to escape backslashes: write
 * '$\\frac{a}{b}$' to get the TeX `\frac{a}{b}`.
 */

export type ZoneId = 'number' | 'algebra' | 'geometry' | 'trig' | 'measure'

/** A worked example revealed step by step. */
export interface WorkedExample {
  problem: string
  steps: string[]
  answer: string
}

/** A typical student mistake (from the book's "সাধারণ ভুল" boxes). */
export interface Mistake {
  wrong: string
  right: string
  why?: string
}

/** One lesson card inside a chapter. Keep each lesson bite-sized (2–4 min). */
export interface Lesson {
  id: string // e.g. "c1-l2"
  title: string
  /** A short real-life story / question that makes the topic interesting (Bangladesh context). */
  hook: string
  /** The core idea in simple Bangla, 2–6 short paragraphs or bullet lines (lines starting with "• "). */
  body: string
  /** Optional key formula/definition shown in a highlighted box (TeX allowed with $..$). */
  keyIdea?: string
  example?: WorkedExample
  mistake?: Mistake
  /** Memory trick / shortcut (মনে রাখার কৌশল). */
  trick?: string
}

export type QuestionType = 'mcq' | 'num' | 'tf'

export interface Question {
  id: string // e.g. "c1-q07"
  type: QuestionType
  /** Lesson this question belongs to (Lesson.id). */
  lesson: string
  /** 1 = easy (জ্ঞানমূলক), 2 = medium (অনুধাবন), 3 = hard (প্রয়োগ/উচ্চতর) */
  level: 1 | 2 | 3
  q: string
  /** mcq: exactly 4 options. tf: omit (options are সত্য/মিথ্যা). num: omit. */
  options?: string[]
  /**
   * mcq: index (0-3) of the correct option.
   * tf: true / false.
   * num: the numeric answer (a number). Students type a number; `tol` sets tolerance.
   */
  answer: number | boolean
  /** num only: accepted absolute tolerance (default 0.01). */
  tol?: number
  /** num only: unit shown after the input box, e.g. "মিটার". */
  unit?: string
  hint?: string
  /** Full explanation shown after answering. */
  explain: string
}

export interface Formula {
  name: string
  tex: string // pure TeX, no $ delimiters
  note?: string
}

export interface Chapter {
  id: number // 1..17 (NCTB chapter number)
  slug: string // url-safe english, e.g. "real-numbers"
  title: string // Bangla chapter title
  en: string // English title
  zone: ZoneId
  /** One-line playful promise shown on the map. */
  tagline: string
  /** Where this chapter shows up in real life (3–5 short items). */
  realLife: string[]
  /** "book" = based on the attached master book, "nctb" = written from the NCTB syllabus. */
  source: 'book' | 'nctb'
  lessons: Lesson[]
  questions: Question[]
  formulas: Formula[]
}
