import { useMemo, useState } from 'react'
import type { Chapter, ZoneId } from '../data/types'
import { ZONES } from '../data/zones'
import { bn } from '../lib/bangla'
import { MathFormula, RichMath } from './RichMath'

interface FormulaBookProps {
  chapters: Chapter[]
  bookmarks: Record<string, true>
  onToggleBookmark: (key: string) => void
  onOpenChapter: (ch: Chapter) => void
}

export function FormulaBook({ chapters, bookmarks, onToggleBookmark, onOpenChapter }: FormulaBookProps) {
  const [zone, setZone] = useState<ZoneId | 'all' | 'saved'>('all')
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return chapters
      .filter((ch) => zone === 'all' || zone === 'saved' || ch.zone === zone)
      .map((ch) => {
        const items = ch.formulas
          .map((fm, idx) => ({ fm, idx, key: `${ch.id}:${idx}` }))
          .filter(({ fm, key }) => {
            if (zone === 'saved' && !bookmarks[key]) return false
            if (!q) return true
            return (
              fm.name.toLowerCase().includes(q) ||
              fm.tex.toLowerCase().includes(q) ||
              (fm.note?.toLowerCase().includes(q) ?? false) ||
              ch.title.toLowerCase().includes(q)
            )
          })
        return { ch, items }
      })
      .filter((g) => g.items.length > 0)
  }, [chapters, zone, query, bookmarks])

  const totalFormulas = useMemo(
    () => chapters.reduce((acc, c) => acc + c.formulas.length, 0),
    [chapters],
  )
  const savedCount = Object.keys(bookmarks).length

  return (
    <section className="wrap page-section">
      <header className="section-head">
        <div>
          <h1>📐 সূত্রের খাতা</h1>
          <p className="muted">
            নবম-দশম শ্রেণির সব ১৭ অধ্যায়ের {bn(totalFormulas)}টি জরুরি সূত্র এক জায়গায়। পরীক্ষার আগে ঝটপট চোখ বুলিয়ে নাও!
          </p>
        </div>
      </header>

      <div className="map-toolbar">
        <div className="zone-pills">
          <button type="button" className={`chip ${zone === 'all' ? 'on' : ''}`} onClick={() => setZone('all')}>
            সব সূত্র
          </button>
          <button type="button" className={`chip ${zone === 'saved' ? 'on' : ''}`} onClick={() => setZone('saved')}>
            ★ বুকমার্ক ({bn(savedCount)})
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
        <div className="map-search">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="সূত্র খুঁজো... (যেমন: পিথাগোরাস, লগারিদম, মধ্যক)"
          />
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="card center" style={{ padding: 40, marginTop: 18 }}>
          <p className="muted">
            {zone === 'saved'
              ? 'এখনো কোনো সূত্র বুকমার্ক করোনি। যেকোনো সূত্রের পাশের ☆ চাপলেই এখানে জমা হবে!'
              : 'খুঁজে পাওয়া যায়নি—অন্য শব্দ দিয়ে চেষ্টা করো।'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 24, marginTop: 18 }}>
          {groups.map(({ ch, items }) => (
            <div key={ch.id}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h2 style={{ fontSize: 22 }}>
                  অধ্যায় {bn(ch.id)} · {ch.title}
                </h2>
                <button type="button" className="btn soft sm" onClick={() => onOpenChapter(ch)}>
                  অধ্যায় পড়ো →
                </button>
              </div>
              <div className="formula-grid">
                {items.map(({ fm, key }) => {
                  const saved = Boolean(bookmarks[key])
                  return (
                    <article key={key} className="card fm-card">
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <h3 className="fm-name">
                          <RichMath text={fm.name} inline />
                        </h3>
                        <button
                          type="button"
                          className={`bm-btn ${saved ? 'on' : ''}`}
                          onClick={() => onToggleBookmark(key)}
                          aria-label={saved ? 'বুকমার্ক সরাও' : 'বুকমার্ক করো'}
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
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
