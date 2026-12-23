import { useState } from 'react'
import type { Chapter, ZoneId } from '../data/types'
import { ZONES } from '../data/zones'
import { bn, formatClock } from '../lib/bangla'
import type { MockRecord } from '../lib/progress'
import type { QuizItem } from './QuizPlayer'
import { RichMath } from './RichMath'

interface MockSetupProps {
  mocks: MockRecord[]
  onStartMock: (opts: { count: number; mins: number; zone: ZoneId | 'all'; negMark: number }) => void
}

export function MockSetup({ mocks, onStartMock }: MockSetupProps) {
  const [count, setCount] = useState(20)
  const [mins, setMins] = useState(20)
  const [zone, setZone] = useState<ZoneId | 'all'>('all')
  const [negMark, setNegMark] = useState(0)

  return (
    <section className="wrap page-section">
      <header className="section-head">
        <div>
          <h1>⏱️ SSC মডেল টেস্ট</h1>
          <p className="muted">
            সময়ের সাথে পাল্লা দিয়ে নিজেকে যাচাই করো। পরীক্ষা শেষে পাবে অধ্যায়ভিত্তিক দুর্বলতার রিপোর্ট আর প্রতিটি প্রশ্নের ব্যাখ্যা!
          </p>
        </div>
      </header>

      <div className="mock-grid">
        <div className="card">
          <h2 style={{ fontSize: 22, marginBottom: 14 }}>পরীক্ষা সাজিয়ে নাও</h2>

          <div className="mock-group">
            <span className="mock-lbl">প্রশ্নের সংখ্যা ও সময়</span>
            <div className="row">
              {[
                { c: 15, m: 15, label: '১৫ প্রশ্ন · ১৫ মিনিট' },
                { c: 20, m: 20, label: '২০ প্রশ্ন · ২০ মিনিট' },
                { c: 30, m: 30, label: '৩০ প্রশ্ন · ৩০ মিনিট (SSC পূর্ণ সেট)' },
              ].map((p) => (
                <button
                  key={p.c}
                  type="button"
                  className={`chip ${count === p.c ? 'on' : ''}`}
                  onClick={() => {
                    setCount(p.c)
                    setMins(p.m)
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mock-group">
            <span className="mock-lbl">কোন অধ্যায়গুলো থেকে প্রশ্ন আসবে?</span>
            <div className="row">
              <button
                type="button"
                className={`chip ${zone === 'all' ? 'on' : ''}`}
                onClick={() => setZone('all')}
              >
                পুরো বই (১৭ অধ্যায়)
              </button>
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`chip ${zone === z.id ? 'on' : ''}`}
                  onClick={() => setZone(z.id)}
                >
                  {z.symbol} {z.title}
                </button>
              ))}
            </div>
          </div>

          <div className="mock-group">
            <span className="mock-lbl">নম্বর কাটার নিয়ম</span>
            <div className="row">
              <button
                type="button"
                className={`chip ${negMark === 0 ? 'on' : ''}`}
                onClick={() => setNegMark(0)}
              >
                SSC বোর্ড নিয়ম (ভুল উত্তরে ০ কাটা)
              </button>
              <button
                type="button"
                className={`chip ${negMark === 0.25 ? 'on' : ''}`}
                onClick={() => setNegMark(0.25)}
              >
                অলিম্পিয়াড / ভর্তি চ্যালেঞ্জ (-০.২৫)
              </button>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <button
              type="button"
              className="btn primary"
              onClick={() => onStartMock({ count, mins, zone, negMark })}
            >
              ⏱️ মডেল টেস্ট শুরু করো →
            </button>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 22, marginBottom: 12 }}>আগের পরীক্ষার স্কোর</h2>
          {mocks.length === 0 ? (
            <p className="muted">
              এখনো কোনো মডেল টেস্ট দাওনি। প্রথম পরীক্ষা দিলেই তোমার অগ্রগতি এখানে দেখা যাবে!
            </p>
          ) : (
            <div className="mock-history">
              {mocks.map((m, i) => (
                <div key={i} className="mh-row">
                  <div>
                    <strong>{m.label}</strong>
                    <div className="small muted">
                      {m.date} · সময় লেগেছে {formatClock(m.secs)}
                    </div>
                  </div>
                  <div className="mh-score">
                    <strong>
                      {bn(m.score)}/{bn(m.total)}
                    </strong>
                    <span className="small muted">{bn(m.accuracy)}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

interface MistakeNotebookProps {
  chapters: Chapter[]
  wrongMap: Record<string, number>
  onPracticeMistakes: (items: QuizItem[], title: string) => void
  onRemoveWrong: (qId: string) => void
  onGoToMap: () => void
}

export function MistakeNotebook({
  chapters,
  wrongMap,
  onPracticeMistakes,
  onRemoveWrong,
  onGoToMap,
}: MistakeNotebookProps) {
  const grouped = chapters
    .map((ch) => {
      const items: QuizItem[] = ch.questions
        .filter((q) => wrongMap[q.id])
        .map((q) => ({ question: q, chapterId: ch.id, chapterTitle: ch.title }))
      return { ch, items }
    })
    .filter((g) => g.items.length > 0)

  const allItems = grouped.flatMap((g) => g.items)

  return (
    <section className="wrap page-section">
      <header className="section-head">
        <div>
          <h1>📓 ভুলের খাতা</h1>
          <p className="muted">
            অনুশীলনে যে প্রশ্নগুলো ভুল করেছ সেগুলো নিজে থেকেই এখানে জমা হয়। একবার সঠিক উত্তর দিলেই খাতা থেকে মুছে যাবে!
          </p>
        </div>
        {allItems.length > 0 && (
          <button
            type="button"
            className="btn primary"
            onClick={() => onPracticeMistakes(allItems.slice(0, 15), 'ভুলের খাতা সংশোধন')}
          >
            সব ভুল অনুশীলন করো ({bn(Math.min(15, allItems.length))}টি) →
          </button>
        )}
      </header>

      {allItems.length === 0 ? (
        <div className="card center" style={{ padding: 48 }}>
          <div style={{ fontSize: 52, marginBottom: 8 }}>🎉</div>
          <h2>ভুলের খাতা একদম ঝকঝকে পরিষ্কার!</h2>
          <p className="muted" style={{ maxWidth: 420, margin: '8px auto 18px' }}>
            তোমার কোনো ভুল জমা নেই। নতুন কোনো অধ্যায়ে কুইজ খেলো—ভুল হলে এখানে এসে সহজেই ঝালিয়ে নিতে পারবে।
          </p>
          <button type="button" className="btn gold" onClick={onGoToMap}>
            অধ্যায় মানচিত্রে চলো →
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {grouped.map(({ ch, items }) => (
            <div key={ch.id} className="card">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 style={{ fontSize: 20 }}>
                  অধ্যায় {bn(ch.id)} · {ch.title} ({bn(items.length)}টি ভুল)
                </h2>
                <button
                  type="button"
                  className="btn soft sm"
                  onClick={() => onPracticeMistakes(items, `${ch.title} · ভুল সংশোধন`)}
                >
                  এই অধ্যায়ের ভুল ঠিক করো →
                </button>
              </div>
              <div className="review-list">
                {items.map((it) => (
                  <article key={it.question.id} className="rev-item no">
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div className="grow">
                        <RichMath text={it.question.q} />
                        <div className="small muted" style={{ marginTop: 4 }}>
                          ভুল করেছ {bn(wrongMap[it.question.id])} বার ·{' '}
                          <RichMath text={it.question.explain} inline />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn soft sm"
                        onClick={() => onRemoveWrong(it.question.id)}
                        title="বুঝে গেছি, তালিকা থেকে সরাও"
                      >
                        বুঝেছি ✓
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
