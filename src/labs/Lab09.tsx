import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

interface ExactRow {
  sin: string
  cos: string
  tan: string
  csc: string
  sec: string
  cot: string
}

const EXACT_TABLE: Record<number, ExactRow> = {
  0: { sin: '০', cos: '১', tan: '০', csc: 'অসংজ্ঞায়িত', sec: '১', cot: 'অসংজ্ঞায়িত' },
  30: { sin: '১/২', cos: '√৩/২', tan: '১/√৩', csc: '২', sec: '২/√৩', cot: '√৩' },
  45: { sin: '১/√২', cos: '১/√২', tan: '১', csc: '√২', sec: '√২', cot: '১' },
  60: { sin: '√৩/২', cos: '১/২', tan: '√৩', csc: '২/√৩', sec: '২', cot: '১/√৩' },
  90: { sin: '১', cos: '০', tan: 'অসংজ্ঞায়িত', csc: '১', sec: 'অসংজ্ঞায়িত', cot: '০' },
}

const SNAP_ANGLES = [0, 30, 45, 60, 90] as const

const OX = 78
const OY = 326
const R = 232

export default function Lab09({ onSolve, solved }: LabProps) {
  const [theta, setTheta] = useState(30)
  const [dragging, setDragging] = useState(false)
  const [localSolved, setLocalSolved] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  const rad = (theta * Math.PI) / 180
  const sinV = Math.sin(rad)
  const cosV = Math.cos(rad)
  const sin2 = sinV * sinV
  const cos2 = cosV * cosV
  const tanStr = theta === 90 ? 'অসংজ্ঞায়িত' : bn((sinV / cosV).toFixed(3))
  const exact = EXACT_TABLE[theta] ?? null

  const isMatch45 = theta === 45
  const isDone = Boolean(solved) || localSolved

  function updateTheta(deg: number) {
    setTheta(deg)
    if (deg === 45) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function updateFromPointer(e: ReactPointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    const dx = Math.max(0, p.x - OX)
    const dy = Math.max(0, OY - p.y)
    let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI)
    deg = Math.max(0, Math.min(90, deg))
    // Gentle snap near special angles
    for (const s of SNAP_ANGLES) {
      if (Math.abs(deg - s) <= 1) {
        deg = s
        break
      }
    }
    updateTheta(deg)
  }

  const px = OX + R * cosV
  const py = OY - R * sinV
  const qx = px
  const qy = OY

  // Angle arc at O
  const arcR = 46
  const arcEndX = OX + arcR * cosV
  const arcEndY = OY - arcR * sinV
  const labelAng = rad / 2
  const arcLabelX = OX + (arcR + 18) * Math.cos(labelAng)
  const arcLabelY = OY - (arcR + 18) * Math.sin(labelAng)

  // Pythagorean identity stacked bar geometry on right side
  const barX = 408
  const barTop = 86
  const barH = 220
  const barW = 46
  const sin2H = sin2 * barH
  const cos2H = cos2 * barH

  // Mini side-by-side sin vs cos height bars
  const cmpX1 = 480
  const cmpX2 = 514
  const cmpH = 160
  const cmpBaseY = 306

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg
          ref={svgRef}
          viewBox="0 0 560 400"
          role="img"
          aria-label="ত্রিকোণমিতিক অনুপাত ও একক বৃত্ত পরীক্ষাগার"
          onPointerMove={(e) => {
            if (dragging) updateFromPointer(e)
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          {/* Quarter circle background */}
          <path
            d={`M ${OX} ${OY} L ${OX + R} ${OY} A ${R} ${R} 0 0 0 ${OX} ${OY - R} Z`}
            fill="var(--card)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />

          {/* Axes */}
          <line x1={OX - 14} y1={OY} x2={OX + R + 24} y2={OY} stroke="var(--ink-2)" strokeWidth="2" />
          <line x1={OX} y1={OY + 14} x2={OX} y2={OY - R - 24} stroke="var(--ink-2)" strokeWidth="2" />

          {/* Quarter circle arc */}
          <path
            d={`M ${OX + R} ${OY} A ${R} ${R} 0 0 0 ${OX} ${OY - R}`}
            fill="none"
            stroke="var(--ink-2)"
            strokeWidth="2.4"
          />

          {/* Special angle tick marks along the quarter arc */}
          {SNAP_ANGLES.map((ang) => {
            const aRad = (ang * Math.PI) / 180
            const tx1 = OX + (R - 5) * Math.cos(aRad)
            const ty1 = OY - (R - 5) * Math.sin(aRad)
            const tx2 = OX + (R + 6) * Math.cos(aRad)
            const ty2 = OY - (R + 6) * Math.sin(aRad)
            const lx = OX + (R + 22) * Math.cos(aRad)
            const ly = OY - (R + 22) * Math.sin(aRad)
            const active = theta === ang
            return (
              <g
                key={ang}
                onClick={() => updateTheta(ang)}
                style={{ cursor: 'pointer' }}
              >
                <line
                  x1={tx1}
                  y1={ty1}
                  x2={tx2}
                  y2={ty2}
                  stroke={active ? 'var(--sindoor)' : 'var(--ink-3)'}
                  strokeWidth={active ? 3 : 1.6}
                />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={active ? '800' : '600'}
                  style={{ fill: active ? 'var(--sindoor)' : 'var(--ink-2)' }}
                >
                  {bn(ang)}°
                </text>
              </g>
            )
          })}

          {/* Shaded right triangle OQP */}
          <polygon
            points={`${OX},${OY} ${qx},${qy} ${px},${py}`}
            fill={isMatch45 ? 'var(--shobuj)' : 'var(--holud)'}
            fillOpacity="0.18"
          />

          {/* Angle sector θ at O */}
          {theta > 2 && (
            <path
              d={`M ${OX} ${OY} L ${OX + arcR} ${OY} A ${arcR} ${arcR} 0 0 0 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)} Z`}
              fill="var(--shobuj)"
              fillOpacity="0.3"
              stroke="var(--shobuj)"
              strokeWidth="1.8"
            />
          )}
          {theta >= 8 && (
            <text
              x={arcLabelX}
              y={arcLabelY + 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
            >
              {bn(theta)}°
            </text>
          )}

          {/* Right angle square at Q */}
          {theta >= 6 && theta <= 84 && (
            <path
              d={`M ${qx - 14} ${qy} L ${qx - 14} ${qy - 14} L ${qx} ${qy - 14}`}
              fill="none"
              stroke="var(--ink-2)"
              strokeWidth="2"
            />
          )}

          {/* Base (ভূমি = cos θ) */}
          <line x1={OX} y1={OY} x2={qx} y2={qy} stroke="var(--neel)" strokeWidth="4.5" strokeLinecap="round" />
          {/* Perpendicular (লম্ব = sin θ) */}
          <line x1={qx} y1={qy} x2={px} y2={py} stroke="var(--sindoor)" strokeWidth="4.5" strokeLinecap="round" />
          {/* Hypotenuse (অতিভুজ = ১) */}
          <line x1={OX} y1={OY} x2={px} y2={py} stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" />

          {/* Side labels */}
          {theta < 84 && (
            <text
              x={(OX + qx) / 2}
              y={OY + 22}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              style={{ fill: 'var(--neel)', fontFamily: 'var(--f-disp)' }}
            >
              ভূমি = {bn(cosV.toFixed(2))}
            </text>
          )}
          {theta > 8 && (
            <text
              x={qx + 10}
              y={(qy + py) / 2 + 4}
              fontSize="13"
              fontWeight="700"
              style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}
            >
              লম্ব = {bn(sinV.toFixed(2))}
            </text>
          )}
          <text
            x={(OX + px) / 2 - 14}
            y={(OY + py) / 2 - 10}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            style={{ fill: 'var(--ink)' }}
          >
            অতিভুজ = ১
          </text>

          {/* Vertex labels O & Q */}
          <circle cx={OX} cy={OY} r="4.5" fill="var(--ink)" />
          <text x={OX - 16} y={OY + 16} fontSize="14" fontWeight="800" style={{ fill: 'var(--ink)' }}>
            O
          </text>
          <circle cx={qx} cy={qy} r="4" fill="var(--neel)" />

          {/* Draggable handle P on quarter circle */}
          <g
            className="drag"
            transform={`translate(${px}, ${py})`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setDragging(true)
            }}
          >
            <circle r="18" fill="var(--sindoor)" fillOpacity="0.18" />
            <circle r="9.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2.5" />
            <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="800" style={{ fill: '#fff' }}>
              P
            </text>
          </g>

          {/* Right Panel inside SVG: Visual sin²θ + cos²θ = 1 bar */}
          <g>
            <rect x="386" y="34" width="160" height="316" rx="14" fill="var(--card)" stroke="var(--line)" />
            <text
              x="466"
              y="56"
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
            >
              sin²θ + cos²θ = ১
            </text>
            <text x="466" y="72" textAnchor="middle" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
              মোট উচ্চতা সর্বদা ১!
            </text>

            {/* Stacked identity bar */}
            <rect
              x={barX}
              y={barTop}
              width={barW}
              height={barH}
              rx="8"
              fill="var(--paper-2)"
              stroke="var(--line)"
            />
            {/* Top piece: sin^2 */}
            <rect
              x={barX}
              y={barTop}
              width={barW}
              height={Math.max(0, sin2H)}
              rx="6"
              fill="var(--sindoor)"
              fillOpacity="0.88"
            />
            {/* Bottom piece: cos^2 */}
            <rect
              x={barX}
              y={barTop + sin2H}
              width={barW}
              height={Math.max(0, cos2H)}
              rx="6"
              fill="var(--neel)"
              fillOpacity="0.88"
            />
            {sin2 > 0.14 && (
              <text
                x={barX + barW / 2}
                y={barTop + sin2H / 2 + 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                style={{ fill: '#fff' }}
              >
                {bn(sin2.toFixed(2))}
              </text>
            )}
            {cos2 > 0.14 && (
              <text
                x={barX + barW / 2}
                y={barTop + sin2H + cos2H / 2 + 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                style={{ fill: '#fff' }}
              >
                {bn(cos2.toFixed(2))}
              </text>
            )}
            <text x={barX + barW / 2} y={barTop + barH + 18} textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: 'var(--ink)' }}>
              যোগ = ১.০০
            </text>

            {/* Side-by-side sin vs cos bar comparison */}
            <text x="506" y="136" textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
              তুলনা
            </text>
            <rect
              x={cmpX1}
              y={cmpBaseY - sinV * cmpH}
              width="22"
              height={Math.max(3, sinV * cmpH)}
              rx="5"
              fill="var(--sindoor)"
            />
            <rect
              x={cmpX2}
              y={cmpBaseY - cosV * cmpH}
              width="22"
              height={Math.max(3, cosV * cmpH)}
              rx="5"
              fill="var(--neel)"
            />
            <text x={cmpX1 + 11} y={cmpBaseY + 16} textAnchor="middle" fontSize="10" fontWeight="700" style={{ fill: 'var(--sindoor)' }}>
              sin
            </text>
            <text x={cmpX2 + 11} y={cmpBaseY + 16} textAnchor="middle" fontSize="10" fontWeight="700" style={{ fill: 'var(--neel)' }}>
              cos
            </text>
            {isMatch45 && (
              <text
                x="506"
                y="118"
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                style={{ fill: 'var(--shobuj)' }}
              >
                সমান! ✓
              </text>
            )}
          </g>

          <text x="200" y="385" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
            বৃত্তের চাপের ওপর P বিন্দুটি টেনে বা নিচের বোতামে ক্লিক করে কোণ θ বদলাও
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="ctrl">
          <label htmlFor="lab09-theta">
            <span>সূক্ষ্মকোণ (θ)</span>
            <output>{bn(theta)}°</output>
          </label>
          <input
            id="lab09-theta"
            type="range"
            min={0}
            max={90}
            step={1}
            value={theta}
            onChange={(e) => updateTheta(Number(e.target.value))}
          />
          <div className="row">
            {SNAP_ANGLES.map((a) => (
              <button
                key={a}
                type="button"
                className={`chip ${theta === a ? 'on' : ''}`}
                onClick={() => updateTheta(a)}
              >
                {bn(a)}°
              </button>
            ))}
          </div>
        </div>

        <div className="readout">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--sindoor)', fontWeight: 700 }}>sin {bn(theta)}° (লম্ব/অতিভুজ)</span>
            <b style={{ color: 'var(--sindoor)' }}>
              {exact ? `${exact.sin} ` : ''}
              <span className="small muted">({bn(sinV.toFixed(3))})</span>
            </b>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ color: 'var(--neel)', fontWeight: 700 }}>cos {bn(theta)}° (ভূমি/অতিভুজ)</span>
            <b style={{ color: 'var(--neel)' }}>
              {exact ? `${exact.cos} ` : ''}
              <span className="small muted">({bn(cosV.toFixed(3))})</span>
            </b>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ color: 'var(--shobuj)', fontWeight: 700 }}>tan {bn(theta)}° (লম্ব/ভূমি)</span>
            <b style={{ color: 'var(--shobuj)' }}>
              {exact ? exact.tan : tanStr}
            </b>
          </div>

          {exact && (
            <div
              className="row small muted"
              style={{ justifyContent: 'space-between', marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--line)' }}
            >
              <span>cosec: <b>{exact.csc}</b></span>
              <span>sec: <b>{exact.sec}</b></span>
              <span>cot: <b>{exact.cot}</b></span>
            </div>
          )}

          <div className="small muted" style={{ marginTop: 6 }}>
            অভেদ যাচাই: sin²{bn(theta)}° + cos²{bn(theta)}° = {bn(sin2.toFixed(3))} + {bn(cos2.toFixed(3))} = <b>১.০০০</b>
          </div>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? 'চমৎকার! θ = ৪৫° হলে লম্ব ও ভূমি সমান হয়, তাই sin ৪৫° = cos ৪৫° = ১/√২ এবং tan ৪৫° = ১!'
              : 'কোণ θ এমনভাবে ঠিক করো যেন sin θ = cos θ হয় (অর্থাৎ লাল লম্ব আর নীল ভূমি ঠিক সমান দৈর্ঘ্যের হয়)!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>সহজ কৌশল:</b> ০°, ৩০°, ৪৫°, ৬০°, ৯০°-এর sin মান মনে রাখতে √০/২, √১/২, √২/২, √৩/২, √৪/২
          ধারাবাহিকভাবে বসো—আর উল্টো দিক থেকে পড়লেই cos!
        </div>
      </div>
    </div>
  )
}
