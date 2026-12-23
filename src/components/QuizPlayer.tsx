import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Chapter, Question } from '../data/types'
import { bn, formatClock, OPTION_LABELS, parseNumberInput, shuffle } from '../lib/bangla'
import { playSound } from '../lib/sound'
import { RichMath } from './RichMath'

export type QuizMode = 'practice' | 'daily' | 'khata' | 'mock'

export interface QuizItem {
  question: Question
  chapterId: number
  chapterTitle: string
}

export interface QuizSessionConfig {
  mode: QuizMode
  title: string
  items: QuizItem[]
  chapterId?: number
  /** Seconds for mock exam countdown */
  secs?: number
  /** Penalty per wrong answer in mock mode (e.g. 0 or 0.25) */
  negMark?: number
}

interface AnswerRecord {
  item: QuizItem
  correct: boolean
  skipped: boolean
  userDisplay: string
  correctDisplay: string
  xp: number
}

interface QuizPlayerProps {
  config: QuizSessionConfig
  sound: boolean
  chapters: Chapter[]
  onRecordAnswer: (qId: string, isCorrect: boolean, xpGain: number, clearWrong?: boolean) => void
  onComplete: (summary: {
    mode: QuizMode
    chapterId?: number
    stars: number
    score: number
    total: number
    accuracy: number
    secsUsed: number
    title: string
    bonusXp: number
  }) => void
  onRetryMistakes: (items: QuizItem[]) => void
  onPlayAgain: () => void
  onClose: () => void
}

const LEVEL_BADGE: Record<1 | 2 | 3, { label: string; cls: string }> = {
  1: { label: 'সহজ', cls: 'lv1' },
  2: { label: 'মাঝারি', cls: 'lv2' },
  3: { label: 'কঠিন', cls: 'lv3' },
}

