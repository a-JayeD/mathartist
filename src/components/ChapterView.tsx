import { useEffect, useState } from 'react'
import type { Chapter, Lesson } from '../data/types'
import { ZONE_BY_ID } from '../data/zones'
import { ChapterLab } from '../labs'
import { bn } from '../lib/bangla'
import { chapterMastery, type ProgressState } from '../lib/progress'
import { MathFormula, RichMath } from './RichMath'

type ChapterTab = 'lessons' | 'lab' | 'practice' | 'formulas'

interface ChapterViewProps {
  chapter: Chapter
  progress: ProgressState
  onClose: () => void
  onMarkLesson: (lessonId: string) => void
  onSolveLab: (chapterId: number) => void
  onStartPractice: (chapter: Chapter, opts: { count?: number; level?: 1 | 2 | 3; onlyWrong?: boolean }) => void
  onToggleBookmark: (key: string) => void
  onOpenArtStudio: () => void
}

export function ChapterView({
  chapter,
  progress,
  onClose,
  onMarkLesson,
  onSolveLab,
  onStartPractice,
  onToggleBookmark,
  onOpenArtStudio,
}: ChapterViewProps) {
  const [tab, setTab] = useState<ChapterTab>('lessons')
  const [lessonIdx, setLessonIdx] = useState(0)
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({})
  const [labJustSolved, setLabJustSolved] = useState(false)

  const zone = ZONE_BY_ID[chapter.zone]
  const mastery = chapterMastery(chapter.questions, progress)
  const stars = progress.stars[chapter.id] ?? 0
  const labDone = Boolean(progress.labs[chapter.id])
  const wrongCount = chapter.questions.filter((q) => progress.wrong[q.id]).length
  const currentLesson: Lesson | undefined = chapter.lessons[lessonIdx]

  // Escape key closes sheet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleLabSolve = () => {
    if (!labDone) {
      onSolveLab(chapter.id)
      setLabJustSolved(true)
    }
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ch-title">
      <div className="ov-top">
        <div className="ov-bar wrap">
          <button type="button" className="ov-close" onClick={onClose} aria-label="অধ্যায় বন্ধ করো">
            ←
          </button>
          <div className="grow">
            <div className="small muted">
              অধ্যায় {bn(chapter.id)} · {zone.title} · {chapter.source === 'book' ? 'মাস্টার বুক থেকে' : 'NCTB সিলেবাস'}
            </div>
            <h2 id="ch-title" style={{ fontSize: 'clamp(20px, 3vw, 26px)' }}>
              {chapter.title}
            </h2>
          </div>
          <div className="ch-top-meta">
            <span className="st-stars" aria-label={`${bn(stars)} তারা`}>
              {[1, 2, 3].map((k) => (
                <span key={k} className={k <= stars ? 'lit' : ''}>
                  ★
                </span>
              ))}
            </span>
            <span className="chip">{bn(mastery)}% দখল</span>
          </div>
        </div>
      </div>

      <div className="ov-body wrap">
        {/* Chapter intro banner */}
        <section className="ch-banner card" style={{ '--zc': zone.colorVar } as React.CSSProperties}>
          <p className="ch-tagline">{chapter.tagline}</p>
          <div className="reallife-row">
            <span className="rl-label">বাস্তবে কোথায় লাগে:</span>
            {chapter.realLife.map((item, i) => (
              <span key={i} className="chip">
                ✨ {item}
              </span>
            ))}
          </div>

          <div className="ch-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'lessons'}
              className={`ch-tab ${tab === 'lessons' ? 'on' : ''}`}
              onClick={() => setTab('lessons')}
            >
              📖 গল্পে গল্পে পাঠ ({bn(chapter.lessons.length)})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'lab'}
              className={`ch-tab ${tab === 'lab' ? 'on' : ''}`}
              onClick={() => setTab('lab')}
            >
              🔬 হাতে-কলমে ল্যাব {labDone ? '✓' : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'practice'}
              className={`ch-tab ${tab === 'practice' ? 'on' : ''}`}
              onClick={() => setTab('practice')}
            >
              🎮 অনুশীলন ({bn(chapter.questions.length)})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'formulas'}
              className={`ch-tab ${tab === 'formulas' ? 'on' : ''}`}
              onClick={() => setTab('formulas')}
            >
              📐 সূত্র ({bn(chapter.formulas.length)})
            </button>
          </div>
        </section>

        {/* TAB 1: LESSONS */}
        {tab === 'lessons' && currentLesson && (
          <div className="lesson-stage rise">
            <div className="lesson-pills">
              {chapter.lessons.map((ls, i) => {
                const done = Boolean(progress.lessons[ls.id])
                return (
                  <button
                    key={ls.id}
                    type="button"
                    className={`ls-pill ${i === lessonIdx ? 'on' : ''} ${done ? 'done' : ''}`}
                    onClick={() => setLessonIdx(i)}
                  >
                    <span>{bn(i + 1)}</span>
                    <span className="ls-pill-t">
                      <RichMath text={ls.title} inline />
                    </span>
                    {done && <span>✓</span>}
                  </button>
                )
              })}
            </div>

            <article className="card lesson-card">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="tag">
                  পাঠ {bn(lessonIdx + 1)} / {bn(chapter.lessons.length)}
                </span>
                {progress.lessons[currentLesson.id] && <span className="chip ok-chip">✓ পড়া শেষ</span>}
              </div>

              <h3 className="lesson-title">
                <RichMath text={currentLesson.title} inline />
              </h3>

              <div className="lesson-hook">
                <span className="hook-ico" aria-hidden="true">💡</span>
                <div>
                  <RichMath text={currentLesson.hook} />
                </div>
              </div>

              <div className="lesson-body">
                <RichMath text={currentLesson.body} />
              </div>

              {currentLesson.keyIdea && (
                <div className="box key">
                  <h4>🔑 মূল কথা / সূত্র</h4>
                  <RichMath text={currentLesson.keyIdea} />
                </div>
              )}

              {currentLesson.example && (
                <WorkedExampleCard
                  example={currentLesson.example}
                  revealed={revealedSteps[currentLesson.id] ?? 1}
                  onReveal={(n) => setRevealedSteps((prev) => ({ ...prev, [currentLesson.id]: n }))}
                />
              )}

              {currentLesson.mistake && (
                <div className="box mistake">
                  <h4>⚠️ সাধারণ ভুল — সাবধান!</h4>
                  <p className="wrong">
                    <strong>ভুল:</strong> <RichMath text={currentLesson.mistake.wrong} inline />
                  </p>
                  <p className="right">
                    <strong>সঠিক:</strong> <RichMath text={currentLesson.mistake.right} inline />
                  </p>
                  {currentLesson.mistake.why && (
                    <p className="small muted" style={{ marginBottom: 0 }}>
                      <RichMath text={currentLesson.mistake.why} inline />
                    </p>
                  )}
                </div>
              )}

              {currentLesson.trick && (
                <div className="box trick">
                  <h4>🦉 মনে রাখার কৌশল</h4>
                  <RichMath text={currentLesson.trick} />
                </div>
              )}

              <div className="lesson-foot">
                <button
                  type="button"
                  className="btn soft sm"
                  disabled={lessonIdx === 0}
                  onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
                >
                  ← আগের পাঠ
                </button>

                <div className="row">
                  {!progress.lessons[currentLesson.id] && (
                    <button
                      type="button"
                      className="btn green sm"
                      onClick={() => onMarkLesson(currentLesson.id)}
                    >
                      বুঝেছি! (+৫ XP)
                    </button>
                  )}
                  {lessonIdx + 1 < chapter.lessons.length ? (
                    <button
                      type="button"
                      className="btn primary sm"
                      onClick={() => {
                        onMarkLesson(currentLesson.id)
                        setLessonIdx((i) => i + 1)
                      }}
                    >
                      পরের পাঠ →
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn gold sm"
                      onClick={() => {
                        onMarkLesson(currentLesson.id)
                        setTab('lab')
                      }}
                    >
                      এবার ল্যাবে চলো 🔬 →
                    </button>
                  )}
                </div>
              </div>
            </article>
          </div>
        )}

        {/* TAB 2: INTERACTIVE LAB */}
        {tab === 'lab' && (
          <div className="card rise">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h3>🔬 হাতে-কলমে ইন্টারেক্টিভ ল্যাব</h3>
                <p className="small muted" style={{ marginBottom: 0 }}>
                  স্লাইডার টেনে বা বিন্দু নাড়িয়ে নিজেই পরীক্ষা করো—গণিত চোখের সামনে জীবন্ত হবে!
                </p>
              </div>
              {labDone && <span className="chip ok-chip">🏆 চ্যালেঞ্জ সম্পন্ন (+২৫ XP)</span>}
            </div>

            {labJustSolved && (
              <div className="box trick" style={{ marginBottom: 14 }}>
                🎉 শাবাশ! ল্যাব চ্যালেঞ্জ সমাধান করে তুমি <strong>+২৫ XP</strong> অর্জন করেছ!
              </div>
            )}

            <ChapterLab chapterId={chapter.id} solved={labDone} onSolve={handleLabSolve} />

            <div className="row" style={{ justifyContent: 'space-between', marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
              <button type="button" className="btn soft sm" onClick={onOpenArtStudio}>
                🎨 গণিত শিল্পশালায় আরও আঁকো
              </button>
              <button type="button" className="btn primary sm" onClick={() => setTab('practice')}>
                এবার কুইজ খেলো 🎮 →
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: PRACTICE */}
        {tab === 'practice' && (
          <div className="card rise">
            <h3>🎮 এই অধ্যায়ের অনুশীলন</h3>
            <p className="muted">
              মোট {bn(chapter.questions.length)}টি প্রশ্ন আছে—MCQ, সত্য/মিথ্যা এবং সংখ্যা-উত্তর মিলিয়ে। প্রতি সঠিক উত্তরে XP আর কম্বো বোনাস!
            </p>

            <div className="practice-grid">
              <button type="button" className="p-tile hi" onClick={() => onStartPractice(chapter, { count: 10 })}>
                <span className="p-ico">⚡</span>
                <strong>চটজলদি ১০ প্রশ্ন</strong>
                <span>ভুল ও নতুন প্রশ্ন মিলিয়ে স্মার্ট অনুশীলন</span>
              </button>

              <button
                type="button"
                className="p-tile"
                onClick={() => onStartPractice(chapter, { count: Math.min(20, chapter.questions.length) })}
              >
                <span className="p-ico">🏆</span>
                <strong>পূর্ণ অধ্যায় চ্যালেঞ্জ ({bn(Math.min(20, chapter.questions.length))} প্রশ্ন)</strong>
                <span>৩ তারা অর্জনের জন্য সেরা মোড</span>
              </button>

              {wrongCount > 0 && (
                <button
                  type="button"
                  className="p-tile warn"
                  onClick={() => onStartPractice(chapter, { onlyWrong: true })}
                >
                  <span className="p-ico">📓</span>
                  <strong>এই অধ্যায়ের ভুলগুলো ({bn(wrongCount)})</strong>
                  <span>আগে যেগুলোতে ভুল করেছিলে সেগুলো ঠিক করো</span>
                </button>
              )}
            </div>

            <div style={{ marginTop: 18 }}>
              <div className="small muted" style={{ marginBottom: 8 }}>কঠিনতা অনুযায়ী খেলো:</div>
              <div className="row">
                <button type="button" className="btn soft sm" onClick={() => onStartPractice(chapter, { level: 1, count: 10 })}>
                  🌱 সহজ (জ্ঞানমূলক)
                </button>
                <button type="button" className="btn soft sm" onClick={() => onStartPractice(chapter, { level: 2, count: 10 })}>
                  🔥 মাঝারি (অনুধাবন)
                </button>
                <button type="button" className="btn soft sm" onClick={() => onStartPractice(chapter, { level: 3, count: 10 })}>
                  🚀 কঠিন (SSC প্রয়োগ)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FORMULAS */}
        {tab === 'formulas' && (
          <div className="formula-grid rise">
            {chapter.formulas.map((fm, i) => {
              const key = `${chapter.id}:${i}`
              const saved = Boolean(progress.bookmarks[key])
              return (
                <article key={i} className="card fm-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <h4 className="fm-name">
                      <RichMath text={fm.name} inline />
                    </h4>
                    <button
                      type="button"
                      className={`bm-btn ${saved ? 'on' : ''}`}
                      onClick={() => onToggleBookmark(key)}
                      title={saved ? 'বুকমার্ক সরাও' : 'বুকমার্ক করো'}
                    >
                      {saved ? '★' : '☆'}
                    </button>
                  </div>
                  <div className="fm-tex">
                    <MathFormula tex={fm.tex} display />
                  </div>
                  {fm.note && (
                    <p className="small muted" style={{ marginBottom: 0 }}>
                      <RichMath text={fm.note} inline />
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function WorkedExampleCard({
  example,
  revealed,
  onReveal,
}: {
  example: NonNullable<Lesson['example']>
  revealed: number
  onReveal: (n: number) => void
}) {
  const total = example.steps.length
  const shown = Math.min(revealed, total)

  return (
    <div className="box ex">
      <h4>✏️ ধাপে ধাপে উদাহরণ</h4>
      <p style={{ fontWeight: 600 }}>
        <RichMath text={example.problem} inline />
      </p>
      <ol className="step-list">
        {example.steps.slice(0, shown).map((st, i) => (
          <li key={i} className="rise">
            <RichMath text={st} inline />
          </li>
        ))}
      </ol>
      {shown < total ? (
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn blue sm" onClick={() => onReveal(shown + 1)}>
            পরের ধাপ দেখাও ({bn(shown)}/{bn(total)})
          </button>
          <button type="button" className="btn soft sm" onClick={() => onReveal(total)}>
            সব ধাপ দেখাও
          </button>
        </div>
      ) : (
        <div className="ex-ans">
          <strong>উত্তর:</strong> <RichMath text={example.answer} inline />
        </div>
      )}
    </div>
  )
}
