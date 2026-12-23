import { useCallback, useEffect, useState } from 'react'
import { todayKey } from './bangla'

export type ThemeMode = 'auto' | 'light' | 'dark'

export interface MockRecord {
  date: string
  score: number
  total: number
  accuracy: number
  secs: number
  label: string
}

export interface ProgressState {
  xp: number
  answered: number
  correct: number
  streak: { n: number; last: string }
  dailyDone: string
  /** Question IDs ever answered correctly */
  seen: Record<string, true>
  /** Question IDs currently in Mistake Notebook (value = miss count) */
  wrong: Record<string, number>
  /** Best star rating (1..3) earned per chapter id */
  stars: Record<number, number>
  /** Lessons marked read */
  lessons: Record<string, true>
  /** Interactive lab challenges solved (chapter id -> true) */
  labs: Record<number, true>
  /** Bookmarked formulas ("chId:formulaIdx") */
  bookmarks: Record<string, true>
  /** Recent model test history (up to 10) */
  mocks: MockRecord[]
  theme: ThemeMode
  sound: boolean
}

const STORAGE_KEY = 'mathartist_v1'

const DEFAULT_STATE: ProgressState = {
  xp: 0,
  answered: 0,
  correct: 0,
  streak: { n: 0, last: '' },
  dailyDone: '',
  seen: {},
  wrong: {},
  stars: {},
  lessons: {},
  labs: {},
  bookmarks: {},
  mocks: [],
  theme: 'auto',
  sound: true,
}

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<ProgressState>
    return {
      ...DEFAULT_STATE,
      ...parsed,
      streak: parsed.streak ?? DEFAULT_STATE.streak,
      seen: parsed.seen ?? {},
      wrong: parsed.wrong ?? {},
      stars: parsed.stars ?? {},
      lessons: parsed.lessons ?? {},
      labs: parsed.labs ?? {},
      bookmarks: parsed.bookmarks ?? {},
      mocks: Array.isArray(parsed.mocks) ? parsed.mocks.slice(0, 10) : [],
    }
  } catch {
    return DEFAULT_STATE
  }
}

function bumpStreak(streak: { n: number; last: string }): { n: number; last: string } {
  const t = todayKey(0)
  const y = todayKey(-1)
  if (streak.last === t) return streak
  if (streak.last === y) return { n: streak.n + 1, last: t }
  return { n: 1, last: t }
}

export function activeStreak(streak: { n: number; last: string }): number {
  const t = todayKey(0)
  const y = todayKey(-1)
  return streak.last === t || streak.last === y ? streak.n : 0
}

export function chapterMastery(
  questions: ReadonlyArray<{ id: string }>,
  progress: ProgressState,
): number {
  const total = questions.length
  if (!total) return 0
  const hit = questions.filter((q) => progress.seen[q.id]).length
  return Math.round((100 * hit) / total)
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(() => loadState())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    if (state.theme === 'auto') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', state.theme)
    }
  }, [state.theme])

  const recordAnswer = useCallback((qId: string, isCorrect: boolean, xpGain: number, clearWrongOnHit = true) => {
    setState((prev) => {
      const seen = { ...prev.seen }
      const wrong = { ...prev.wrong }
      if (isCorrect) {
        seen[qId] = true
        if (clearWrongOnHit && wrong[qId]) {
          delete wrong[qId]
        }
      } else {
        wrong[qId] = (wrong[qId] ?? 0) + 1
      }
      return {
        ...prev,
        xp: prev.xp + xpGain,
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        streak: bumpStreak(prev.streak),
        seen,
        wrong,
      }
    })
  }, [])

  const finishChapterRun = useCallback((chapterId: number, starsEarned: number, bonusXp = 0) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + bonusXp,
      streak: bumpStreak(prev.streak),
      stars: {
        ...prev.stars,
        [chapterId]: Math.max(prev.stars[chapterId] ?? 0, starsEarned),
      },
    }))
  }, [])

  const finishDaily = useCallback((bonusXp = 25) => {
    setState((prev) => {
      const t = todayKey(0)
      const already = prev.dailyDone === t
      return {
        ...prev,
        xp: prev.xp + (already ? 0 : bonusXp),
        dailyDone: t,
        streak: bumpStreak(prev.streak),
      }
    })
  }, [])

  const recordMock = useCallback((rec: MockRecord, bonusXp: number) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + bonusXp,
      streak: bumpStreak(prev.streak),
      mocks: [rec, ...prev.mocks].slice(0, 10),
    }))
  }, [])

  const markLessonRead = useCallback((lessonId: string) => {
    setState((prev) => {
      if (prev.lessons[lessonId]) return prev
      return {
        ...prev,
        xp: prev.xp + 5,
        streak: bumpStreak(prev.streak),
        lessons: { ...prev.lessons, [lessonId]: true },
      }
    })
  }, [])

  const markLabSolved = useCallback((chapterId: number) => {
    setState((prev) => {
      if (prev.labs[chapterId]) return prev
      return {
        ...prev,
        xp: prev.xp + 25,
        streak: bumpStreak(prev.streak),
        labs: { ...prev.labs, [chapterId]: true },
      }
    })
  }, [])

  const toggleBookmark = useCallback((key: string) => {
    setState((prev) => {
      const next = { ...prev.bookmarks }
      if (next[key]) delete next[key]
      else next[key] = true
      return { ...prev, bookmarks: next }
    })
  }, [])

  const removeWrong = useCallback((qId: string) => {
    setState((prev) => {
      if (!prev.wrong[qId]) return prev
      const wrong = { ...prev.wrong }
      delete wrong[qId]
      return { ...prev, wrong }
    })
  }, [])

  const cycleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'auto' ? 'dark' : prev.theme === 'dark' ? 'light' : 'auto',
    }))
  }, [])

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, sound: !prev.sound }))
  }, [])

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
      sound: prev.sound,
    }))
  }, [])

  return {
    state,
    recordAnswer,
    finishChapterRun,
    finishDaily,
    recordMock,
    markLessonRead,
    markLabSolved,
    toggleBookmark,
    removeWrong,
    cycleTheme,
    toggleSound,
    resetProgress,
  }
}
