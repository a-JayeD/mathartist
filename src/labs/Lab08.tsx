import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type CircleMode = 'inscribed' | 'semicircle' | 'cyclic'
type DragHandle = 'A' | 'B' | 'P' | 'CA' | 'CB' | 'CC' | 'CD'

const CX = 280
const CY = 198
const R = 136

function normDeg(d: number): number {
  return ((d % 360) + 360) % 360
}

function ptOnCircle(deg: number, radius = R): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180
  return { x: CX + radius * Math.cos(rad), y: CY - radius * Math.sin(rad) }
}

function angleAt(
  v: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
): number {
  const a1 = Math.atan2(p1.y - v.y, p1.x - v.x)
  const a2 = Math.atan2(p2.y - v.y, p2.x - v.x)
  let d = Math.abs(a2 - a1)
  if (d > Math.PI) d = 2 * Math.PI - d
  return (d * 180) / Math.PI
}

function smallSector(
  v: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  r: number,
): { d: string; lx: number; ly: number } {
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
    lx: v.x + (r + 18) * Math.cos(mid),
    ly: v.y + (r + 18) * Math.sin(mid),
  }
}

/** Draws a CCW circle arc (in math coords, i.e. SVG sweep=0) from startDeg to endDeg. */
function circleArcMath(startDeg: number, sweepCCWDeg: number, radius = R): string {
  const s = ptOnCircle(startDeg, radius)
  const e = ptOnCircle(startDeg + sweepCCWDeg, radius)
  const large = sweepCCWDeg > 180 ? 1 : 0
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${radius} ${radius} 0 ${large} 0 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`
}

function rightAngleMark(
  v: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  size = 16,
): string {
  const d1 = Math.hypot(p1.x - v.x, p1.y - v.y) || 1
  const d2 = Math.hypot(p2.x - v.x, p2.y - v.y) || 1
  const u1x = ((p1.x - v.x) / d1) * size
  const u1y = ((p1.y - v.y) / d1) * size
  const u2x = ((p2.x - v.x) / d2) * size
  const u2y = ((p2.y - v.y) / d2) * size
  return `M ${(v.x + u1x).toFixed(1)} ${(v.y + u1y).toFixed(1)} L ${(v.x + u1x + u2x).toFixed(1)} ${(v.y + u1y + u2y).toFixed(1)} L ${(v.x + u2x).toFixed(1)} ${(v.y + u2y).toFixed(1)}`
}

export default function Lab08({ onSolve, solved }: LabProps) {
  const [mode, setMode] = useState<CircleMode>('inscribed')
  // Inscribed theorem angles (math degrees: 0=right, 90=top, 270=bottom)
  const [angA, setAngA] = useState(215)
  const [angB, setAngB] = useState(325)
  const [angP, setAngP] = useState(72)
  // Semicircle point P angle
  const [semiP, setSemiP] = useState(64)
  // Cyclic quadrilateral vertices (strictly increasing in [0, 360))
  const [cyc, setCyc] = useState<[number, number, number, number]>([25, 118, 212, 310])

  const [drag, setDrag] = useState<DragHandle | null>(null)
  const [localSolved, setLocalSolved] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  // Compute exact central & inscribed angles in 'inscribed' mode
  const ptA = ptOnCircle(mode === 'semicircle' ? 180 : angA)
  const ptB = ptOnCircle(mode === 'semicircle' ? 0 : angB)
  const ptP = ptOnCircle(mode === 'semicircle' ? semiP : angP)

  const effAngA = mode === 'semicircle' ? 180 : angA
  const effAngB = mode === 'semicircle' ? 0 : angB
  const effAngP = mode === 'semicircle' ? semiP : angP

  const ccwAB = normDeg(effAngB - effAngA)
  const ccwAP = normDeg(effAngP - effAngA)
  // Arc opposite P is the one that does NOT contain P
  const arcStart = ccwAP > ccwAB ? effAngA : effAngB
  const centralDeg = ccwAP > ccwAB ? ccwAB : 360 - ccwAB
  const inscribedDeg = centralDeg / 2

  const isDiameter = Math.abs(centralDeg - 180) <= 3
  const isDone = Boolean(solved) || localSolved

  function checkChordSolve(nextA: number, nextB: number, nextP: number) {
    const ab = normDeg(nextB - nextA)
    const ap = normDeg(nextP - nextA)
    const cDeg = ap > ab ? ab : 360 - ab
    if (Math.abs(cDeg - 180) <= 3) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function pointerToAngle(e: ReactPointerEvent<SVGSVGElement>): number | null {
    const svg = svgRef.current
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return normDeg((Math.atan2(CY - p.y, p.x - CX) * 180) / Math.PI)
  }

  function minAngularGap(d1: number, d2: number): number {
    const diff = Math.abs(normDeg(d1 - d2))
    return Math.min(diff, 360 - diff)
  }

  function handlePointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!drag) return
    const deg = pointerToAngle(e)
    if (deg === null) return

    if (mode === 'inscribed') {
      if (drag === 'P') {
        if (minAngularGap(deg, angA) < 12 || minAngularGap(deg, angB) < 12) return
        setAngP(deg)
        checkChordSolve(angA, angB, deg)
      } else if (drag === 'A') {
        if (minAngularGap(deg, angB) < 24 || minAngularGap(deg, angP) < 12) return
        setAngA(deg)
        checkChordSolve(deg, angB, angP)
      } else if (drag === 'B') {
        if (minAngularGap(deg, angA) < 24 || minAngularGap(deg, angP) < 12) return
        setAngB(deg)
        checkChordSolve(angA, deg, angP)
      }
    } else if (mode === 'semicircle' && drag === 'P') {
      // Keep P on upper semicircle (12°..168°)
      const clamped = deg > 270 ? 12 : deg > 168 ? 168 : Math.max(12, deg)
      setSemiP(clamped)
    } else if (mode === 'cyclic') {
      const idx = drag === 'CA' ? 0 : drag === 'CB' ? 1 : drag === 'CC' ? 2 : 3
      const prevAng = cyc[(idx + 3) % 4]
      const nextAng = cyc[(idx + 1) % 4]
      const spanTotal = normDeg(nextAng - prevAng)
      const rel = normDeg(deg - prevAng)
      if (rel > 18 && rel < spanTotal - 18) {
        setCyc((old) => {
          const copy: [number, number, number, number] = [...old]
          copy[idx] = deg
          return copy
        })
      }
    }
  }

  function setCentralSlider(val: number) {
    // Symmetrically position A and B around bottom (270°) so major arc stays on top
    const half = val / 2
    const nextA = normDeg(270 - half)
    const nextB = normDeg(270 + half)
    const nextP = angP > 175 && angP < 365 ? 75 : angP
    setAngA(nextA)
    setAngB(nextB)
    if (nextP !== angP) setAngP(nextP)
    checkChordSolve(nextA, nextB, nextP)
  }

  // Cyclic quadrilateral points & angles
  const cPts = cyc.map((d) => ptOnCircle(d))
  const cDegA = Math.round(angleAt(cPts[0], cPts[3], cPts[1]))
  const cDegB = Math.round(angleAt(cPts[1], cPts[0], cPts[2]))
  const cDegC = 180 - cDegA
  const cDegD = 180 - cDegB

  // Central sector path in SVG
  const centralSectorPath = (() => {
    const rSec = 36
    const s = ptOnCircle(arcStart, rSec)
    const e = ptOnCircle(arcStart + centralDeg, rSec)
    const large = centralDeg > 180 ? 1 : 0
    return `M ${CX} ${CY} L ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${rSec} ${rSec} 0 ${large} 0 ${e.x.toFixed(1)} ${e.y.toFixed(1)} Z`
  })()
  const centralLabelPos = ptOnCircle(arcStart + centralDeg / 2, 56)
  const inscribedSec = smallSector(ptP, ptA, ptB, 30)

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg
          ref={svgRef}
          viewBox="0 0 560 396"
          role="img"
          aria-label="বৃত্তের উপপাদ্য পরীক্ষাগার"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
        >
          {/* Main Circle */}
          <circle cx={CX} cy={CY} r={R} fill="var(--card)" stroke="var(--ink-2)" strokeWidth="2.5" />

          {mode !== 'cyclic' ? (
            <g>
              {/* Highlighted subtended arc AB */}
              <path
                d={circleArcMath(arcStart, centralDeg, R)}
                fill="none"
                stroke="var(--holud)"
                strokeWidth="6"
                strokeLinecap="round"
              />

              {/* Central angle sector at O */}
              <path
                d={centralSectorPath}
                fill="var(--sindoor)"
                fillOpacity="0.3"
                stroke="var(--sindoor)"
                strokeWidth="1.8"
              />

              {/* Inscribed angle sector or right angle square at P */}
              {isDiameter ? (
                <path
                  d={rightAngleMark(ptP, ptA, ptB, 18)}
                  fill="none"
                  stroke="var(--shobuj)"
                  strokeWidth="2.8"
                />
              ) : (
                <path
                  d={inscribedSec.d}
                  fill="var(--neel)"
                  fillOpacity="0.32"
                  stroke="var(--neel)"
                  strokeWidth="1.8"
                />
              )}

              {/* Chord AB */}
              <line
                x1={ptA.x}
                y1={ptA.y}
                x2={ptB.x}
                y2={ptB.y}
                stroke={isDiameter ? 'var(--shobuj)' : 'var(--ink-3)'}
                strokeWidth={isDiameter ? 3 : 2}
                strokeDasharray={isDiameter ? undefined : '5 4'}
              />

              {/* Radii OA, OB */}
              <line x1={CX} y1={CY} x2={ptA.x} y2={ptA.y} stroke="var(--sindoor)" strokeWidth="2.6" />
              <line x1={CX} y1={CY} x2={ptB.x} y2={ptB.y} stroke="var(--sindoor)" strokeWidth="2.6" />

              {/* Chords PA, PB */}
              <line x1={ptP.x} y1={ptP.y} x2={ptA.x} y2={ptA.y} stroke="var(--neel)" strokeWidth="2.8" />
              <line x1={ptP.x} y1={ptP.y} x2={ptB.x} y2={ptB.y} stroke="var(--neel)" strokeWidth="2.8" />

              {/* Center O */}
              <circle cx={CX} cy={CY} r="5.5" fill="var(--ink)" />
              <text
                x={CX - 14}
                y={CY - 8}
                fontSize="14"
                fontWeight="800"
                style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
              >
                O
              </text>

              {/* Angle value labels */}
              <text
                x={centralLabelPos.x}
                y={centralLabelPos.y + 4}
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}
              >
                {bn(Math.round(centralDeg))}°
              </text>
              <text
                x={inscribedSec.lx}
                y={inscribedSec.ly + 4}
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                style={{ fill: isDiameter ? 'var(--shobuj)' : 'var(--neel)', fontFamily: 'var(--f-disp)' }}
              >
                {bn(Math.round(inscribedDeg))}°
              </text>

              {/* Diameter celebration badge */}
              {isDiameter && (
                <g>
                  <rect x="166" y="14" width="228" height="30" rx="15" fill="var(--ok-soft)" stroke="var(--shobuj)" />
                  <text
                    x="280"
                    y="34"
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
                  >
                    ✨ AB এখন ব্যাস! অর্ধবৃত্তস্থ ∠APB = ৯০°
                  </text>
                </g>
              )}

              {/* Draggable Point P */}
              <g
                className="drag"
                transform={`translate(${ptP.x}, ${ptP.y})`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setDrag('P')
                }}
              >
                <circle r="18" fill="var(--neel)" fillOpacity="0.18" />
                <circle r="10" fill="var(--neel)" stroke="var(--card)" strokeWidth="2.5" />
                <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="800" style={{ fill: '#fff' }}>
                  P
                </text>
              </g>

              {/* Points A and B (draggable in inscribed mode) */}
              {([
                { key: 'A' as const, pt: ptA },
                { key: 'B' as const, pt: ptB },
              ]).map(({ key, pt }) => (
                <g
                  key={key}
                  className={mode === 'inscribed' ? 'drag' : undefined}
                  transform={`translate(${pt.x}, ${pt.y})`}
                  onPointerDown={
                    mode === 'inscribed'
                      ? (e) => {
                          e.currentTarget.setPointerCapture(e.pointerId)
                          setDrag(key)
                        }
                      : undefined
                  }
                >
                  {mode === 'inscribed' && <circle r="16" fill="var(--sindoor)" fillOpacity="0.16" />}
                  <circle r="9.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2.5" />
                  <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="800" style={{ fill: '#fff' }}>
                    {key}
                  </text>
                </g>
              ))}

              <text x="280" y="382" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
                {mode === 'semicircle'
                  ? 'P বিন্দুটি অর্ধবৃত্তে যেকোনো জায়গায় টানো—∠APB সবসময় ৯০° থাকবে!'
                  : 'P টেনে ২:১ অনুপাত দেখো, আর A বা B টেনে জ্যা AB-কে ব্যাস বানাও'}
              </text>
            </g>
          ) : (
            <g>
              {/* Cyclic Quadrilateral ABCD */}
              <polygon
                points={cPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="var(--holud)"
                fillOpacity="0.14"
                stroke="var(--ink)"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />

              {/* Sectors for A, B, C, D */}
              {(() => {
                const sA = smallSector(cPts[0], cPts[3], cPts[1], 28)
                const sB = smallSector(cPts[1], cPts[0], cPts[2], 28)
                const sC = smallSector(cPts[2], cPts[1], cPts[3], 28)
                const sD = smallSector(cPts[3], cPts[2], cPts[0], 28)
                return (
                  <>
                    <path d={sA.d} fill="var(--sindoor)" fillOpacity="0.34" stroke="var(--sindoor)" strokeWidth="1.6" />
                    <path d={sC.d} fill="var(--sindoor)" fillOpacity="0.22" stroke="var(--sindoor)" strokeWidth="1.6" />
                    <path d={sB.d} fill="var(--neel)" fillOpacity="0.34" stroke="var(--neel)" strokeWidth="1.6" />
                    <path d={sD.d} fill="var(--neel)" fillOpacity="0.22" stroke="var(--neel)" strokeWidth="1.6" />

                    <text x={sA.lx} y={sA.ly + 4} textAnchor="middle" fontSize="13" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                      {bn(cDegA)}°
                    </text>
                    <text x={sC.lx} y={sC.ly + 4} textAnchor="middle" fontSize="13" fontWeight="800" style={{ fill: 'var(--sindoor)' }}>
                      {bn(cDegC)}°
                    </text>
                    <text x={sB.lx} y={sB.ly + 4} textAnchor="middle" fontSize="13" fontWeight="800" style={{ fill: 'var(--neel)' }}>
                      {bn(cDegB)}°
                    </text>
                    <text x={sD.lx} y={sD.ly + 4} textAnchor="middle" fontSize="13" fontWeight="800" style={{ fill: 'var(--neel)' }}>
                      {bn(cDegD)}°
                    </text>
                  </>
                )
              })()}

              {/* Center dot */}
              <circle cx={CX} cy={CY} r="4" fill="var(--ink-3)" />

              {/* Draggable vertices A, B, C, D */}
              {(['CA', 'CB', 'CC', 'CD'] as const).map((h, i) => {
                const pt = cPts[i]
                const lbl = ['A', 'B', 'C', 'D'][i]
                const col = i % 2 === 0 ? 'var(--sindoor)' : 'var(--neel)'
                return (
                  <g
                    key={h}
                    className="drag"
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId)
                      setDrag(h)
                    }}
                  >
                    <circle r="16" fill={col} fillOpacity="0.16" />
                    <circle r="9.5" fill={col} stroke="var(--card)" strokeWidth="2.5" />
                    <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="800" style={{ fill: '#fff' }}>
                      {lbl}
                    </text>
                  </g>
                )
              })}

              <text x="280" y="382" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
                A, B, C, D যেকোনো বিন্দু পরিধি বরাবর টানো—বিপরীত কোণের যোগফল সবসময় ১৮০°!
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${mode === 'inscribed' ? 'on' : ''}`}
            onClick={() => setMode('inscribed')}
          >
            কেন্দ্রস্থ ও বৃত্তস্থ
          </button>
          <button
            type="button"
            className={`chip ${mode === 'semicircle' ? 'on' : ''}`}
            onClick={() => setMode('semicircle')}
          >
            অর্ধবৃত্তস্থ কোণ (৯০°)
          </button>
          <button
            type="button"
            className={`chip ${mode === 'cyclic' ? 'on' : ''}`}
            onClick={() => setMode('cyclic')}
          >
            বৃত্তস্থ চতুর্ভুজ
          </button>
        </div>

        {mode === 'inscribed' && (
          <div className="ctrl">
            <label htmlFor="lab08-central">
              <span>জ্যা AB-এর কেন্দ্রস্থ কোণ (∠AOB)</span>
              <output>{bn(Math.round(centralDeg))}°</output>
            </label>
            <input
              id="lab08-central"
              type="range"
              min={50}
              max={180}
              step={1}
              value={Math.max(50, Math.min(180, Math.round(centralDeg)))}
              onChange={(e) => setCentralSlider(Number(e.target.value))}
            />
          </div>
        )}

        {mode !== 'cyclic' ? (
          <div className="readout">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--sindoor)', fontWeight: 600 }}>কেন্দ্রস্থ কোণ ∠AOB</span>
              <b style={{ color: 'var(--sindoor)' }}>{bn(centralDeg.toFixed(1))}°</b>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ color: 'var(--neel)', fontWeight: 600 }}>বৃত্তস্থ কোণ ∠APB</span>
              <b style={{ color: isDiameter ? 'var(--shobuj)' : 'var(--neel)' }}>
                {bn(inscribedDeg.toFixed(1))}°
              </b>
            </div>
            <div className="small muted" style={{ marginTop: 8, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
              অনুপাত: ∠AOB : ∠APB = <b>২ : ১</b> (সর্বদা ∠APB = ½ ∠AOB)
            </div>
          </div>
        ) : (
          <div className="readout">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--sindoor)', fontWeight: 600 }}>∠A + ∠C</span>
              <b style={{ color: 'var(--sindoor)' }}>
                {bn(cDegA)}° + {bn(cDegC)}° = ১৮০°
              </b>
            </div>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ color: 'var(--neel)', fontWeight: 600 }}>∠B + ∠D</span>
              <b style={{ color: 'var(--neel)' }}>
                {bn(cDegB)}° + {bn(cDegD)}° = ১৮০°
              </b>
            </div>
            <div className="small muted" style={{ marginTop: 8 }}>
              বৃত্তে অন্তর্লিখিত চতুর্ভুজের বিপরীত কোণদ্বয় সর্বদা সম্পূরক (১৮০°)!
            </div>
          </div>
        )}

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? 'অসাধারণ! AB ব্যাস হওয়ায় কেন্দ্রস্থ ∠AOB = ১৮০° এবং অর্ধবৃত্তস্থ ∠APB ঠিক ৯০° হয়েছে!'
              : '“কেন্দ্রস্থ ও বৃত্তস্থ” মোডে A বা B বিন্দু টেনে (বা স্লাইডার ঘুরিয়ে) জ্যা AB-কে ব্যাস বানাও (∠AOB = ১৮০° ± ৩°) আর দেখো ∠APB = ৯০° হচ্ছে!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>বৃত্তের মূল সূত্র:</b> একই চাপের ওপর দণ্ডায়মান কেন্দ্রস্থ কোণ বৃত্তস্থ কোণের দ্বিগুণ।
          চাপটি অর্ধবৃত্ত হলে কেন্দ্রস্থ কোণ ১৮০°, তাই অর্ধবৃত্তস্থ কোণ ৯০° (এক সমকোণ)!
        </div>
      </div>
    </div>
  )
}
