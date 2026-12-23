import { useEffect, useMemo, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

interface SpiralTri {
  n: number
  prevX: number
  prevY: number
  x: number
  y: number
  angle: number
  prevAngle: number
}

const MAX_N = 16
const CX = 280
const CY = 158
const UNIT = 44

const TRI_FILLS = [
  'var(--holud)',
  'var(--shobuj)',
  'var(--neel)',
  'var(--golapi)',
  'var(--sindoor)',
] as const

function isPerfectSquare(n: number): boolean {
  const r = Math.round(Math.sqrt(n))
  return r * r === n
}

function buildSpiral(maxN: number): SpiralTri[] {
  const tris: SpiralTri[] = []
  let prevX = CX + UNIT
  let prevY = CY
  let prevAngle = 0

  for (let n = 2; n <= maxN; n++) {
    const stepAngle = Math.atan2(1, Math.sqrt(n - 1))
    const angle = prevAngle + stepAngle
    const hyp = Math.sqrt(n) * UNIT
    const x = CX + hyp * Math.cos(angle)
    const y = CY - hyp * Math.sin(angle)
    tris.push({ n, prevX, prevY, x, y, angle, prevAngle })
    prevX = x
    prevY = y
    prevAngle = angle
  }
  return tris
}

export default function Lab01({ onSolve, solved }: LabProps) {
  const [n, setN] = useState(2)
  const [showAll, setShowAll] = useState(true)
  const [choice, setChoice] = useState<'rational' | 'irrational' | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [localSolved, setLocalSolved] = useState(false)
  const firedRef = useRef(Boolean(solved))

  const allTris = useMemo(() => buildSpiral(MAX_N), [])
  const visibleTris = useMemo(() => allTris.slice(0, n - 1), [allTris, n])
  const active = allTris[n - 2]

  const rootVal = Math.sqrt(n)
  const rational = isPerfectSquare(n)

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  function handleClassify(pick: 'rational' | 'irrational') {
    setChoice(pick)
    if (n !== 5) {
      setFeedback(`আগে স্লাইডার বা বোতাম দিয়ে √৫ তৈরি করো (এখন √${bn(n)} আছে)!`)
      return
    }
    if (pick === 'irrational') {
      setFeedback('দারুণ! √৫ একটি অমূলদ সংখ্যা, কারণ ৫ পূর্ণবর্গ নয়।')
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    } else {
      setFeedback('ভেবে দেখো! √৫-কে কি দুটি পূর্ণসংখ্যার ভগ্নাংশ p/q আকারে লেখা যায়? আবার চেষ্টা করো।')
    }
  }

  // Right-angle marker at active.prev vertex
  const rightAnglePath = useMemo(() => {
    const ux = (CX - active.prevX) / (Math.sqrt(active.n - 1) * UNIT)
    const uy = (CY - active.prevY) / (Math.sqrt(active.n - 1) * UNIT)
    const vx = (active.x - active.prevX) / UNIT
    const vy = (active.y - active.prevY) / UNIT
    const s = 9
    const p1x = active.prevX + ux * s
    const p1y = active.prevY + uy * s
    const p2x = p1x + vx * s
    const p2y = p1y + vy * s
    const p3x = active.prevX + vx * s
    const p3y = active.prevY + vy * s
    return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)}`
  }, [active])

  // Number line mapping: value in [0, 4.3] -> x in [55, 545]
  const lineY = 368
  const xMin = 55
  const xMax = 545
  const maxVal = 4.3
  const mapX = (v: number) => xMin + (v / maxVal) * (xMax - xMin)
  const activeLineX = mapX(rootVal)

  // Midpoints for active triangle labels
  const hypMidX = (CX + active.x) / 2
  const hypMidY = (CY + active.y) / 2
  const legMidX = (active.prevX + active.x) / 2
  const legMidY = (active.prevY + active.y) / 2

  const isDone = Boolean(solved) || localSolved

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 600 430" role="img" aria-label="থিওডোরাসের বর্গমূল সর্পিল এবং সংখ্যারেখা">
          <defs>
            <marker id="nl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-2)" />
            </marker>
          </defs>

          {/* Top title badge */}
          <text
            x="20"
            y="26"
            fontSize="14"
            fontWeight="700"
            style={{ fill: 'var(--ink-2)', fontFamily: 'var(--f-disp)' }}
          >
            থিওডোরাসের বর্গমূল সর্পিল (প্রতিটি নতুন লম্ব = ১ একক)
          </text>

          {/* Compass radius circle for active √n */}
          <circle
            cx={CX}
            cy={CY}
            r={rootVal * UNIT}
            fill="none"
            stroke="var(--sindoor)"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />

          {/* Spiral triangles */}
          {visibleTris.map((t) => {
            const isActive = t.n === n
            if (!showAll && !isActive) return null
            const fillColor = TRI_FILLS[(t.n - 2) % TRI_FILLS.length]
            return (
              <g
                key={t.n}
                onClick={() => {
                  setN(t.n)
                  setFeedback(null)
                }}
                style={{ cursor: 'pointer' }}
              >
                <polygon
                  points={`${CX},${CY} ${t.prevX.toFixed(1)},${t.prevY.toFixed(1)} ${t.x.toFixed(1)},${t.y.toFixed(1)}`}
                  fill={fillColor}
                  fillOpacity={isActive ? 0.28 : 0.14}
                  stroke={isActive ? 'var(--sindoor)' : 'var(--line)'}
                  strokeWidth={isActive ? 2.2 : 1.2}
                />
                {t.n <= 12 && !isActive && (
                  <text
                    x={(t.x * 1.07 - CX * 0.07).toFixed(1)}
                    y={(t.y * 1.07 - CY * 0.07 + 4).toFixed(1)}
                    textAnchor="middle"
                    fontSize="11"
                    style={{ fill: 'var(--ink-3)' }}
                  >
                    √{bn(t.n)}
                  </text>
                )}
              </g>
            )
          })}

          {/* Initial base unit segment of length 1 */}
          <line x1={CX} y1={CY} x2={CX + UNIT} y2={CY} stroke="var(--ink-2)" strokeWidth="2" />
          <text
            x={CX + UNIT / 2}
            y={CY + 16}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            style={{ fill: 'var(--ink-2)' }}
          >
            ১
          </text>

          {/* Active triangle highlighted sides */}
          <line
            x1={CX}
            y1={CY}
            x2={active.prevX}
            y2={active.prevY}
            stroke="var(--neel)"
            strokeWidth="2.5"
          />
          <line
            x1={active.prevX}
            y1={active.prevY}
            x2={active.x}
            y2={active.y}
            stroke="var(--shobuj)"
            strokeWidth="3"
          />
          <line
            x1={CX}
            y1={CY}
            x2={active.x}
            y2={active.y}
            stroke="var(--sindoor)"
            strokeWidth="3.5"
          />

          {/* Right angle symbol */}
          <path d={rightAnglePath} fill="none" stroke="var(--shobuj)" strokeWidth="2" />

          {/* Origin and active vertices */}
          <circle cx={CX} cy={CY} r="4.5" fill="var(--ink)" />
          <circle cx={active.prevX} cy={active.prevY} r="4" fill="var(--neel)" />
          <circle cx={active.x} cy={active.y} r="6" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2" />

          {/* Active labels with pill backgrounds */}
          <g transform={`translate(${legMidX.toFixed(1)}, ${legMidY.toFixed(1)})`}>
            <rect x="-11" y="-10" width="22" height="19" rx="9" fill="var(--shobuj)" />
            <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: '#fff' }}>
              ১
            </text>
          </g>

          <g transform={`translate(${hypMidX.toFixed(1)}, ${hypMidY.toFixed(1)})`}>
            <rect x="-24" y="-12" width="48" height="22" rx="11" fill="var(--sindoor)" />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
            >
              √{bn(n)}
            </text>
          </g>

          {/* Dashed drop guide from spiral down to number line */}
          <path
            d={`M ${active.x.toFixed(1)} ${active.y.toFixed(1)} Q ${((active.x + activeLineX) / 2).toFixed(1)} 318 ${activeLineX.toFixed(1)} ${lineY - 8}`}
            fill="none"
            stroke="var(--sindoor)"
            strokeWidth="1.8"
            strokeDasharray="4 4"
            strokeOpacity="0.65"
          />

          {/* Divider label for Number Line */}
          <line x1="20" y1="322" x2="580" y2="322" stroke="var(--line)" strokeWidth="1" />
          <text
            x="20"
            y="342"
            fontSize="13"
            fontWeight="700"
            style={{ fill: 'var(--ink-2)', fontFamily: 'var(--f-disp)' }}
          >
            সংখ্যারেখায় অবস্থান:
          </text>

          {/* Number Line Axis */}
          <line
            x1={xMin - 15}
            y1={lineY}
            x2={xMax + 15}
            y2={lineY}
            stroke="var(--ink-2)"
            strokeWidth="2.5"
            markerEnd="url(#nl-arrow)"
          />

          {/* Integer and half ticks */}
          {[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((v) => {
            const tx = mapX(v)
            const isInt = Number.isInteger(v)
            return (
              <g key={v}>
                <line
                  x1={tx}
                  y1={lineY - (isInt ? 8 : 4)}
                  x2={tx}
                  y2={lineY + (isInt ? 8 : 4)}
                  stroke="var(--ink-2)"
                  strokeWidth={isInt ? 2 : 1.2}
                />
                {isInt && (
                  <text
                    x={tx}
                    y={lineY + 25}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    style={{ fill: 'var(--ink)' }}
                  >
                    {bn(v)}
                  </text>
                )}
              </g>
            )
          })}

          {/* Earlier spiral roots plotted softly on number line */}
          {visibleTris.map((t) => {
            if (t.n === n) return null
            const px = mapX(Math.sqrt(t.n))
            return (
              <circle
                key={`nl-${t.n}`}
                cx={px}
                cy={lineY}
                r="4"
                fill={isPerfectSquare(t.n) ? 'var(--shobuj)' : 'var(--neel)'}
                fillOpacity="0.45"
                onClick={() => {
                  setN(t.n)
                  setFeedback(null)
                }}
                style={{ cursor: 'pointer' }}
              />
            )
          })}

          {/* Active root marker on number line */}
          <g transform={`translate(${activeLineX.toFixed(1)}, ${lineY})`}>
            <circle r="8" fill={rational ? 'var(--shobuj)' : 'var(--sindoor)'} stroke="var(--card)" strokeWidth="2.5" />
            <rect
              x="-30"
              y="-36"
              width="60"
              height="22"
              rx="11"
              fill={rational ? 'var(--shobuj)' : 'var(--sindoor)'}
            />
            <text
              x="0"
              y="-21"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
            >
              √{bn(n)}
            </text>
            <text
              x="0"
              y="44"
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              style={{ fill: rational ? 'var(--shobuj)' : 'var(--sindoor)' }}
            >
              {rational ? `= ${bn(Math.round(rootVal))} (মূলদ)` : `≈ ${bn(rootVal.toFixed(4))}...`}
            </text>
          </g>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="ctrl">
          <label htmlFor="lab01-n">
            <span>সর্পিলের ধাপ (√n)</span>
            <output>√{bn(n)}</output>
          </label>
          <input
            id="lab01-n"
            type="range"
            min={2}
            max={MAX_N}
            step={1}
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value))
              setFeedback(null)
            }}
          />
          <div className="row">
            <button
              type="button"
              className="btn sm soft"
              disabled={n <= 2}
              onClick={() => {
                setN((v) => Math.max(2, v - 1))
                setFeedback(null)
              }}
            >
              −১ ধাপ
            </button>
            <button
              type="button"
              className="btn sm primary"
              disabled={n >= MAX_N}
              onClick={() => {
                setN((v) => Math.min(MAX_N, v + 1))
                setFeedback(null)
              }}
            >
              +১ ধাপ
            </button>
            <button
              type="button"
              className={`chip ${showAll ? 'on' : ''}`}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'সব ত্রিভুজ চালু' : 'শুধু শেষ ত্রিভুজ'}
            </button>
          </div>
        </div>

        <div className="row">
          {[2, 3, 4, 5, 9, 16].map((k) => (
            <button
              key={k}
              type="button"
              className={`chip ${n === k ? 'on' : ''}`}
              onClick={() => {
                setN(k)
                setFeedback(null)
              }}
            >
              √{bn(k)}
            </button>
          ))}
        </div>

        <div className="readout">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <span className="big">
              √{bn(n)} {rational ? `= ${bn(Math.round(rootVal))}` : `≈ ${bn(rootVal.toFixed(6))}…`}
            </span>
            <span
              className="chip"
              style={{
                background: rational ? 'var(--shobuj-soft)' : 'var(--golapi-soft)',
                color: rational ? 'var(--shobuj)' : 'var(--golapi)',
              }}
            >
              {rational ? 'মূলদ সংখ্যা' : 'অমূলদ সংখ্যা'}
            </span>
          </div>
          <div className="small muted">
            পিথাগোরাসের ধাপ: (√{bn(n - 1)})² + ১² = {bn(n - 1)} + ১ = {bn(n)} ⇒ অতিভুজ = √{bn(n)}
          </div>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 10 }}>
            {isDone
              ? 'অসাধারণ! তুমি সর্পিলে √৫ তৈরি করে সঠিকভাবে একে অমূলদ সংখ্যা হিসেবে চিহ্নিত করেছ।'
              : 'সর্পিলে ধাপ বাড়িয়ে √৫ তৈরি করো, তারপর নিচে থেকে √৫ মূলদ না অমূলদ তা বেছে নাও!'}
          </p>
          <div className="row">
            <button
              type="button"
              className={`btn sm ${choice === 'rational' ? 'primary' : 'soft'}`}
              onClick={() => handleClassify('rational')}
            >
              মূলদ সংখ্যা
            </button>
            <button
              type="button"
              className={`btn sm ${choice === 'irrational' && isDone ? 'green' : choice === 'irrational' ? 'primary' : 'soft'}`}
              onClick={() => handleClassify('irrational')}
            >
              অমূলদ সংখ্যা
            </button>
          </div>
          {feedback && (
            <div className="small" style={{ marginTop: 8, fontWeight: 600 }}>
              {feedback}
            </div>
          )}
        </div>

        <div className="lab-note">
          💡 <b>মজার তথ্য:</b> পূর্ণবর্গ নয় এমন যেকোনো স্বাভাবিক সংখ্যার বর্গমূল (যেমন √২, √৩, √৫) অমূলদ হলেও
          জ্যামিতিক উপায়ে সংখ্যারেখায় এর একদম নিখুঁত অবস্থান দেখানো যায়!
        </div>
      </div>
    </div>
  )
}
