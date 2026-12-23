import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

function fmtNum(n: number, digits = 2): string {
  const clean = Math.abs(n) < 1e-9 ? 0 : Number(n.toFixed(digits))
  return bn(clean).replace('-', '−')
}

function formatLinearEq(a: number, b: number, c: number): string {
  const parts: string[] = []
  if (a !== 0) {
    parts.push(a === 1 ? 'x' : a === -1 ? '−x' : `${bn(a).replace('-', '−')}x`)
  }
  if (b !== 0) {
    if (parts.length === 0) {
      parts.push(b === 1 ? 'y' : b === -1 ? '−y' : `${bn(b).replace('-', '−')}y`)
    } else {
      const sign = b > 0 ? ' + ' : ' − '
      const absB = Math.abs(b)
      parts.push(`${sign}${absB === 1 ? 'y' : `${bn(absB)}y`}`)
    }
  }
  if (parts.length === 0) parts.push('০')
  return `${parts.join('')} = ${bn(c).replace('-', '−')}`
}

function clipLineToBox(
  a: number,
  b: number,
  c: number,
  minV: number,
  maxV: number
): [{ x: number; y: number }, { x: number; y: number }] | null {
  if (a === 0 && b === 0) return null
  const pts: { x: number; y: number }[] = []
  const eps = 1e-7

  if (b !== 0) {
    const yAtMinX = (c - a * minV) / b
    if (yAtMinX >= minV - eps && yAtMinX <= maxV + eps) pts.push({ x: minV, y: yAtMinX })
    const yAtMaxX = (c - a * maxV) / b
    if (yAtMaxX >= minV - eps && yAtMaxX <= maxV + eps) pts.push({ x: maxV, y: yAtMaxX })
  }
  if (a !== 0) {
    const xAtMinY = (c - b * minV) / a
    if (xAtMinY >= minV - eps && xAtMinY <= maxV + eps) pts.push({ x: xAtMinY, y: minV })
    const xAtMaxY = (c - b * maxV) / a
    if (xAtMaxY >= minV - eps && xAtMaxY <= maxV + eps) pts.push({ x: xAtMaxY, y: maxV })
  }

  // Deduplicate near-identical corner hits
  const uniq: { x: number; y: number }[] = []
  for (const p of pts) {
    if (!uniq.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-4)) {
      uniq.push(p)
    }
  }
  if (uniq.length < 2) return null
  return [uniq[0], uniq[1]]
}

function ratioLabel(num: number, den: number): string {
  if (den === 0) return num === 0 ? '০/০' : 'অসংজ্ঞায়িত'
  return `${bn(num).replace('-', '−')}/${bn(den).replace('-', '−')} (${fmtNum(num / den, 2)})`
}

