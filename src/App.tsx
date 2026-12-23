import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArtStudio } from './components/ArtStudio'
import { ChapterMap } from './components/ChapterMap'
import { ChapterView } from './components/ChapterView'
import { FormulaBook } from './components/FormulaBook'
import { Mascot } from './components/Mascot'
import { MistakeNotebook, MockSetup } from './components/MockAndKhata'
import { Navbar, type NavTab } from './components/Navbar'
import { QuizPlayer, type QuizItem, type QuizSessionConfig } from './components/QuizPlayer'
import { ALL_TIPS, CHAPTERS, CHAPTER_BY_SLUG } from './data/chapters'
import type { Chapter, ZoneId } from './data/types'
import { getRank, ZONE_BY_ID } from './data/zones'
import { bn, seededRandom, shuffle, todayKey } from './lib/bangla'
import { activeStreak, useProgress } from './lib/progress'

export default function App() {
  const {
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
  } = useProgress()

  const [tab, setTab] = useState<NavTab>('map')
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null)
  const [quizSession, setQuizSession] = useState<QuizSessionConfig | null>(null)
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * Math.max(1, ALL_TIPS.length)))
  const [confirmReset, setConfirmReset] = useState(false)

  // Deep-link via URL hash (#real-numbers, #studio, etc.)
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash.replace(/^#/, '')
      if (!h) return
      if (h === 'studio' || h === 'formulas' || h === 'mock' || h === 'khata') {
        setTab(h)
        setActiveChapter(null)
        return
      }
      const ch = CHAPTER_BY_SLUG[h]
      if (ch) setActiveChapter(ch)
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  // Lock body scroll when overlay is open
  useEffect(() => {
    document.body.style.overflow = activeChapter || quizSession ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [activeChapter, quizSession])

  const openChapter = useCallback((ch: Chapter) => {
    setActiveChapter(ch)
    window.history.replaceState(null, '', `#${ch.slug}`)
  }, [])

  const closeChapter = useCallback(() => {
    setActiveChapter(null)
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  const navigate = useCallback((next: NavTab) => {
    setTab(next)
    setActiveChapter(null)
    setQuizSession(null)
    window.history.replaceState(null, '', next === 'map' ? window.location.pathname : `#${next}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const allItems = useMemo<QuizItem[]>(
    () =>
      CHAPTERS.flatMap((c) =>
        c.questions.map((q) => ({ question: q, chapterId: c.id, chapterTitle: c.title })),
      ),
    [],
  )

  const startChapterPractice = useCallback(
    (ch: Chapter, opts: { count?: number; level?: 1 | 2 | 3; onlyWrong?: boolean }) => {
      let pool = ch.questions.map((q) => ({
        question: q,
        chapterId: ch.id,
        chapterTitle: ch.title,
      }))
      if (opts.onlyWrong) {
        pool = pool.filter((it) => state.wrong[it.question.id])
      } else if (opts.level) {
        pool = pool.filter((it) => it.question.level === opts.level)
      }

      if (pool.length === 0) return

      const n = opts.count ?? pool.length
      // Prioritize mistakes & unseen questions (spaced-repetition inspired by Guruchondali)
      const wr = shuffle(pool.filter((it) => state.wrong[it.question.id]))
      const unseen = shuffle(pool.filter((it) => !state.seen[it.question.id] && !state.wrong[it.question.id]))
      const seen = shuffle(pool.filter((it) => state.seen[it.question.id] && !state.wrong[it.question.id]))
      const selected = opts.onlyWrong
        ? shuffle(pool).slice(0, n)
        : shuffle([...wr.slice(0, 3), ...unseen, ...seen].slice(0, n))

      setQuizSession({
        mode: opts.onlyWrong ? 'khata' : 'practice',
        title: opts.onlyWrong ? `${ch.title} · ভুল সংশোধন` : ch.title,
        chapterId: ch.id,
        items: selected,
      })
    },
    [state.wrong, state.seen],
  )

  const startDailyChallenge = useCallback(() => {
    const rng = seededRandom(`mathartist-daily-${todayKey(0)}`)
    const picked = shuffle(allItems, rng).slice(0, 10)
    setQuizSession({
      mode: 'daily',
      title: 'আজকের ১০ প্রশ্ন',
      items: picked,
    })
  }, [allItems])

  const startMockTest = useCallback(
    (opts: { count: number; mins: number; zone: ZoneId | 'all'; negMark: number }) => {
      const eligible =
        opts.zone === 'all'
          ? allItems
          : allItems.filter((it) => CHAPTERS.find((c) => c.id === it.chapterId)?.zone === opts.zone)
      // Prefer MCQs & TF for timed SSC exam, mix in a few numeric if needed
      const mcqs = shuffle(eligible.filter((it) => it.question.type === 'mcq'))
      const others = shuffle(eligible.filter((it) => it.question.type !== 'mcq'))
      const selected = shuffle([...mcqs, ...others].slice(0, opts.count))
      const label =
        opts.zone === 'all'
          ? `SSC মডেল টেস্ট (${bn(opts.count)} প্রশ্ন)`
          : `${ZONE_BY_ID[opts.zone].title} (${bn(opts.count)} প্রশ্ন)`

      setQuizSession({
        mode: 'mock',
        title: label,
        items: selected,
        secs: opts.mins * 60,
        negMark: opts.negMark,
      })
    },
    [allItems],
  )

  const handleQuizComplete = useCallback(
    (summary: {
      mode: QuizSessionConfig['mode']
      chapterId?: number
      stars: number
      score: number
      total: number
      accuracy: number
      secsUsed: number
      title: string
      bonusXp: number
    }) => {
      if (summary.mode === 'practice' && summary.chapterId) {
        finishChapterRun(summary.chapterId, summary.stars, summary.bonusXp)
      } else if (summary.mode === 'daily') {
        finishDaily(summary.bonusXp)
      } else if (summary.mode === 'mock') {
        recordMock(
          {
            date: todayKey(0),
            score: summary.score,
            total: summary.total,
            accuracy: summary.accuracy,
            secs: summary.secsUsed,
            label: summary.title,
          },
          summary.bonusXp,
        )
      }
    },
    [finishChapterRun, finishDaily, recordMock],
  )

  const wrongCount = Object.keys(state.wrong).length
  const accuracy = state.answered ? Math.round((100 * state.correct) / state.answered) : 0
  const streak = activeStreak(state.streak)
  const { current: rank, next: nextRank } = getRank(state.xp)
  const totalStars = Object.values(state.stars).reduce((a, b) => a + b, 0)
  const totalLabs = Object.keys(state.labs).length
  const dailyDoneToday = state.dailyDone === todayKey(0)
  const currentTip = ALL_TIPS[tipIdx % Math.max(1, ALL_TIPS.length)] ?? {
    chapter: 'গণিত শিল্পী',
    trick: 'গণিত মুখস্থ নয়—ছবি এঁকে আর হাতে-কলমে খেললেই সবচেয়ে সহজ!',
  }

  return (
    <>
      <Navbar
        active={tab}
        wrongCount={wrongCount}
        xp={state.xp}
        theme={state.theme}
        sound={state.sound}
        onNavigate={navigate}
        onCycleTheme={cycleTheme}
        onToggleSound={toggleSound}
      />

      {tab === 'map' && (
        <>
          <header className="hero">
            <div className="wrap hero-grid">
              <div>
                <h1>গণিত শিল্পী</h1>
                <p className="hero-sub">
                  নবম-দশম শ্রেণির সাধারণ গণিত (NCTB) এবার আর মুখস্থের ভয়ের বিষয় নয়! গল্পে গল্পে ১৭টি অধ্যায়, হাতে-কলমে ইন্টারেক্টিভ ল্যাব, গণিতের আলপনা শিল্পশালা আর SSC মডেল টেস্ট।
                </p>

                <div className="hero-stats">
                  <div className="h-stat">
                    <b>
                      {rank.badge} {rank.title}
                    </b>
                    <span>
                      {bn(state.xp)} XP
                      {nextRank ? ` · আরও ${bn(nextRank.minXp - state.xp)} XP পরে ${nextRank.title}` : ' · সর্বোচ্চ ধাপ!'}
                    </span>
                  </div>
                  <div className="h-stat">
                    <b>{bn(streak)} দিন</b>
                    <span>টানা অনুশীলন</span>
                  </div>
                  <div className="h-stat">
                    <b>
                      ★ {bn(totalStars)}/{bn(CHAPTERS.length * 3)}
                    </b>
                    <span>অর্জিত তারা · {bn(totalLabs)} ল্যাব</span>
                  </div>
                  <div className="h-stat">
                    <b>{bn(accuracy)}%</b>
                    <span>মোট নির্ভুলতা</span>
                  </div>
                </div>

                <div className="hero-acts">
                  <button type="button" className="btn gold" onClick={startDailyChallenge}>
                    {dailyDoneToday ? 'আজকের ১০ ✓ আবার খেলো' : '⚡ আজকের ১০ প্রশ্ন'}
                  </button>
                  <button type="button" className="btn ghost" onClick={() => navigate('studio')}>
                    🎨 গণিত শিল্পশালা
                  </button>
                  <button type="button" className="btn ghost" onClick={() => navigate('mock')}>
                    ⏱️ মডেল টেস্ট
                  </button>
                  <button type="button" className="btn ghost" onClick={() => navigate('khata')}>
                    📓 ভুলের খাতা{wrongCount ? ` (${bn(wrongCount)})` : ''}
                  </button>
                </div>
              </div>

              <Mascot
                tipTitle={currentTip.chapter}
                tipText={currentTip.trick}
                onNextTip={() => setTipIdx((i) => (i + 1) % Math.max(1, ALL_TIPS.length))}
              />
            </div>
          </header>

          <main>
            <ChapterMap chapters={CHAPTERS} progress={state} onOpenChapter={openChapter} />
          </main>
        </>
      )}

      {tab === 'studio' && (
        <main>
          <ArtStudio />
        </main>
      )}

      {tab === 'formulas' && (
        <main>
          <FormulaBook
            chapters={CHAPTERS}
            bookmarks={state.bookmarks}
            onToggleBookmark={toggleBookmark}
            onOpenChapter={openChapter}
          />
        </main>
      )}

      {tab === 'mock' && (
        <main>
          <MockSetup mocks={state.mocks} onStartMock={startMockTest} />
        </main>
      )}

      {tab === 'khata' && (
        <main>
          <MistakeNotebook
            chapters={CHAPTERS}
            wrongMap={state.wrong}
            onPracticeMistakes={(items, title) =>
              setQuizSession({ mode: 'khata', title, items: shuffle(items) })
            }
            onRemoveWrong={removeWrong}
            onGoToMap={() => navigate('map')}
          />
        </main>
      )}

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div>
            <strong>গণিত শিল্পী (MathArtist)</strong> · NCTB নবম-দশম শ্রেণির সাধারণ গণিত · সম্পূর্ণ অফলাইন-বান্ধব ও স্ট্যাটিক ডেটা (কোনো লগইন বা ডেটাবেজ ছাড়াই ব্রাউজারে অগ্রগতি সেভ থাকে)।
          </div>
          <div className="row">
            {confirmReset ? (
              <>
                <span className="small">সব অগ্রগতি মুছে ফেলবে?</span>
                <button
                  type="button"
                  className="btn primary sm"
                  onClick={() => {
                    resetProgress()
                    setConfirmReset(false)
                  }}
                >
                  হ্যাঁ, মুছে ফেলো
                </button>
                <button type="button" className="btn soft sm" onClick={() => setConfirmReset(false)}>
                  না
                </button>
              </>
            ) : (
              <button type="button" className="btn soft sm" onClick={() => setConfirmReset(true)}>
                অগ্রগতি রিসেট করো
              </button>
            )}
          </div>
        </div>
      </footer>

      {activeChapter && !quizSession && (
        <ChapterView
          key={activeChapter.id}
          chapter={activeChapter}
          progress={state}
          onClose={closeChapter}
          onMarkLesson={markLessonRead}
          onSolveLab={markLabSolved}
          onStartPractice={startChapterPractice}
          onToggleBookmark={toggleBookmark}
          onOpenArtStudio={() => navigate('studio')}
        />
      )}

      {quizSession && (
        <QuizPlayer
          key={`${quizSession.mode}-${quizSession.title}-${quizSession.items.map((x) => x.question.id).join(',')}`}
          config={quizSession}
          sound={state.sound}
          chapters={CHAPTERS}
          onRecordAnswer={recordAnswer}
          onComplete={handleQuizComplete}
          onRetryMistakes={(items) =>
            setQuizSession({
              mode: 'khata',
              title: `${quizSession.title} · ভুল সংশোধন`,
              items: shuffle(items),
            })
          }
          onPlayAgain={() => {
            if (quizSession.mode === 'daily') startDailyChallenge()
            else if (quizSession.chapterId) {
              const ch = CHAPTERS.find((c) => c.id === quizSession.chapterId)
              if (ch) startChapterPractice(ch, { count: quizSession.items.length })
            } else {
              setQuizSession({ ...quizSession, items: shuffle(quizSession.items) })
            }
          }}
          onClose={() => setQuizSession(null)}
        />
      )}
    </>
  )
}
