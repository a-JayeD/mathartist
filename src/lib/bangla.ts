const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const

/** Convert ASCII digits in a number or string to Bangla digits (e.g. 12.5 → ১২.৫). */
export function bn(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)])
}

/** Convert Bangla digits to ASCII digits so numeric inputs accept both ১২.৫ and 12.5. */
export function toEnDigits(s: string): string {
  return s.replace(/[০-৯]/g, (ch) => String(BN_DIGITS.indexOf(ch as (typeof BN_DIGITS)[number])))
}

/** Parse a user's numeric answer (handles Bangla digits, commas, fractions like 3/4, whitespace). */
export function parseNumberInput(raw: string): number | null {
  const cleaned = toEnDigits(raw).replace(/,/g, '').replace(/−/g, '-').trim()
  if (!cleaned) return null
  const frac = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/)
  if (frac) {
    const a = Number(frac[1])
    const b = Number(frac[2])
    if (b === 0 || !Number.isFinite(a) || !Number.isFinite(b)) return null
    return a / b
  }
  const val = Number(cleaned)
  return Number.isFinite(val) ? val : null
}

/** Format seconds into mm:ss with Bangla digits. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${bn(m)}:${bn(String(r).padStart(2, '0'))}`
}

/** Local YYYY-MM-DD date string for streak & daily challenge keys. */
export function todayKey(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Deterministic PRNG (Mulberry32) for consistent daily challenges. */
export function seededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'] as const