export default function Lab12({ onSolve, solved }: LabProps) {
  // Default: Line 1 passes through (2,3) -> x + y = 5; Line 2 is x - y = 1 (intersects at (3,2))
  const [a1, setA1] = useState(1)
  const [b1, setB1] = useState(1)
  const [c1, setC1] = useState(5)

  const [a2, setA2] = useState(1)
  const [b2, setB2] = useState(-1)
  const [c2, setC2] = useState(1)

  const det = a1 * b2 - a2 * b1
  const detX = c1 * b2 - c2 * b1
  const detY = a1 * c2 - a2 * c1

  const line1Valid = a1 !== 0 || b1 !== 0
  const line2Valid = a2 !== 0 || b2 !== 0

  let status: 'unique' | 'parallel' | 'coincident' | 'invalid' = 'unique'
  let ix = 0
  let iy = 0

  if (!line1Valid || !line2Valid) {
    status = 'invalid'
  } else if (det !== 0) {
    status = 'unique'
    ix = detX / det
    iy = detY / det
  } else if (detX === 0 && detY === 0) {
    status = 'coincident'
  } else {
    status = 'parallel'
  }

  const isChallengeMet = status === 'unique' && Math.abs(ix - 2) < 1e-6 && Math.abs(iy - 3) < 1e-6
  const fired = useRef(false)

  useEffect(() => {
    if (solved) fired.current = true
  }, [solved])

  useEffect(() => {
    if (isChallengeMet && !solved && !fired.current) {
      fired.current = true
      onSolve?.()
    }
  }, [isChallengeMet, solved, onSolve])

  const done = Boolean(solved) || isChallengeMet

  // SVG coordinate transform for [-6, 6] x [-6, 6]
  const size = 420
  const pad = 34
  const span = size - pad * 2
  const toSvgX = (x: number) => pad + ((x + 6) / 12) * span
  const toSvgY = (y: number) => pad + ((6 - y) / 12) * span

  const seg1 = clipLineToBox(a1, b1, c1, -6, 6)
  const seg2 = clipLineToBox(a2, b2, c2, -6, 6)
  const inBounds = status === 'unique' && ix >= -6 && ix <= 6 && iy >= -6 && iy <= 6

  const ticks = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="দুই চলকবিশিষ্ট সরল সহসমীকরণের লেখচিত্র">
          <rect x={pad} y={pad} width={span} height={span} fill="var(--card)" rx="8" />

          {/* Grid lines */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={toSvgX(t)}
                y1={pad}
                x2={toSvgX(t)}
                y2={size - pad}
                stroke={t === 0 ? 'var(--ink-2)' : 'var(--line)'}
                strokeWidth={t === 0 ? 2 : 1}
              />
              <line
                x1={pad}
                y1={toSvgY(t)}
                x2={size - pad}
                y2={toSvgY(t)}
                stroke={t === 0 ? 'var(--ink-2)' : 'var(--line)'}
                strokeWidth={t === 0 ? 2 : 1}
              />
              {t !== 0 && t % 2 === 0 && (
                <>
                  <text x={toSvgX(t)} y={toSvgY(0) + 15} textAnchor="middle" fontSize="11" fill="var(--ink-2)">
                    {bn(t).replace('-', '−')}
                  </text>
                  <text x={toSvgX(0) - 9} y={toSvgY(t) + 4} textAnchor="end" fontSize="11" fill="var(--ink-2)">
                    {bn(t).replace('-', '−')}
                  </text>
                </>
              )}
            </g>
          ))}

          {/* Axis labels */}
          <text x={size - pad + 10} y={toSvgY(0) + 4} fontSize="13" fontWeight="700" fill="var(--ink)">
            X
          </text>
          <text x={toSvgX(0)} y={pad - 10} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">
            Y
          </text>

          {/* Target marker at (2, 3) */}
          <g>
            <circle
              cx={toSvgX(2)}
              cy={toSvgY(3)}
              r="11"
              fill="var(--holud)"
              opacity="0.22"
              stroke="var(--holud)"
              strokeWidth="1.8"
              strokeDasharray="3 3"
            />
            <text
              x={toSvgX(2) + 14}
              y={toSvgY(3) - 10}
              fontSize="11"
              fontWeight="700"
              fill="var(--ink-2)"
            >
              লক্ষ্য (২, ৩)
            </text>
          </g>

          {/* Line 1 (Sindoor) */}
          {seg1 && (
            <line
              x1={toSvgX(seg1[0].x)}
              y1={toSvgY(seg1[0].y)}
              x2={toSvgX(seg1[1].x)}
              y2={toSvgY(seg1[1].y)}
              stroke="var(--sindoor)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* Line 2 (Neel) */}
          {seg2 && (
            <line
              x1={toSvgX(seg2[0].x)}
              y1={toSvgY(seg2[0].y)}
              x2={toSvgX(seg2[1].x)}
              y2={toSvgY(seg2[1].y)}
              stroke="var(--neel)"
              strokeWidth="3.5"
              strokeDasharray={status === 'coincident' ? '9 6' : undefined}
              strokeLinecap="round"
            />
          )}

          {/* Intersection Point */}
          {inBounds && (
            <g>
              <line
                x1={toSvgX(ix)}
                y1={toSvgY(iy)}
                x2={toSvgX(ix)}
                y2={toSvgY(0)}
                stroke="var(--shobuj)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <line
                x1={toSvgX(ix)}
                y1={toSvgY(iy)}
                x2={toSvgX(0)}
                y2={toSvgY(iy)}
                stroke="var(--shobuj)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <circle cx={toSvgX(ix)} cy={toSvgY(iy)} r="10" fill="var(--shobuj)" opacity="0.25" />
              <circle
                cx={toSvgX(ix)}
                cy={toSvgY(iy)}
                r="5.5"
                fill="var(--shobuj)"
                stroke="var(--card)"
                strokeWidth="2"
              />
              <rect
                x={Math.min(size - pad - 88, Math.max(pad + 4, toSvgX(ix) + 8))}
                y={Math.max(pad + 4, toSvgY(iy) + 8)}
                width="84"
                height="24"
                rx="7"
                fill="var(--shobuj)"
              />
              <text
                x={Math.min(size - pad - 88, Math.max(pad + 4, toSvgX(ix) + 8)) + 42}
                y={Math.max(pad + 4, toSvgY(iy) + 8) + 16}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#fff"
              >
                ({fmtNum(ix, 1)}, {fmtNum(iy, 1)})
              </text>
            </g>
          )}

          {/* Legend pills */}
          <g transform={`translate(${pad}, ${size - 24})`}>
            <circle cx="8" cy="6" r="5" fill="var(--sindoor)" />
            <text x="18" y="10" fontSize="12" fontWeight="700" fill="var(--sindoor)">
              ১: {formatLinearEq(a1, b1, c1)}
            </text>
            <circle cx="195" cy="6" r="5" fill="var(--neel)" />
            <text x="205" y="10" fontSize="12" fontWeight="700" fill="var(--neel)">
              ২: {formatLinearEq(a2, b2, c2)}
            </text>
          </g>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA1(1)
              setB1(1)
              setC1(5)
              setA2(1)
              setB2(-1)
              setC2(1)
            }}
          >
            অনন্য সমাধান
          </button>
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA1(1)
              setB1(2)
              setC1(4)
              setA2(2)
              setB2(4)
              setC2(-4)
            }}
          >
            সমান্তরাল — সমাধান নেই
          </button>
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA1(1)
              setB1(-1)
              setC1(2)
              setA2(2)
              setB2(-2)
              setC2(4)
            }}
          >
            অভিন্ন — অসংখ্য সমাধান
          </button>
        </div>

        <div className="readout" style={{ borderLeft: '4px solid var(--sindoor)' }}>
          <div className="small" style={{ color: 'var(--sindoor)', fontWeight: 700, marginBottom: 6 }}>
            রেখা ১: {formatLinearEq(a1, b1, c1)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div className="ctrl">
              <label htmlFor="l12-a1">
                <span>a₁</span>
                <output>{bn(a1).replace('-', '−')}</output>
              </label>
              <input id="l12-a1" type="range" min={-4} max={4} value={a1} onChange={(e) => setA1(Number(e.target.value))} />
            </div>
            <div className="ctrl">
              <label htmlFor="l12-b1">
                <span>b₁</span>
                <output>{bn(b1).replace('-', '−')}</output>
              </label>
              <input id="l12-b1" type="range" min={-4} max={4} value={b1} onChange={(e) => setB1(Number(e.target.value))} />
            </div>
            <div className="ctrl">
              <label htmlFor="l12-c1">
                <span>c₁</span>
                <output>{bn(c1).replace('-', '−')}</output>
              </label>
              <input id="l12-c1" type="range" min={-10} max={10} value={c1} onChange={(e) => setC1(Number(e.target.value))} />
            </div>
          </div>
        </div>

        <div className="readout" style={{ borderLeft: '4px solid var(--neel)' }}>
          <div className="small" style={{ color: 'var(--neel)', fontWeight: 700, marginBottom: 6 }}>
            রেখা ২: {formatLinearEq(a2, b2, c2)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div className="ctrl">
              <label htmlFor="l12-a2">
                <span>a₂</span>
                <output>{bn(a2).replace('-', '−')}</output>
              </label>
              <input id="l12-a2" type="range" min={-4} max={4} value={a2} onChange={(e) => setA2(Number(e.target.value))} />
            </div>
            <div className="ctrl">
              <label htmlFor="l12-b2">
                <span>b₂</span>
                <output>{bn(b2).replace('-', '−')}</output>
              </label>
              <input id="l12-b2" type="range" min={-4} max={4} value={b2} onChange={(e) => setB2(Number(e.target.value))} />
            </div>
            <div className="ctrl">
              <label htmlFor="l12-c2">
                <span>c₂</span>
                <output>{bn(c2).replace('-', '−')}</output>
              </label>
              <input id="l12-c2" type="range" min={-10} max={10} value={c2} onChange={(e) => setC2(Number(e.target.value))} />
            </div>
          </div>
        </div>

        <div className="readout">
          <div className="small muted">সহগ অনুপাত পরীক্ষা (a₁/a₂, b₁/b₂, c₁/c₂)</div>
          <div className="small" style={{ marginTop: 4, display: 'grid', gap: 2 }}>
            <div>
              a₁/a₂ = <b>{ratioLabel(a1, a2)}</b> · b₁/b₂ = <b>{ratioLabel(b1, b2)}</b> · c₁/c₂ ={' '}
              <b>{ratioLabel(c1, c2)}</b>
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            {status === 'unique' && (
              <>
                <span className="chip" style={{ background: 'var(--shobuj-soft)', color: 'var(--shobuj)' }}>
                  সমঞ্জস ও অনির্ভরশীল — অনন্য সমাধান
                </span>
                <div className="big" style={{ marginTop: 6, color: 'var(--shobuj)' }}>
                  (x, y) = ({fmtNum(ix, 2)}, {fmtNum(iy, 2)})
                </div>
                {!inBounds && <div className="small muted">ছেদবিন্দু বর্তমান −৬..৬ গ্রিডের বাইরে।</div>}
              </>
            )}
            {status === 'parallel' && (
              <span className="chip" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }}>
                অসমঞ্জস — সমান্তরাল রেখা (কোনো সমাধান নেই)
              </span>
            )}
            {status === 'coincident' && (
              <span className="chip" style={{ background: 'var(--holud-soft)', color: 'var(--ink)' }}>
                সমঞ্জস ও নির্ভরশীল — অভিন্ন রেখা (অসংখ্য সমাধান)
              </span>
            )}
            {status === 'invalid' && (
              <span className="chip">অন্তত একটি সহগ a বা b শূন্য নয় এমন মান দাও।</span>
            )}
          </div>
        </div>

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'একদম ঠিক! দুটি রেখাই (২, ৩) বিন্দুতে ছেদ করেছে, তাই (২, ৩) উভয় সমীকরণের সমাধান।'
              : 'রেখা ২-এর সহগ এমনভাবে পরিবর্তন করো যেন দুটি সরলরেখা ঠিক (২, ৩) বিন্দুতে ছেদ করে! (ইঙ্গিত: x − y সমীকরণে c₂ বদলে দেখো)'}
          </p>
        </div>
      </div>
    </div>
  )
}
