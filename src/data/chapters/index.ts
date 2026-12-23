import type { Chapter } from '../types'
import ch01 from './ch01'
import ch02 from './ch02'
import ch03 from './ch03'
import ch04 from './ch04'
import ch05 from './ch05'
import ch06 from './ch06'
import ch07 from './ch07'
import ch08 from './ch08'
import ch09 from './ch09'
import ch10 from './ch10'
import ch11 from './ch11'
import ch12 from './ch12'
import ch13 from './ch13'
import ch14 from './ch14'
import ch15 from './ch15'
import ch16 from './ch16'
import ch17 from './ch17'

export const CHAPTERS: Chapter[] = [
  ch01,
  ch02,
  ch03,
  ch04,
  ch05,
  ch06,
  ch07,
  ch08,
  ch09,
  ch10,
  ch11,
  ch12,
  ch13,
  ch14,
  ch15,
  ch16,
  ch17,
]

export const CHAPTER_BY_ID: Record<number, Chapter> = Object.fromEntries(
  CHAPTERS.map((c) => [c.id, c]),
)

export const CHAPTER_BY_SLUG: Record<string, Chapter> = Object.fromEntries(
  CHAPTERS.map((c) => [c.slug, c]),
)

export const ALL_TIPS: Array<{ chapter: string; trick: string }> = CHAPTERS.flatMap((c) =>
  c.lessons
    .filter((l) => Boolean(l.trick))
    .map((l) => ({ chapter: c.title, trick: l.trick! })),
)
