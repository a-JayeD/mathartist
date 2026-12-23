import { useEffect, useMemo, useRef, useState } from 'react'
import type { Chapter, ZoneId } from '../data/types'
import { ZONES } from '../data/zones'
import { bn } from '../lib/bangla'
import { chapterMastery, type ProgressState } from '../lib/progress'

interface ChapterMapProps {
  chapters: Chapter[]
  progress: ProgressState
  onOpenChapter: (ch: Chapter) => void
}

const X_PATTERN = ['left', 'center', 'right', 'center'] as const

export function ChapterMap({ chapters, progress, onOpenChapter }: ChapterMapProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneId | 'all'>('all')
  const [query, setQuery] = useState('')
  const mapRef = useRef<HTMLDivElement>(null)
  const [pathD, setPathD] = useState('')
  const [svgSize, setSvgSize] = useState({ w: 800, h: 800 })

  const nextChapterId = useMemo(() => {
    const first = chapters.find((c) => (progress.stars[c.id] ?? 0) < 1)
    return first ? first.id : chapters[0]?.id ?? 1
  }, [chapters, progress.stars])

  const filteredZones = useMemo(() => {
    const q = query.trim().toLowerCase()
    let cursor = 0
    return ZONES.filter((z) => zoneFilter === 'all' || z.id === zoneFilter)
      .map((z) => {
        const list = chapters
          .filter(
            (c) =>
              c.zone === z.id &&
              (!q ||
                c.title.toLowerCase().includes(q) ||
                c.en.toLowerCase().includes(q) ||
                c.tagline.toLowerCase().includes(q) ||
                String(c.id) === q ||
                bn(c.id) === q),
          )
          .map((ch) => ({ ch, pos: X_PATTERN[cursor++ % X_PATTERN.length] }))
        return { zone: z, list }
      })
      .filter((entry) => entry.list.length > 0)
  }, [chapters, zoneFilter, query])

  useEffect(() => {
    const el = mapRef.current
    if (!el) return

    const computePath = () => {
      const box = el.getBoundingClientRect()
      const medallions = Array.from(el.querySelectorAll<HTMLElement>('.st-medallion'))
      if (medallions.length < 2) {
        setPathD('')
        return
      }
      const pts = medallions.map((m) => {
        const r = m.getBoundingClientRect()
        return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2] as const
      })
      let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1]
        const [cx, cy] = pts[i]
        const my = (ay + cy) / 2
        d += ` C ${ax.toFixed(1)},${my.toFixed(1)} ${cx.toFixed(1)},${my.toFixed(1)} ${cx.toFixed(1)},${cy.toFixed(1)}`
      }
      setSvgSize({ w: Math.max(1, box.width), h: Math.max(1, box.height) })
      setPathD(d)
    }

    const raf = requestAnimationFrame(computePath)
    const ro = new ResizeObserver(computePath)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [filteredZones, progress.stars])

  const C = 2 * Math.PI * 52

  return (
    <section className="map-shell wrap" aria-label="অধ্যায়ের মানচিত্র">
      <div className="map-toolbar">
        <div className="zone-pills" role="group" aria-label="বিভাগ বাছাই">
          <button
            type="button"
            className={`chip ${zoneFilter === 'all' ? 'on' : ''}`}
            onClick={() => setZoneFilter('all')}
          >
            সব ১৭ অধ্যায়
          </button>
          {ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              className={`chip ${zoneFilter === z.id ? 'on' : ''}`}
              onClick={() => setZoneFilter(z.id)}
            >
              <span>{z.symbol}</span> {z.title}
            </button>
          ))}
        </div>

        <div className="map-search">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="অধ্যায় খুঁজো... (যেমন: বৃত্ত, ত্রিকোণমিতি, ৯)"
            aria-label="অধ্যায় খুঁজো"
          />
        </div>
      </div>

      {filteredZones.length === 0 ? (
        <div className="card center" style={{ padding: 40, marginTop: 20 }}>
          <p className="muted">"{query}" নামে কোনো অধ্যায় পাওয়া যায়নি।</p>
          <button type="button" className="btn soft sm" onClick={() => { setQuery(''); setZoneFilter('all') }}>
            সব অধ্যায় দেখাও
          </button>
        </div>
      ) : (
        <div className="map-canvas" ref={mapRef}>
          {pathD && (
            <svg
              className="map-trail"
              viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d={pathD}
                fill="none"
                stroke="var(--holud)"
                strokeWidth="7"
                strokeDasharray="3 16"
                strokeLinecap="round"
                opacity="0.82"
              />
            </svg>
          )}

          {filteredZones.map(({ zone, list }) => {
            const starred = list.filter(({ ch }) => (progress.stars[ch.id] ?? 0) >= 1).length
            const avgMastery = Math.round(
              list.reduce((sum, { ch }) => sum + chapterMastery(ch.questions, progress), 0) / list.length,
            )

            return (
              <div className="zone-block" key={zone.id} style={{ '--zc': zone.colorVar, '--zsoft': zone.softVar } as React.CSSProperties}>
                <header className="zone-head">
                  <span className="zone-step">ধাপ {bn(zone.step)}</span>
                  <h2>{zone.title}</h2>
                  <p className="zone-sub">{zone.subtitle}</p>
                  <p className="zone-meta">
                    {bn(list.length)}টি অধ্যায় · তারা পেয়েছ {bn(starred)}/{bn(list.length)} · গড় দখল {bn(avgMastery)}%
                  </p>
                </header>

                <div className="zone-nodes">
                  {list.map(({ ch, pos }) => {
                    const mastery = chapterMastery(ch.questions, progress)
                    const stars = progress.stars[ch.id] ?? 0
                    const labDone = Boolean(progress.labs[ch.id])
                    const isNext = ch.id === nextChapterId
                    const dashOffset = C - (C * mastery) / 100

                    return (
                      <div key={ch.id} className={`st-row st-${pos}`}>
                        <button
                          type="button"
                          className={`st-node ${isNext ? 'is-next' : ''} ${stars >= 3 ? 'is-gold' : ''}`}
                          onClick={() => onOpenChapter(ch)}
                        >
                          <div className="st-medallion">
                            <svg className="st-ring" viewBox="0 0 116 116" aria-hidden="true">
                              <circle cx="58" cy="58" r="52" className="st-ring-bg" />
                              <circle
                                cx="58"
                                cy="58"
                                r="52"
                                className="st-ring-fg"
                                strokeDasharray={C}
                                strokeDashoffset={dashOffset}
                              />
                            </svg>
                            <div className="st-core">
                              <span className="st-num">অধ্যায় {bn(ch.id)}</span>
                              <strong className="st-sym">{zone.symbol}</strong>
                            </div>
                            {labDone && (
                              <span className="st-lab-dot" title="ইন্টারেক্টিভ ল্যাব সম্পন্ন!">
                                🔬
                              </span>
                            )}
                          </div>

                          <div className="st-info">
                            <div className="st-stars" aria-label={`${bn(stars)} তারা`}>
                              {[1, 2, 3].map((k) => (
                                <span key={k} className={k <= stars ? 'lit' : ''}>
                                  ★
                                </span>
                              ))}
                            </div>
                            <h3 className="st-title">{ch.title}</h3>
                            <p className="st-tag">{ch.tagline}</p>
                            <div className="st-foot">
                              <span>{bn(ch.lessons.length)} পাঠ</span>
                              <span>·</span>
                              <span>{bn(ch.questions.length)} প্রশ্ন</span>
                              <span>·</span>
                              <span>{bn(mastery)}% দখল</span>
                            </div>
                          </div>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