export function QuizPlayer({
  config,
  sound,
  chapters,
  onRecordAnswer,
  onComplete,
  onRetryMistakes,
  onPlayAgain,
  onClose,
}: QuizPlayerProps) {
  const isMock = config.mode === 'mock'
  const [idx, setIdx] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [sessionXp, setSessionXp] = useState(0)
  const [records, setRecords] = useState<AnswerRecord[]>([])
  const [finished, setFinished] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [numVal, setNumVal] = useState('')
  const [picked, setPicked] = useState<string | number | boolean | null>(null)
  const [lastOutcome, setLastOutcome] = useState<'ok' | 'no' | null>(null)
  const [popMsg, setPopMsg] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [timeLeft, setTimeLeft] = useState<number>(config.secs ?? 0)
  const [confetti, setConfetti] = useState<Array<{ id: number; left: number; color: string; delay: number }>>([])
  const startTimeRef = useRef<number>(0)
  const completedRef = useRef(false)
  const recordsRef = useRef<AnswerRecord[]>([])

  useEffect(() => {
    startTimeRef.current = Date.now()
  }, [])

  // Pre-shuffle MCQ options once per session so option order stays stable during answering
  const shuffledOpts = useMemo(() => {
    return config.items.map((it) => {
      if (it.question.type !== 'mcq' || !it.question.options) return null
      const pairs = it.question.options.map((text, origIdx) => ({ text, origIdx }))
      return shuffle(pairs)
    })
  }, [config])

  const current = config.items[idx]
  const currentOpts = shuffledOpts[idx]

  const finalizeSession = useCallback(
    (finalRecords: AnswerRecord[]) => {
      if (completedRef.current) return
      completedRef.current = true
      setFinished(true)

      const total = config.items.length
      const correctCount = finalRecords.filter((r) => r.correct).length
      const wrongCount = finalRecords.filter((r) => !r.correct && !r.skipped).length
      const neg = isMock ? (config.negMark ?? 0) : 0
      const rawScore = Math.max(0, Number((correctCount - wrongCount * neg).toFixed(2)))
      const accuracy = total ? Math.round((100 * correctCount) / total) : 0
      const stars = accuracy >= 85 ? 3 : accuracy >= 60 ? 2 : accuracy >= 40 ? 1 : 0
      const secsUsed = Math.max(1, Math.round((Date.now() - (startTimeRef.current || Date.now())) / 1000))
      const bonusXp = config.mode === 'daily' ? 25 : isMock ? Math.round(correctCount * 4) : stars >= 2 ? 15 : 5

      if (stars >= 2 || accuracy >= 70) {
        playSound('win', sound)
        const palette = ['#2a7b72', '#dfb665', '#63bd93', '#7aa8db', '#ad99c7']
        setConfetti(
          Array.from({ length: 34 }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            color: palette[i % palette.length],
            delay: Math.random() * 0.4,
          })),
        )
      }

      onComplete({
        mode: config.mode,
        chapterId: config.chapterId,
        stars,
        score: rawScore,
        total,
        accuracy,
        secsUsed,
        title: config.title,
        bonusXp,
      })
    },
    [config, isMock, onComplete, sound],
  )

  // Countdown timer for mock mode
  useEffect(() => {
    if (!isMock || !config.secs || finished) return
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id)
          const doneSoFar = recordsRef.current
          const remaining: AnswerRecord[] = config.items.slice(doneSoFar.length).map((it) => ({
            item: it,
            correct: false,
            skipped: true,
            userDisplay: 'উত্তর দেওয়া হয়নি',
            correctDisplay: getCorrectDisplay(it.question),
            xp: 0,
          }))
          const all = [...doneSoFar, ...remaining]
          recordsRef.current = all
          setRecords(all)
          finalizeSession(all)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [isMock, config.secs, config.items, finished, finalizeSession])

  const advance = useCallback(
    (nextRecords: AnswerRecord[]) => {
      if (idx + 1 >= config.items.length) {
        finalizeSession(nextRecords)
      } else {
        setIdx((i) => i + 1)
        setPicked(null)
        setLastOutcome(null)
        setShowHint(false)
        setNumVal('')
      }
    },
    [idx, config.items.length, finalizeSession],
  )

  const submitAnswer = useCallback(
    (choice: number | boolean | string, isSkip = false) => {
      if (!current || picked !== null) return
      const q = current.question
      let isCorrect = false
      let userDisplay = 'এড়িয়ে গেছ'

      if (!isSkip) {
        if (q.type === 'mcq') {
          const origIdx = Number(choice)
          isCorrect = origIdx === Number(q.answer)
          userDisplay = q.options?.[origIdx] ?? String(origIdx)
        } else if (q.type === 'tf') {
          isCorrect = Boolean(choice) === Boolean(q.answer)
          userDisplay = choice ? 'সত্য' : 'মিথ্যা'
        } else {
          const parsed = parseNumberInput(String(choice))
          const tol = q.tol ?? 0.01
          isCorrect = parsed !== null && Math.abs(parsed - Number(q.answer)) <= tol
          userDisplay = String(choice).trim() + (q.unit ? ` ${q.unit}` : '')
        }
      }

      const nextCombo = isCorrect ? combo + 1 : 0
      const xpGain = isCorrect ? 10 + Math.min(nextCombo - 1, 5) * 3 : 0

      if (!isSkip) {
        onRecordAnswer(q.id, isCorrect, xpGain, true)
      }

      const rec: AnswerRecord = {
        item: current,
        correct: isCorrect,
        skipped: isSkip,
        userDisplay,
        correctDisplay: getCorrectDisplay(q),
        xp: xpGain,
      }
      const nextRecords = [...records, rec]
      recordsRef.current = nextRecords
      setRecords(nextRecords)
      setPicked(isSkip ? '__skip__' : choice)
      setCombo(nextCombo)
      setBestCombo((b) => Math.max(b, nextCombo))
      setSessionXp((x) => x + xpGain)

      if (isMock) {
        playSound('tap', sound)
        advance(nextRecords)
      } else {
        setLastOutcome(isCorrect ? 'ok' : 'no')
        if (isCorrect) {
          playSound('ok', sound)
          setPopMsg(nextCombo >= 3 ? `+${bn(xpGain)} XP · ${bn(nextCombo)}× কম্বো!` : `+${bn(xpGain)} XP`)
          window.setTimeout(() => setPopMsg(null), 950)
        } else {
          playSound('wrong', sound)
          setShakeKey((k) => k + 1)
        }
      }
    },
    [current, picked, combo, onRecordAnswer, records, isMock, sound, advance],
  )

  // Keyboard shortcuts: 1-4 for MCQ, Enter for Next
  useEffect(() => {
    if (finished || !current) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }
      if (picked !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          advance(records)
        }
        return
      }
      if (current.question.type === 'mcq' && currentOpts) {
        const n = Number(e.key)
        if (n >= 1 && n <= 4 && currentOpts[n - 1]) {
          submitAnswer(currentOpts[n - 1].origIdx)
        }
      } else if (current.question.type === 'tf') {
        if (e.key === '1') submitAnswer(true)
        if (e.key === '2') submitAnswer(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished, current, currentOpts, picked, records, advance, submitAnswer])

  if (finished) {
    return (
      <ResultScreen
        config={config}
        records={records}
        bestCombo={bestCombo}
        sessionXp={sessionXp}
        confetti={confetti}
        chapters={chapters}
        onRetryMistakes={onRetryMistakes}
        onPlayAgain={onPlayAgain}
        onClose={onClose}
      />
    )
  }

  if (!current) return null

  const q = current.question
  const pct = (100 * idx) / config.items.length
  const lv = LEVEL_BADGE[q.level]

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={config.title}>
      {popMsg && <div className="xp-pop">{popMsg}</div>}

      <div className="ov-top">
        <div className="ov-bar wrap">
          <button type="button" className="ov-close" onClick={onClose} aria-label="খেলা বন্ধ করো">
            ×
          </button>
          <div className="prog-track" aria-hidden="true">
            <div className="prog-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="chip">
            {bn(idx + 1)}/{bn(config.items.length)}
          </span>
          {!isMock && combo >= 2 && <span className="chip combo-chip">🔥 {bn(combo)}×</span>}
          {isMock && config.secs && (
            <span className={`chip time-chip ${timeLeft < 60 ? 'urgent' : ''}`}>
              ⏱ {formatClock(timeLeft)}
            </span>
          )}
        </div>
      </div>

      <div className="ov-body wrap">
        <div className="quiz-card card" key={`${q.id}-${shakeKey}`} data-shake={lastOutcome === 'no' ? '1' : undefined}>
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="chip">
              অধ্যায় {bn(current.chapterId)} · {current.chapterTitle}
            </span>
            <span className={`chip lv-chip ${lv.cls}`}>{lv.label}</span>
            {q.type === 'num' && <span className="chip">সংখ্যা লেখো</span>}
            {q.type === 'tf' && <span className="chip">সত্য / মিথ্যা</span>}
          </div>

          <h2 className="quiz-prompt">
            <RichMath text={q.q} />
          </h2>

          {!isMock && q.hint && picked === null && (
            <div style={{ marginBottom: 12 }}>
              {showHint ? (
                <div className="hint-box">
                  💡 <strong>ইঙ্গিত:</strong> <RichMath text={q.hint} inline />
                </div>
              ) : (
                <button type="button" className="hint-link" onClick={() => setShowHint(true)}>
                  💡 একটু ইঙ্গিত নেবে?
                </button>
              )}
            </div>
          )}

          {q.type === 'mcq' && currentOpts && (
            <div className="opts-grid">
              {currentOpts.map((opt, i) => {
                const isRight = opt.origIdx === Number(q.answer)
                const isChosen = picked === opt.origIdx
                let cls = 'opt-btn'
                if (picked !== null && !isMock) {
                  if (isRight) cls += ' is-ok'
                  else if (isChosen) cls += ' is-no'
                }
                return (
                  <button
                    key={opt.origIdx}
                    type="button"
                    className={cls}
                    disabled={picked !== null}
                    onClick={() => submitAnswer(opt.origIdx)}
                  >
                    <span className="opt-k">{OPTION_LABELS[i]}</span>
                    <span className="opt-txt">
                      <RichMath text={opt.text} inline />
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {q.type === 'tf' && (
            <div className="opts-grid opts-2">
              {[
                { val: true, label: 'সত্য (True)', sym: '✓' },
                { val: false, label: 'মিথ্যা (False)', sym: '✕' },
              ].map((o) => {
                const isRight = o.val === Boolean(q.answer)
                const isChosen = picked === o.val
                let cls = 'opt-btn opt-tf'
                if (picked !== null && !isMock) {
                  if (isRight) cls += ' is-ok'
                  else if (isChosen) cls += ' is-no'
                }
                return (
                  <button
                    key={String(o.val)}
                    type="button"
                    className={cls}
                    disabled={picked !== null}
                    onClick={() => submitAnswer(o.val)}
                  >
                    <span className="opt-k">{o.sym}</span>
                    <span className="opt-txt">{o.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {q.type === 'num' && (
            <form
              className="num-form"
              onSubmit={(e) => {
                e.preventDefault()
                if (numVal.trim()) submitAnswer(numVal)
              }}
            >
              <div className="num-row">
                <input
                  type="text"
                  inputMode="decimal"
                  value={numVal}
                  disabled={picked !== null}
                  onChange={(e) => setNumVal(e.target.value)}
                  placeholder="সংখ্যা লেখো (যেমন: ১২ বা 3.5 বা 1/2)"
                  autoFocus
                />
                {q.unit && <span className="num-unit">{q.unit}</span>}
                <button type="submit" className="btn primary" disabled={picked !== null || !numVal.trim()}>
                  যাচাই করো
                </button>
              </div>
              <p className="small muted" style={{ marginTop: 6 }}>
                বাংলা (০-৯) বা ইংরেজি (0-9) যেকোনো অঙ্কে লিখতে পারো; ভগ্নাংশের জন্য <code>3/4</code> ও চলবে।
              </p>
            </form>
          )}

          {isMock && picked === null && (
            <div className="row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
              <button type="button" className="btn soft sm" onClick={() => submitAnswer('', true)}>
                এই প্রশ্ন এড়িয়ে যাও →
              </button>
            </div>
          )}

          {!isMock && picked !== null && (
            <div className={`fb-box ${lastOutcome === 'ok' ? 'is-ok' : 'is-no'}`}>
              <strong>
                {lastOutcome === 'ok'
                  ? 'দারুণ! একদম সঠিক উত্তর।'
                  : `উহ্! সঠিক উত্তর হবে: `}
                {lastOutcome === 'no' && <RichMath text={getCorrectDisplay(q)} inline />}
              </strong>
              <div className="fb-explain">
                <RichMath text={q.explain} />
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn primary" onClick={() => advance(records)}>
                  {idx + 1 >= config.items.length ? 'ফলাফল দেখো →' : 'পরের প্রশ্ন →'}
                </button>
                <span className="small muted">অথবা Enter চাপো</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function getCorrectDisplay(q: Question): string {
  if (q.type === 'mcq' && q.options) return q.options[Number(q.answer)] ?? ''
  if (q.type === 'tf') return q.answer ? 'সত্য' : 'মিথ্যা'
  return bn(String(q.answer)) + (q.unit ? ` ${q.unit}` : '')
}

interface ResultScreenProps {
  config: QuizSessionConfig
  records: AnswerRecord[]
  bestCombo: number
  sessionXp: number
  confetti: Array<{ id: number; left: number; color: string; delay: number }>
  chapters: Chapter[]
  onRetryMistakes: (items: QuizItem[]) => void
  onPlayAgain: () => void
  onClose: () => void
}

function ResultScreen({
  config,
  records,
  bestCombo,
  sessionXp,
  confetti,
  chapters,
  onRetryMistakes,
  onPlayAgain,
  onClose,
}: ResultScreenProps) {
  const total = records.length
  const right = records.filter((r) => r.correct).length
  const wrong = records.filter((r) => !r.correct && !r.skipped).length
  const skipped = records.filter((r) => r.skipped).length
  const neg = config.mode === 'mock' ? (config.negMark ?? 0) : 0
  const score = Math.max(0, Number((right - wrong * neg).toFixed(2)))
  const acc = total ? Math.round((100 * right) / total) : 0
  const stars = acc >= 85 ? 3 : acc >= 60 ? 2 : acc >= 40 ? 1 : 0
  const wrongItems = records.filter((r) => !r.correct).map((r) => r.item)

  // Chapter breakdown (useful especially for mock & daily)
  const byChapter = useMemo(() => {
    const map = new Map<number, { id: number; title: string; ok: number; tot: number }>()
    for (const r of records) {
      const chId = r.item.chapterId
      const existing = map.get(chId) ?? {
        id: chId,
        title: chapters.find((c) => c.id === chId)?.title ?? r.item.chapterTitle,
        ok: 0,
        tot: 0,
      }
      existing.tot++
      if (r.correct) existing.ok++
      map.set(chId, existing)
    }
    return Array.from(map.values()).sort((a, b) => a.ok / a.tot - b.ok / b.tot)
  }, [records, chapters])

  const praise =
    stars === 3
      ? 'অসাধারণ! তুমি সত্যিকারের গণিত শিল্পী!'
      : stars === 2
        ? 'চমৎকার এগিয়েছ! আরেকটু ঘষামাজা করলেই ৩ তারা!'
        : stars === 1
          ? 'ভালো চেষ্টা! ভুলগুলো একবার দেখে নিলে আরও সহজ লাগবে।'
          : 'ভয় নেই! পাঠের কার্ড আর ল্যাবটা দেখে আবার চেষ্টা করো।'

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="ফলাফল">
      {confetti.map((c) => (
        <span
          key={c.id}
          className="confetti-bit"
          style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s` }}
          aria-hidden="true"
        />
      ))}

      <div className="ov-top">
        <div className="ov-bar wrap">
          <button type="button" className="ov-close" onClick={onClose} aria-label="বন্ধ করো">
            ×
          </button>
          <h2 style={{ fontSize: 20 }}>ফলাফল · {config.title}</h2>
        </div>
      </div>

      <div className="ov-body wrap result-view">
        <div className="card center" style={{ padding: 28 }}>
          <div className="big-stars" aria-label={`${bn(stars)} তারা`}>
            {[1, 2, 3].map((s) => (
              <span key={s} className={s <= stars ? 'lit' : ''}>
                ★
              </span>
            ))}
          </div>
          <h2 style={{ fontSize: 'clamp(26px, 5vw, 38px)', margin: '6px 0' }}>{praise}</h2>

          <div className="kpi-grid">
            <div className="kpi hi">
              <b>
                {bn(score)}/{bn(total)}
              </b>
              <span>{neg > 0 ? `নেট নম্বর (-${bn(neg)})` : 'মোট স্কোর'}</span>
            </div>
            <div className="kpi">
              <b>{bn(acc)}%</b>
              <span>নির্ভুলতা</span>
            </div>
            <div className="kpi">
              <b>+{bn(sessionXp)}</b>
              <span>অর্জিত XP</span>
            </div>
            <div className="kpi">
              <b>{bn(bestCombo)}×</b>
              <span>সেরা কম্বো</span>
            </div>
          </div>

          {skipped > 0 && (
            <p className="small muted">
              সঠিক: {bn(right)} · ভুল: {bn(wrong)} · উত্তর দেওয়া হয়নি: {bn(skipped)}
            </p>
          )}

          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            {wrongItems.length > 0 && (
              <button type="button" className="btn primary" onClick={() => onRetryMistakes(wrongItems)}>
                ভুল {bn(wrongItems.length)}টি এখনই ঠিক করো
              </button>
            )}
            <button type="button" className="btn gold" onClick={onPlayAgain}>
              আবার খেলো ↻
            </button>
            <button type="button" className="btn soft" onClick={onClose}>
              মানচিত্রে ফিরে যাও
            </button>
          </div>
        </div>

        {byChapter.length > 1 && (
          <div className="card" style={{ marginTop: 18 }}>
            <h3 style={{ marginBottom: 12 }}>অধ্যায়ভিত্তিক দক্ষতা (দুর্বল অধ্যায় উপরে)</h3>
            <div className="bar-list">
              {byChapter.map((row) => {
                const p = Math.round((100 * row.ok) / row.tot)
                return (
                  <div key={row.id} className={`bar-row ${p < 60 ? 'weak' : ''}`}>
                    <span className="bar-name">
                      অ.{bn(row.id)} {row.title}
                    </span>
                    <div className="bar-track">
                      <i style={{ width: `${p}%` }} />
                    </div>
                    <span className="bar-pct">
                      {bn(row.ok)}/{bn(row.tot)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="card" style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 12 }}>
            {wrongItems.length > 0 ? `সব প্রশ্নের ব্যাখ্যা (${bn(wrongItems.length)}টি ভুলের খাতায় জমা হয়েছে)` : 'সব প্রশ্নের ব্যাখ্যা'}
          </h3>
          <div className="review-list">
            {records.map((r, i) => (
              <article key={i} className={`rev-item ${r.correct ? 'ok' : 'no'}`}>
                <div className="rev-q">
                  <span className="rev-badge">{r.correct ? '✓' : '✕'}</span>
                  <div>
                    <RichMath text={r.item.question.q} />
                  </div>
                </div>
                <div className="rev-ans small">
                  {!r.correct && (
                    <span className="wrong">
                      তোমার উত্তর: <RichMath text={r.userDisplay} inline /> ·{' '}
                    </span>
                  )}
                  <span className="right">
                    সঠিক উত্তর: <RichMath text={r.correctDisplay} inline />
                  </span>
                </div>
                <div className="rev-exp small muted">
                  <RichMath text={r.item.question.explain} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
