import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

type ShapeMode = 'cylinder' | 'sector' | 'cuboid'

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

export default function Lab16({ onSolve, solved }: LabProps) {
  const [mode, setMode] = useState<ShapeMode>('cylinder')

  // Cylinder state
  const [cylR, setCylR] = useState(4)
  const [cylH, setCylH] = useState(7)
  const [unfold, setUnfold] = useState(0)

  // Circle & Sector state (default r=6, theta=120 -> challenge asks theta=90 for 1/4 circle)
  const [secR, setSecR] = useState(6)
  const [theta, setTheta] = useState(120)

  // Cuboid state
  const [cubA, setCubA] = useState(6)
  const [cubB, setCubB] = useState(4)
  const [cubC, setCubC] = useState(3)

  const animRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current)
    }
  }, [])

  const animateUnfold = (target: number) => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current)
    const startVal = unfold
    const startTime = performance.now()
    const duration = 650

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration)
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      setUnfold(Math.round(startVal + (target - startVal) * ease))
      if (p < 1) {
        animRef.current = requestAnimationFrame(step)
      } else {
        animRef.current = null
      }
    }
    animRef.current = requestAnimationFrame(step)
  }

  const isChallengeMet = mode === 'sector' && secR === 6 && theta === 90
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

  // Math values
  const cylCurved = 2 * Math.PI * cylR * cylH
  const cylTotal = 2 * Math.PI * cylR * (cylR + cylH)
  const cylVol = Math.PI * cylR * cylR * cylH

  const secArc = (theta / 360) * 2 * Math.PI * secR
  const secArea = (theta / 360) * Math.PI * secR * secR
  const fullCircleArea = Math.PI * secR * secR

  const cubSurface = 2 * (cubA * cubB + cubB * cubC + cubC * cubA)
  const cubVol = cubA * cubB * cubC
  const cubDiag = Math.sqrt(cubA * cubA + cubB * cubB + cubC * cubC)

  const W = 540
  const H = 350

  // Cylinder SVG geometry
  const t = unfold / 100
  const cylScale = Math.min(410 / (2 * Math.PI * cylR), 250 / (cylH + 4 * cylR))
  const rPx = cylR * cylScale
  const hPx = cylH * cylScale
  const bodyW = (2 * cylR + (2 * Math.PI * cylR - 2 * cylR) * t) * cylScale
  const bodyRx = bodyW / 2
  const bodyCurveRy = 0.34 * rPx * (1 - t)
  const capRy = rPx * (0.34 + 0.66 * t)
  const cylCx = W / 2
  const cylCy = H / 2
  const rectTop = cylCy - hPx / 2
  const rectBot = cylCy + hPx / 2
  const topCapCy = rectTop - rPx * t
  const botCapCy = rectBot + rPx * t

  // Sector SVG geometry
  const secCx = W / 2
  const secCy = H / 2 + 4
  const secRpx = 42 + secR * 9.2
  const startAngle = -Math.PI / 2
  const endAngle = startAngle + (theta * Math.PI) / 180
  const endX = secCx + secRpx * Math.cos(endAngle)
  const endY = secCy + secRpx * Math.sin(endAngle)
  const largeArc = theta > 180 ? 1 : 0
  const angleArcR = Math.min(34, secRpx * 0.4)
  const angleEndX = secCx + angleArcR * Math.cos(endAngle)
  const angleEndY = secCy + angleArcR * Math.sin(endAngle)
  const midAngle = startAngle + ((theta * Math.PI) / 180) / 2

  // Cuboid isometric SVG geometry
  const isoDx = 0.54
  const isoDy = 0.36
  const cubScale = Math.min(350 / (cubA + cubB * isoDx), 228 / (cubC + cubB * isoDy))
  const aPx = cubA * cubScale
  const bDx = cubB * cubScale * isoDx
  const bDy = cubB * cubScale * isoDy
  const cPx = cubC * cubScale
  const cubOriginX = (W - (aPx + bDx)) / 2
  const cubOriginY = (H + (cPx + bDy)) / 2 - 6

  // 8 vertices of cuboid: P(x,y,z) where x=a(right), y=b(back-right-up), z=c(up)
  const pt = (x: number, y: number, z: number) => ({
    x: cubOriginX + x * aPx + y * bDx,
    y: cubOriginY - z * cPx - y * bDy,
  })
  const p000 = pt(0, 0, 0)
  const p100 = pt(1, 0, 0)
  const p101 = pt(1, 0, 1)
  const p001 = pt(0, 0, 1)
  const p010 = pt(0, 1, 0)
  const p110 = pt(1, 1, 0)
  const p111 = pt(1, 1, 1)
  const p011 = pt(0, 1, 1)

  return (
    <div className="lab">
      <div className="lab-stage">
        {mode === 'cylinder' && (
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="সিলিন্ডারের বক্রতল ও সমগ্রতল আনফোল্ডার">
            {/* Bottom circular lid */}
            <ellipse
              cx={cylCx}
              cy={botCapCy}
              rx={rPx}
              ry={capRy}
              fill="var(--holud)"
              fillOpacity="0.34"
              stroke="var(--holud)"
              strokeWidth="2.4"
            />
            {t > 0.55 && (
              <text
                x={cylCx}
                y={botCapCy + 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="var(--ink)"
              >
                πr²
              </text>
            )}

            {/* Curved surface -> Unfolded 2πr × h rectangle */}
            <path
              d={`M ${cylCx - bodyRx} ${rectTop}
                  Q ${cylCx} ${rectTop + bodyCurveRy * 1.4}, ${cylCx + bodyRx} ${rectTop}
                  L ${cylCx + bodyRx} ${rectBot}
                  Q ${cylCx} ${rectBot + bodyCurveRy * 1.4}, ${cylCx - bodyRx} ${rectBot} Z`}
              fill="var(--neel)"
              fillOpacity="0.24"
              stroke="var(--neel)"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            {/* Top circular lid */}
            <ellipse
              cx={cylCx}
              cy={topCapCy}
              rx={rPx}
              ry={capRy}
              fill="var(--holud)"
              fillOpacity="0.45"
              stroke="var(--holud)"
              strokeWidth="2.4"
            />
            {/* Radius line on top cap */}
            <line
              x1={cylCx}
              y1={topCapCy}
              x2={cylCx + rPx}
              y2={topCapCy}
              stroke="var(--sindoor)"
              strokeWidth="2.2"
            />
            <circle cx={cylCx} cy={topCapCy} r="3" fill="var(--sindoor)" />
            <text
              x={cylCx + rPx / 2}
              y={topCapCy - 6}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              r={bn(cylR)}
            </text>

            {/* Height h label */}
            <line
              x1={cylCx + bodyRx + 14}
              y1={rectTop}
              x2={cylCx + bodyRx + 14}
              y2={rectBot}
              stroke="var(--shobuj)"
              strokeWidth="2"
            />
            <text
              x={cylCx + bodyRx + 22}
              y={cylCy + 4}
              fontSize="12.5"
              fontWeight="700"
              fill="var(--shobuj)"
            >
              h={bn(cylH)}
            </text>

            {/* Width label when unfolding */}
            <text
              x={cylCx}
              y={cylCy + 5}
              textAnchor="middle"
              fontSize="13.5"
              fontWeight="700"
              fill="var(--neel)"
            >
              {t > 0.45
                ? `আয়তক্ষেত্র: ২πr × h ≈ ${fmt(2 * Math.PI * cylR, 1)} × ${bn(cylH)}`
                : `বক্রতল = ২πrh ≈ ${fmt(cylCurved, 1)}`}
            </text>

            <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--ink-2)">
              স্লাইডার টেনে সিলিন্ডারটিকে ২ডি নেটে খুলে দেখো ({bn(unfold)}% খোলা)
            </text>
          </svg>
        )}

        {mode === 'sector' && (
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="বৃত্ত ও বৃত্তকলা এক্সপ্লোরার">
            {/* Full circle outline */}
            <circle
              cx={secCx}
              cy={secCy}
              r={secRpx}
              fill="var(--card)"
              stroke="var(--line)"
              strokeWidth="2.2"
            />

            {/* Quarter reference guides */}
            <line
              x1={secCx - secRpx - 10}
              y1={secCy}
              x2={secCx + secRpx + 10}
              y2={secCy}
              stroke="var(--line)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <line
              x1={secCx}
              y1={secCy - secRpx - 10}
              x2={secCx}
              y2={secCy + secRpx + 10}
              stroke="var(--line)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />

            {/* Filled Sector */}
            {theta >= 360 ? (
              <circle
                cx={secCx}
                cy={secCy}
                r={secRpx}
                fill="var(--sindoor)"
                fillOpacity="0.28"
                stroke="var(--sindoor)"
                strokeWidth="4"
              />
            ) : (
              <>
                <path
                  d={`M ${secCx} ${secCy} L ${secCx} ${secCy - secRpx} A ${secRpx} ${secRpx} 0 ${largeArc} 1 ${endX} ${endY} Z`}
                  fill="var(--sindoor)"
                  fillOpacity="0.26"
                  stroke="var(--ink-2)"
                  strokeWidth="1.8"
                />
                {/* Highlighted arc s */}
                <path
                  d={`M ${secCx} ${secCy - secRpx} A ${secRpx} ${secRpx} 0 ${largeArc} 1 ${endX} ${endY}`}
                  fill="none"
                  stroke="var(--sindoor)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Angle arc */}
                <path
                  d={`M ${secCx} ${secCy - angleArcR} A ${angleArcR} ${angleArcR} 0 ${largeArc} 1 ${angleEndX} ${angleEndY}`}
                  fill="none"
                  stroke="var(--neel)"
                  strokeWidth="2.4"
                />
              </>
            )}

            {/* Center dot & radius label */}
            <circle cx={secCx} cy={secCy} r="4.5" fill="var(--ink)" />
            <text
              x={secCx - 16}
              y={secCy - secRpx / 2}
              textAnchor="end"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink)"
            >
              r = {bn(secR)}
            </text>

            {/* Angle label */}
            <text
              x={secCx + (angleArcR + 22) * Math.cos(midAngle)}
              y={secCy + (angleArcR + 22) * Math.sin(midAngle) + 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="var(--neel)"
            >
              {bn(theta)}°
            </text>

            {/* Arc length callout */}
            <text
              x={secCx + (secRpx + 22) * Math.cos(midAngle)}
              y={secCy + (secRpx + 22) * Math.sin(midAngle) + 4}
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              চাপ s = {fmt(secArc, 1)}
            </text>

            {/* Top corner fraction badge */}
            <rect
              x="18"
              y="18"
              width="148"
              height="34"
              rx="10"
              fill={theta === 90 ? 'var(--shobuj-soft)' : 'var(--holud-soft)'}
              stroke={theta === 90 ? 'var(--shobuj)' : 'var(--holud)'}
              strokeWidth="1.5"
            />
            <text
              x="92"
              y="39"
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="700"
              fill={theta === 90 ? 'var(--shobuj)' : 'var(--ink)'}
            >
              বৃত্তের {fmt((theta / 360) * 100, 1)}% অংশ
            </text>
          </svg>
        )}

        {mode === 'cuboid' && (
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="আয়তাকার ঘনবস্তু ও কর্ণ">
            {/* Hidden back edges */}
            <line x1={p000.x} y1={p000.y} x2={p010.x} y2={p010.y} stroke="var(--ink-3)" strokeWidth="1.6" strokeDasharray="5 4" />
            <line x1={p010.x} y1={p010.y} x2={p110.x} y2={p110.y} stroke="var(--ink-3)" strokeWidth="1.6" strokeDasharray="5 4" />
            <line x1={p010.x} y1={p010.y} x2={p011.x} y2={p011.y} stroke="var(--ink-3)" strokeWidth="1.6" strokeDasharray="5 4" />

            {/* Visible Faces: Top, Right, Front */}
            <polygon
              points={`${p001.x},${p001.y} ${p101.x},${p101.y} ${p111.x},${p111.y} ${p011.x},${p011.y}`}
              fill="var(--holud)"
              fillOpacity="0.34"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points={`${p100.x},${p100.y} ${p110.x},${p110.y} ${p111.x},${p111.y} ${p101.x},${p101.y}`}
              fill="var(--shobuj)"
              fillOpacity="0.28"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points={`${p000.x},${p000.y} ${p100.x},${p100.y} ${p101.x},${p101.y} ${p001.x},${p001.y}`}
              fill="var(--neel)"
              fillOpacity="0.24"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Space diagonal from front-bottom-left to back-top-right */}
            <line
              x1={p000.x}
              y1={p000.y}
              x2={p111.x}
              y2={p111.y}
              stroke="var(--sindoor)"
              strokeWidth="3.2"
              strokeDasharray="7 4"
            />
            <circle cx={p000.x} cy={p000.y} r="4.5" fill="var(--sindoor)" />
            <circle cx={p111.x} cy={p111.y} r="4.5" fill="var(--sindoor)" />

            {/* Dimension labels */}
            <text
              x={(p000.x + p100.x) / 2}
              y={p000.y + 22}
              textAnchor="middle"
              fontSize="13.5"
              fontWeight="700"
              fill="var(--neel)"
            >
              দৈর্ঘ্য a = {bn(cubA)}
            </text>
            <text
              x={(p100.x + p110.x) / 2 + 22}
              y={(p100.y + p110.y) / 2 + 12}
              fontSize="13.5"
              fontWeight="700"
              fill="var(--shobuj)"
            >
              প্রস্থ b = {bn(cubB)}
            </text>
            <text
              x={p000.x - 16}
              y={(p000.y + p001.y) / 2 + 4}
              textAnchor="end"
              fontSize="13.5"
              fontWeight="700"
              fill="var(--golapi)"
            >
              উচ্চতা c = {bn(cubC)}
            </text>

            {/* Diagonal pill */}
            <rect
              x={(p000.x + p111.x) / 2 - 56}
              y={(p000.y + p111.y) / 2 - 14}
              width="112"
              height="26"
              rx="8"
              fill="var(--sindoor)"
            />
            <text
              x={(p000.x + p111.x) / 2}
              y={(p000.y + p111.y) / 2 + 4}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#fff"
            >
              কর্ণ d ≈ {fmt(cubDiag, 2)}
            </text>
          </svg>
        )}
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${mode === 'cylinder' ? 'on' : ''}`}
            onClick={() => setMode('cylinder')}
          >
            সিলিন্ডার
          </button>
          <button
            type="button"
            className={`chip ${mode === 'sector' ? 'on' : ''}`}
            onClick={() => setMode('sector')}
          >
            বৃত্ত ও বৃত্তকলা
          </button>
          <button
            type="button"
            className={`chip ${mode === 'cuboid' ? 'on' : ''}`}
            onClick={() => setMode('cuboid')}
          >
            আয়তাকার ঘনবস্তু
          </button>
        </div>

        {mode === 'cylinder' && (
          <>
            <div className="ctrl">
              <label htmlFor="l16-unfold">
                <span>খুলে দেখো (৩ডি ↔ ২ডি নেট)</span>
                <output>{bn(unfold)}%</output>
              </label>
              <input
                id="l16-unfold"
                type="range"
                min={0}
                max={100}
                value={unfold}
                onChange={(e) => setUnfold(Number(e.target.value))}
              />
              <div className="row">
                <button
                  type="button"
                  className="btn sm primary"
                  onClick={() => animateUnfold(unfold < 50 ? 100 : 0)}
                >
                  {unfold < 50 ? 'সিলিন্ডার খুলে দেখাও' : 'আবার গুটিয়ে নাও'}
                </button>
              </div>
            </div>

            <div className="ctrl">
              <label htmlFor="l16-cylr">
                <span>ভূমির ব্যাসার্ধ (r)</span>
                <output>{bn(cylR)} সেমি</output>
              </label>
              <input
                id="l16-cylr"
                type="range"
                min={2}
                max={8}
                value={cylR}
                onChange={(e) => setCylR(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l16-cylh">
                <span>উচ্চতা (h)</span>
                <output>{bn(cylH)} সেমি</output>
              </label>
              <input
                id="l16-cylh"
                type="range"
                min={3}
                max={12}
                value={cylH}
                onChange={(e) => setCylH(Number(e.target.value))}
              />
            </div>

            <div className="readout">
              <div style={{ display: 'grid', gap: 4 }}>
                <div>
                  বক্রতলের ক্ষেত্রফল (২πrh): <b>{fmt(cylCurved, 2)}</b> বর্গ সেমি
                </div>
                <div>
                  সমগ্রতলের ক্ষেত্রফল (২πr(r+h)): <b>{fmt(cylTotal, 2)}</b> বর্গ সেমি
                </div>
                <div>
                  আয়তন (πr²h): <b style={{ color: 'var(--sindoor)' }}>{fmt(cylVol, 2)}</b> ঘন সেমি
                </div>
              </div>
            </div>
          </>
        )}

        {mode === 'sector' && (
          <>
            <div className="ctrl">
              <label htmlFor="l16-secr">
                <span>বৃত্তের ব্যাসার্ধ (r)</span>
                <output>{bn(secR)} সেমি</output>
              </label>
              <input
                id="l16-secr"
                type="range"
                min={2}
                max={10}
                value={secR}
                onChange={(e) => setSecR(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l16-theta">
                <span>কেন্দ্রীয় কোণ (θ)</span>
                <output>{bn(theta)}°</output>
              </label>
              <input
                id="l16-theta"
                type="range"
                min={15}
                max={360}
                step={5}
                value={theta}
                onChange={(e) => setTheta(Number(e.target.value))}
              />
              <div className="row">
                {[45, 60, 90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    className={`btn sm ${theta === deg ? 'primary' : 'soft'}`}
                    onClick={() => setTheta(deg)}
                  >
                    {bn(deg)}°
                  </button>
                ))}
              </div>
            </div>

            <div className="readout">
              <div style={{ display: 'grid', gap: 4 }}>
                <div>
                  বৃত্তচাপের দৈর্ঘ্য (s = θ/৩৬০ × ২πr): <b>{fmt(secArc, 2)}</b> সেমি
                </div>
                <div>
                  বৃত্তকলার ক্ষেত্রফল (θ/৩৬০ × πr²):{' '}
                  <b style={{ color: 'var(--sindoor)' }}>{fmt(secArea, 2)}</b> বর্গ সেমি
                </div>
                <div className="small muted">
                  সম্পূর্ণ বৃত্তের ক্ষেত্রফল = {fmt(fullCircleArea, 2)} বর্গ সেমি
                </div>
              </div>
            </div>
          </>
        )}

        {mode === 'cuboid' && (
          <>
            <div className="ctrl">
              <label htmlFor="l16-cuba">
                <span>দৈর্ঘ্য (a)</span>
                <output>{bn(cubA)} সেমি</output>
              </label>
              <input
                id="l16-cuba"
                type="range"
                min={2}
                max={10}
                value={cubA}
                onChange={(e) => setCubA(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l16-cubb">
                <span>প্রস্থ (b)</span>
                <output>{bn(cubB)} সেমি</output>
              </label>
              <input
                id="l16-cubb"
                type="range"
                min={2}
                max={8}
                value={cubB}
                onChange={(e) => setCubB(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l16-cubc">
                <span>উচ্চতা (c)</span>
                <output>{bn(cubC)} সেমি</output>
              </label>
              <input
                id="l16-cubc"
                type="range"
                min={2}
                max={8}
                value={cubC}
                onChange={(e) => setCubC(Number(e.target.value))}
              />
            </div>

            <div className="readout">
              <div style={{ display: 'grid', gap: 4 }}>
                <div>
                  সমগ্রতলের ক্ষেত্রফল ২(ab+bc+ca): <b>{bn(cubSurface)}</b> বর্গ সেমি
                </div>
                <div>
                  আয়তন (abc): <b style={{ color: 'var(--sindoor)' }}>{bn(cubVol)}</b> ঘন সেমি
                </div>
                <div>
                  কর্ণের দৈর্ঘ্য √(a²+b²+c²): <b>{fmt(cubDiag, 2)}</b> সেমি
                </div>
              </div>
            </div>
          </>
        )}

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'একদম ঠিক! ৩৬০° ÷ ৪ = ৯০°, তাই r = ৬ এবং θ = ৯০° হলে বৃত্তকলাটি ঠিক এক-চতুর্থাংশ হয়।'
              : '‘বৃত্ত ও বৃত্তকলা’ মোডে গিয়ে ব্যাসার্ধ r = ৬ রেখে কোণ θ এমনভাবে ঠিক করো যেন বৃত্তকলাটি সম্পূর্ণ বৃত্তের ঠিক এক-চতুর্থাংশ (১/৪ অংশ) হয়!'}
          </p>
        </div>
      </div>
    </div>
  )
}
