import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type Mode = 'triangle' | 'transversal'
type PairType = 'corresponding' | 'alternate' | 'cointerior'
type VertexKey = 'A' | 'B' | 'C'

interface Pt {
  x: number
  y: number
}

function dist(p: Pt, q: Pt): number {
  return Math.hypot(q.x - p.x, q.y - p.y)
}

function angleAt(v: Pt, p1: Pt, p2: Pt): number {
  const a1 = Math.atan2(p1.y - v.y, p1.x - v.x)
  const a2 = Math.atan2(p2.y - v.y, p2.x - v.x)
  let d = Math.abs(a2 - a1)
  if (d > Math.PI) d = 2 * Math.PI - d
  return (d * 180) / Math.PI
}

function sectorPath(v: Pt, p1: Pt, p2: Pt, r: number): { d: string; labelX: number; labelY: number } {
  const a1 = Math.atan2(p1.y - v.y, p1.x - v.x)
  const a2 = Math.atan2(p2.y - v.y, p2.x - v.x)
  let delta = a2 - a1
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  const endA = a1 + delta
  const sx = v.x + r * Math.cos(a1)
  const sy = v.y + r * Math.sin(a1)
  const ex = v.x + r * Math.cos(endA)
  const ey = v.y + r * Math.sin(endA)
  const sweep = delta >= 0 ? 1 : 0
  const mid = a1 + delta / 2
  return {
    d: `M ${v.x.toFixed(1)} ${v.y.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)} Z`,
    labelX: v.x + (r + 18) * Math.cos(mid),
    labelY: v.y + (r + 18) * Math.sin(mid),
  }
}

function rightAngleSquare(v: Pt, p1: Pt, p2: Pt, size = 16): string {
  const d1 = dist(v, p1) || 1
  const d2 = dist(v, p2) || 1
  const u1x = ((p1.x - v.x) / d1) * size
  const u1y = ((p1.y - v.y) / d1) * size
  const u2x = ((p2.x - v.x) / d2) * size
  const u2y = ((p2.y - v.y) / d2) * size
  return `M ${(v.x + u1x).toFixed(1)} ${(v.y + u1y).toFixed(1)} L ${(v.x + u1x + u2x).toFixed(1)} ${(v.y + u1y + u2y).toFixed(1)} L ${(v.x + u2x).toFixed(1)} ${(v.y + u2y).toFixed(1)}`
}

export default function Lab06({ onSolve, solved }: LabProps) {
  const [mode, setMode] = useState<Mode>('triangle')
  const [pts, setPts] = useState<Record<VertexKey, Pt>>({
    A: { x: 245, y: 78 },
    B: { x: 135, y: 295 },
    C: { x: 380, y: 295 },
  })
  const [dragKey, setDragKey] = useState<VertexKey | null>(null)

  // Transversal state
  const [transDeg, setTransDeg] = useState(62)
  const [pairType, setPairType] = useState<PairType>('corresponding')
  const [dragTrans, setDragTrans] = useState(false)
  const [localSolved, setLocalSolved] = useState(false)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  const rawA = angleAt(pts.A, pts.B, pts.C)
  const rawB = angleAt(pts.B, pts.A, pts.C)
  const degA = Math.round(rawA)
  const degB = Math.round(rawB)
  const degC = 180 - degA - degB
  const degExt = degA + degB

  const isRightB = Math.abs(rawB - 90) <= 2
  const anyRight =
    Math.abs(rawA - 90) <= 2 || Math.abs(rawB - 90) <= 2 || Math.abs(180 - rawA - rawB - 90) <= 2
  const anyObtuse = rawA > 92 || rawB > 92 || 180 - rawA - rawB > 92
  const triType = anyRight ? 'সমকোণী ত্রিভুজ' : anyObtuse ? 'স্থূলকোণী ত্রিভুজ' : 'সূক্ষ্মকোণী ত্রিভুজ'

  const isDone = Boolean(solved) || localSolved

  function commitPts(next: Record<VertexKey, Pt>) {
    setPts(next)
    const nextB = angleAt(next.B, next.A, next.C)
    if (Math.abs(nextB - 90) <= 2) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function getSvgPoint(e: ReactPointerEvent<SVGSVGElement>): Pt | null {
    const svg = svgRef.current
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return { x: p.x, y: p.y }
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (mode === 'triangle' && dragKey) {
      const p = getSvgPoint(e)
      if (!p) return
      const clamped: Pt = {
        x: Math.max(42, Math.min(470, p.x)),
        y: Math.max(42, Math.min(345, p.y)),
      }
      const next = { ...pts, [dragKey]: clamped }
      // Prevent collapsed (near-collinear) triangle
      const area2 = Math.abs(
        (next.B.x - next.A.x) * (next.C.y - next.A.y) - (next.C.x - next.A.x) * (next.B.y - next.A.y),
      )
      if (area2 < 3200) return
      commitPts(next)
    } else if (mode === 'transversal' && dragTrans) {
      const p = getSvgPoint(e)
      if (!p) return
      const cx = 280
      const cy = 195
      let deg = (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI
      if (deg < 0) deg += 180
      setTransDeg(Math.round(Math.max(30, Math.min(150, deg))))
    }
  }

  // Rotate A around B to set exact ∠B via slider
  function setAngleBBySlider(targetDeg: number) {
    const bcAng = Math.atan2(pts.C.y - pts.B.y, pts.C.x - pts.B.x)
    const lenBA = Math.min(220, Math.max(120, dist(pts.B, pts.A)))
    const rad = (targetDeg * Math.PI) / 180
    // Place A on the upper side of BC
    const newAng = bcAng - rad
    const nx = Math.max(42, Math.min(470, pts.B.x + lenBA * Math.cos(newAng)))
    const ny = Math.max(42, Math.min(340, pts.B.y + lenBA * Math.sin(newAng)))
    commitPts({ ...pts, A: { x: nx, y: ny } })
  }

  // Exterior ray point D extending BC past C
  const bcLen = dist(pts.B, pts.C) || 1
  const extD: Pt = {
    x: pts.C.x + ((pts.C.x - pts.B.x) / bcLen) * 105,
    y: pts.C.y + ((pts.C.y - pts.B.y) / bcLen) * 105,
  }

  const secA = sectorPath(pts.A, pts.B, pts.C, 28)
  const secB = sectorPath(pts.B, pts.A, pts.C, 28)
  const secC = sectorPath(pts.C, pts.A, pts.B, 28)
  const secExt = sectorPath(pts.C, pts.A, extD, 34)

  // Transversal geometry
  const y1 = 122
  const y2 = 268
  const midX = 280
  const midY = (y1 + y2) / 2
  const tRad = (transDeg * Math.PI) / 180
  const cosT = Math.cos(tRad)
  const sinT = Math.sin(tRad)
  const cotT = cosT / sinT
  const pTop: Pt = { x: midX + (midY - y1) * cotT, y: y1 }
  const pBot: Pt = { x: midX + (midY - y2) * cotT, y: y2 }
  const tTopEnd: Pt = { x: midX + 165 * cosT, y: midY - 165 * sinT }
  const tBotEnd: Pt = { x: midX - 165 * cosT, y: midY + 165 * sinT }
  const suppDeg = 180 - transDeg

  // Helper sectors on transversal
  const tTopRightAbove = sectorPath(pTop, { x: pTop.x + 60, y: y1 }, tTopEnd, 32)
  const tBotRightAbove = sectorPath(pBot, { x: pBot.x + 60, y: y2 }, pTop, 32)
  const tTopLeftBelow = sectorPath(pTop, { x: pTop.x - 60, y: y1 }, pBot, 32)
  const tTopRightBelow = sectorPath(pTop, { x: pTop.x + 60, y: y1 }, pBot, 32)

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg
          ref={svgRef}
          viewBox="0 0 560 390"
          role="img"
          aria-label="ত্রিভুজ ও সমান্তরাল রেখার কোণ পরীক্ষাগার"
          onPointerMove={onPointerMove}
          onPointerUp={() => {
            setDragKey(null)
            setDragTrans(false)
          }}
          onPointerCancel={() => {
            setDragKey(null)
            setDragTrans(false)
          }}
        >
          {mode === 'triangle' ? (
            <g>
              {/* Exterior ray extension CD */}
              <line
                x1={pts.C.x}
                y1={pts.C.y}
                x2={extD.x}
                y2={extD.y}
                stroke="var(--golapi)"
                strokeWidth="2.4"
                strokeDasharray="6 4"
              />
              <circle cx={extD.x} cy={extD.y} r="4" fill="var(--golapi)" />
              <text
                x={extD.x + 10}
                y={extD.y + 5}
                fontSize="14"
                fontWeight="700"
                style={{ fill: 'var(--golapi)', fontFamily: 'var(--f-disp)' }}
              >
                D
              </text>

              {/* Triangle fill */}
              <polygon
                points={`${pts.A.x},${pts.A.y} ${pts.B.x},${pts.B.y} ${pts.C.x},${pts.C.y}`}
                fill="var(--holud)"
                fillOpacity="0.14"
                stroke="var(--ink)"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />

              {/* Angle sectors */}
              <path d={secA.d} fill="var(--sindoor)" fillOpacity="0.3" stroke="var(--sindoor)" strokeWidth="1.5" />
              {isRightB ? (
                <path
                  d={rightAngleSquare(pts.B, pts.A, pts.C, 18)}
                  fill="none"
                  stroke="var(--shobuj)"
                  strokeWidth="2.8"
                />
              ) : (
                <path d={secB.d} fill="var(--neel)" fillOpacity="0.3" stroke="var(--neel)" strokeWidth="1.5" />
              )}
              <path d={secC.d} fill="var(--holud)" fillOpacity="0.4" stroke="var(--holud)" strokeWidth="1.5" />
              <path d={secExt.d} fill="var(--golapi)" fillOpacity="0.28" stroke="var(--golapi)" strokeWidth="1.6" />

              {/* Angle degree labels */}
              <text x={secA.labelX} y={secA.labelY + 4} textAnchor="middle" fontSize="13" fontWeight="700" style={{ fill: 'var(--sindoor)' }}>
                {bn(degA)}°
              </text>
              <text
                x={secB.labelX}
                y={secB.labelY + 4}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                style={{ fill: isRightB ? 'var(--shobuj)' : 'var(--neel)' }}
              >
                {bn(degB)}°
              </text>
              <text x={secC.labelX} y={secC.labelY + 4} textAnchor="middle" fontSize="13" fontWeight="700" style={{ fill: 'var(--ink)' }}>
                {bn(degC)}°
              </text>
              <text x={secExt.labelX} y={secExt.labelY + 4} textAnchor="middle" fontSize="13" fontWeight="700" style={{ fill: 'var(--golapi)' }}>
                বহিঃস্থ {bn(degExt)}°
              </text>

              {/* Draggable vertices A, B, C */}
              {(['A', 'B', 'C'] as const).map((k) => {
                const p = pts[k]
                const color = k === 'A' ? 'var(--sindoor)' : k === 'B' ? (isRightB ? 'var(--shobuj)' : 'var(--neel)') : 'var(--holud)'
                return (
                  <g
                    key={k}
                    className="drag"
                    transform={`translate(${p.x}, ${p.y})`}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId)
                      setDragKey(k)
                    }}
                  >
                    <circle r="18" fill={color} fillOpacity="0.16" />
                    <circle r="10" fill={color} stroke="var(--card)" strokeWidth="2.5" />
                    <text
                      x="0"
                      y="4.5"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="800"
                      style={{ fill: k === 'C' ? '#2a1a00' : '#fff', fontFamily: 'var(--f-disp)' }}
                    >
                      {k}
                    </text>
                  </g>
                )
              })}

              {/* Top badge: triangle type */}
              <rect
                x="16"
                y="14"
                width="172"
                height="32"
                rx="16"
                fill={anyRight ? 'var(--ok-soft)' : 'var(--card)'}
                stroke={anyRight ? 'var(--shobuj)' : 'var(--line)'}
              />
              <text
                x="102"
                y="35"
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                style={{ fill: anyRight ? 'var(--shobuj)' : 'var(--ink)', fontFamily: 'var(--f-disp)' }}
              >
                {triType}
              </text>

              <text x="280" y="378" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
                শীর্ষবিন্দু A, B বা C টেনে ত্রিভুজের আকার ও কোণ বদলাও
              </text>
            </g>
          ) : (
            <g>
              {/* Two parallel lines */}
              <line x1="45" y1={y1} x2="515" y2={y1} stroke="var(--ink)" strokeWidth="3" />
              <line x1="45" y1={y2} x2="515" y2={y2} stroke="var(--ink)" strokeWidth="3" />
              {/* Parallel marks >> */}
              <text x="72" y={y1 + 5} fontSize="14" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                »
              </text>
              <text x="72" y={y2 + 5} fontSize="14" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                »
              </text>
              <text x="48" y={y1 - 10} fontSize="14" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
                A
              </text>
              <text x="502" y={y1 - 10} fontSize="14" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
                B
              </text>
              <text x="48" y={y2 + 22} fontSize="14" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
                C
              </text>
              <text x="502" y={y2 + 22} fontSize="14" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
                D
              </text>

              {/* Transversal line EF */}
              <line
                x1={tTopEnd.x}
                y1={tTopEnd.y}
                x2={tBotEnd.x}
                y2={tBotEnd.y}
                stroke="var(--neel)"
                strokeWidth="3"
              />

              {/* Highlighted angle pairs */}
              {pairType === 'corresponding' && (
                <g>
                  <path d={tTopRightAbove.d} fill="var(--sindoor)" fillOpacity="0.38" stroke="var(--sindoor)" strokeWidth="2" />
                  <path d={tBotRightAbove.d} fill="var(--sindoor)" fillOpacity="0.38" stroke="var(--sindoor)" strokeWidth="2" />
                  <text x={tTopRightAbove.labelX} y={tTopRightAbove.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                    {bn(transDeg)}°
                  </text>
                  <text x={tBotRightAbove.labelX} y={tBotRightAbove.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                    {bn(transDeg)}°
                  </text>
                </g>
              )}

              {pairType === 'alternate' && (
                <g>
                  <path d={tTopLeftBelow.d} fill="var(--shobuj)" fillOpacity="0.38" stroke="var(--shobuj)" strokeWidth="2" />
                  <path d={tBotRightAbove.d} fill="var(--shobuj)" fillOpacity="0.38" stroke="var(--shobuj)" strokeWidth="2" />
                  <text x={tTopLeftBelow.labelX} y={tTopLeftBelow.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--shobuj)' }}>
                    {bn(transDeg)}°
                  </text>
                  <text x={tBotRightAbove.labelX} y={tBotRightAbove.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--shobuj)' }}>
                    {bn(transDeg)}°
                  </text>
                </g>
              )}

              {pairType === 'cointerior' && (
                <g>
                  <path d={tTopRightBelow.d} fill="var(--golapi)" fillOpacity="0.36" stroke="var(--golapi)" strokeWidth="2" />
                  <path d={tBotRightAbove.d} fill="var(--neel)" fillOpacity="0.36" stroke="var(--neel)" strokeWidth="2" />
                  <text x={tTopRightBelow.labelX} y={tTopRightBelow.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--golapi)' }}>
                    {bn(suppDeg)}°
                  </text>
                  <text x={tBotRightAbove.labelX} y={tBotRightAbove.labelY + 4} textAnchor="middle" fontSize="14" fontWeight="800" style={{ fill: 'var(--neel)' }}>
                    {bn(transDeg)}°
                  </text>
                </g>
              )}

              {/* Intersection dots */}
              <circle cx={pTop.x} cy={pTop.y} r="5" fill="var(--ink)" />
              <circle cx={pBot.x} cy={pBot.y} r="5" fill="var(--ink)" />

              {/* Draggable handle at top of transversal */}
              <g
                className="drag"
                transform={`translate(${tTopEnd.x}, ${tTopEnd.y})`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setDragTrans(true)
                }}
              >
                <circle r="16" fill="var(--neel)" fillOpacity="0.18" />
                <circle r="9" fill="var(--neel)" stroke="var(--card)" strokeWidth="2.5" />
                <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="800" style={{ fill: '#fff' }}>
                  E
                </text>
              </g>

              <text x="280" y="374" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
                ছেদক রেখার E প্রান্ত টেনে বা স্লাইডার দিয়ে কোণ ঘোরাও (AB ∥ CD)
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${mode === 'triangle' ? 'on' : ''}`}
            onClick={() => setMode('triangle')}
          >
            📐 ত্রিভুজ ও বহিঃস্থ কোণ
          </button>
          <button
            type="button"
            className={`chip ${mode === 'transversal' ? 'on' : ''}`}
            onClick={() => setMode('transversal')}
          >
            ∥ সমান্তরাল রেখা ও ছেদক
          </button>
        </div>

        {mode === 'triangle' ? (
          <>
            <div className="ctrl">
              <label htmlFor="lab06-b">
                <span>∠B কোণ ঘোরাও (স্লাইডার বা বিন্দু টানো)</span>
                <output>{bn(degB)}°</output>
              </label>
              <input
                id="lab06-b"
                type="range"
                min={25}
                max={135}
                step={1}
                value={Math.max(25, Math.min(135, degB))}
                onChange={(e) => setAngleBBySlider(Number(e.target.value))}
              />
            </div>

            <div className="readout">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span>∠A + ∠B + ∠C</span>
                <b>
                  {bn(degA)}° + {bn(degB)}° + {bn(degC)}° = ১৮০°
                </b>
              </div>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <span style={{ color: 'var(--golapi)', fontWeight: 600 }}>বহিঃস্থ ∠ACD = ∠A + ∠B</span>
                <b style={{ color: 'var(--golapi)' }}>
                  {bn(degExt)}° = {bn(degA)}° + {bn(degB)}°
                </b>
              </div>
              <div className="small muted" style={{ marginTop: 6 }}>
                ত্রিভুজের ধরন: <b>{triType}</b>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="ctrl">
              <label htmlFor="lab06-tr">
                <span>ছেদকের কোণ</span>
                <output>{bn(transDeg)}°</output>
              </label>
              <input
                id="lab06-tr"
                type="range"
                min={30}
                max={150}
                step={1}
                value={transDeg}
                onChange={(e) => setTransDeg(Number(e.target.value))}
              />
            </div>

            <div className="row">
              <button
                type="button"
                className={`chip ${pairType === 'corresponding' ? 'on' : ''}`}
                onClick={() => setPairType('corresponding')}
              >
                অনুরূপ কোণ
              </button>
              <button
                type="button"
                className={`chip ${pairType === 'alternate' ? 'on' : ''}`}
                onClick={() => setPairType('alternate')}
              >
                একান্তর কোণ
              </button>
              <button
                type="button"
                className={`chip ${pairType === 'cointerior' ? 'on' : ''}`}
                onClick={() => setPairType('cointerior')}
              >
                অন্তঃস্থ কোণ
              </button>
            </div>

            <div className="readout">
              {pairType === 'corresponding' && (
                <div>
                  <b>অনুরূপ কোণদ্বয় পরস্পর সমান:</b> {bn(transDeg)}° = {bn(transDeg)}°
                </div>
              )}
              {pairType === 'alternate' && (
                <div>
                  <b>একান্তর কোণদ্বয় পরস্পর সমান:</b> {bn(transDeg)}° = {bn(transDeg)}°
                </div>
              )}
              {pairType === 'cointerior' && (
                <div>
                  <b>একই পাশের অন্তঃস্থ কোণদ্বয়ের যোগফল ১৮০°:</b> {bn(suppDeg)}° + {bn(transDeg)}° = ১৮০°
                </div>
              )}
            </div>
          </>
        )}

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? `অসাধারণ! ∠B = ${bn(degB)}° করে তুমি একটি নিখুঁত সমকোণী ত্রিভুজ বানিয়েছ!`
              : 'ত্রিভুজ মোডে শীর্ষবিন্দু A, B, C টেনে (অথবা ∠B স্লাইডার ব্যবহার করে) একটি সমকোণী ত্রিভুজ বানাও যেন ∠B = ৯০° (±২°) হয়!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>উপপাদ্য মনে রাখো:</b> ত্রিভুজের যেকোনো এক বাহুকে বর্ধিত করলে উৎপন্ন বহিঃস্থ কোণ এর বিপরীত
          অন্তঃস্থ কোণদ্বয়ের সমষ্টির সমান!
        </div>
      </div>
    </div>
  )
}
