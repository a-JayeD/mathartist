import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type ViewTab = 'mirror' | 'fold'

function fmtBn(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v - Math.round(v)) < 1e-6) return bn(Math.round(v))
  return bn(Number(v.toFixed(digits)))
}

function paperStory(folds: number): string {
  const mm = 0.1 * Math.pow(2, folds)
  if (mm < 10) return `${bn(mm.toFixed(1))} মিমি — নখের সমান পুরু`
  if (mm < 1000) return `${bn((mm / 10).toFixed(1))} সেমি — মোটা বইয়ের সমান`
  if (mm < 100000) return `${bn((mm / 1000).toFixed(1))} মিটার — বহুতল ভবনের সমান!`
  return `${bn((mm / 1000).toFixed(0))} মিটার — এভারেস্টের চেয়েও উঁচু!`
}

export default function Lab04({ onSolve, solved }: LabProps) {
  const [tab, setTab] = useState<ViewTab>('mirror')
  const [base, setBase] = useState(2)
  const [xVal, setXVal] = useState(2)
  const [folds, setFolds] = useState(3)
  const [dragging, setDragging] = useState(false)
  const [localSolved, setLocalSolved] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  const yVal = Math.pow(base, xVal)
  const challengeMet = Math.abs(base - 2) < 0.01 && Math.abs(xVal - 5) < 0.01

  function updateBaseAndX(nextBase: number, nextX: number) {
    setBase(nextBase)
    setXVal(nextX)
    if (Math.abs(nextBase - 2) < 0.01 && Math.abs(nextX - 5) < 0.01) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  const isDone = Boolean(solved) || localSolved

  // Square plot geometry so y = x is always an exact 45-degree mirror line
  const plotLeft = 64
  const plotTop = 28
  const plotSize = 336

  const maxCoord = useMemo(() => {
    const peak = Math.max(8, xVal + 1.5, Math.min(yVal, 105) * 1.12)
    if (peak <= 10) return 10
    if (peak <= 20) return 20
    if (peak <= 36) return 36
    if (peak <= 68) return 68
    return 112
  }, [xVal, yVal])

  const minCoord = -maxCoord * 0.18
  const span = maxCoord - minCoord

  const toSx = (x: number) => plotLeft + ((x - minCoord) / span) * plotSize
  const toSy = (y: number) => plotTop + plotSize - ((y - minCoord) / span) * plotSize
  const fromSx = (sx: number) => minCoord + ((sx - plotLeft) / plotSize) * span

  // Build SVG polyline paths for y = a^x and y = log_a(x)
  const { expPath, logPath, ticks } = useMemo(() => {
    const mapX = (x: number) => plotLeft + ((x - minCoord) / span) * plotSize
    const mapY = (y: number) => plotTop + plotSize - ((y - minCoord) / span) * plotSize
    const expPts: string[] = []
    const logPts: string[] = []
    const steps = 140
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const xv = minCoord + t * span
      const yv = Math.pow(base, xv)
      if (yv >= minCoord && yv <= maxCoord) {
        expPts.push(`${mapX(xv).toFixed(1)},${mapY(yv).toFixed(1)}`)
      }
      // Mirror: (a^xv, xv) lies on y = log_a(x)
      if (yv >= Math.max(0.01, minCoord) && yv <= maxCoord && xv >= minCoord && xv <= maxCoord) {
        logPts.push(`${mapX(yv).toFixed(1)},${mapY(xv).toFixed(1)}`)
      }
    }

    const tickStep = maxCoord <= 10 ? 2 : maxCoord <= 20 ? 4 : maxCoord <= 36 ? 8 : maxCoord <= 68 ? 16 : 25
    const tArr: number[] = []
    for (let v = tickStep; v <= maxCoord - tickStep * 0.2; v += tickStep) {
      tArr.push(v)
    }

    return {
      expPath: expPts.join(' '),
      logPath: logPts.join(' '),
      ticks: tArr,
    }
  }, [base, maxCoord, minCoord, span])

  function updateFromPointer(e: ReactPointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    const rawX = fromSx(pt.x)
    const snapped = Math.round(rawX * 2) / 2
    const clamped = Math.max(-2, Math.min(6, snapped))
    updateBaseAndX(base, clamped)
  }

  const clampedY = Math.min(maxCoord, yVal)
  const expPxX = toSx(xVal)
  const expPxY = toSy(clampedY)
  const logPxX = toSx(clampedY)
  const logPxY = toSy(xVal)
  const zeroX = toSx(0)
  const zeroY = toSy(0)
  const overflow = yVal > maxCoord

  const foldCount = Math.pow(2, folds)

  return (
    <div className="lab">
      <div className="lab-stage">
        {tab === 'mirror' ? (
          <svg
            ref={svgRef}
            viewBox="0 0 560 400"
            role="img"
            aria-label="সূচক ও লগারিদম ফাংশনের প্রতিফলন গ্রাফ"
            onPointerMove={(e) => {
              if (dragging) updateFromPointer(e)
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <defs>
              <clipPath id="lab04-plot-clip">
                <rect x={plotLeft} y={plotTop} width={plotSize} height={plotSize} rx="10" />
              </clipPath>
            </defs>

            {/* Square plot frame */}
            <rect
              x={plotLeft}
              y={plotTop}
              width={plotSize}
              height={plotSize}
              rx="10"
              fill="var(--card)"
              stroke="var(--line)"
              strokeWidth="1.5"
            />

            {/* Gridlines */}
            <g clipPath="url(#lab04-plot-clip)">
              {ticks.map((v) => (
                <g key={`g-${v}`}>
                  <line
                    x1={toSx(v)}
                    y1={plotTop}
                    x2={toSx(v)}
                    y2={plotTop + plotSize}
                    stroke="var(--line)"
                    strokeWidth="1"
                  />
                  <line
                    x1={plotLeft}
                    y1={toSy(v)}
                    x2={plotLeft + plotSize}
                    y2={toSy(v)}
                    stroke="var(--line)"
                    strokeWidth="1"
                  />
                </g>
              ))}

              {/* Axes */}
              <line x1={plotLeft} y1={zeroY} x2={plotLeft + plotSize} y2={zeroY} stroke="var(--ink-2)" strokeWidth="1.8" />
              <line x1={zeroX} y1={plotTop} x2={zeroX} y2={plotTop + plotSize} stroke="var(--ink-2)" strokeWidth="1.8" />

              {/* Mirror axis y = x */}
              <line
                x1={toSx(minCoord)}
                y1={toSy(minCoord)}
                x2={toSx(maxCoord)}
                y2={toSy(maxCoord)}
                stroke="var(--holud)"
                strokeWidth="2"
                strokeDasharray="6 5"
              />

              {/* Curves */}
              {expPath && (
                <polyline
                  points={expPath}
                  fill="none"
                  stroke="var(--sindoor)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {logPath && (
                <polyline
                  points={logPath}
                  fill="none"
                  stroke="var(--neel)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Reflection connector between (x, a^x) and (a^x, x) */}
              {!overflow && (
                <line
                  x1={expPxX}
                  y1={expPxY}
                  x2={logPxX}
                  y2={logPxY}
                  stroke="var(--shobuj)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              )}
            </g>

            {/* Axis ticks & labels */}
            {ticks.map((v) => (
              <g key={`t-${v}`}>
                <text x={toSx(v)} y={plotTop + plotSize + 18} textAnchor="middle" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
                  {bn(v)}
                </text>
                <text x={plotLeft - 8} y={toSy(v) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
                  {bn(v)}
                </text>
              </g>
            ))}
            <text x={zeroX - 10} y={zeroY + 14} textAnchor="end" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
              ০
            </text>
            <text x={plotLeft + plotSize - 6} y={zeroY - 6} textAnchor="end" fontSize="12" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
              x
            </text>
            <text x={zeroX + 10} y={plotTop + 16} fontSize="12" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
              y
            </text>

            {/* Draggable point on y = a^x */}
            <g
              className="drag"
              transform={`translate(${expPxX.toFixed(1)}, ${expPxY.toFixed(1)})`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                setDragging(true)
              }}
            >
              <circle r="16" fill="var(--sindoor)" fillOpacity="0.16" />
              <circle r="7.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2.5" />
            </g>

            {/* Mirror point on y = log_a(x) */}
            {!overflow && (
              <g transform={`translate(${logPxX.toFixed(1)}, ${logPxY.toFixed(1)})`}>
                <circle r="7.5" fill="var(--neel)" stroke="var(--card)" strokeWidth="2.5" />
              </g>
            )}

            {/* Right legend & live coordinate panel inside SVG */}
            <g transform="translate(414, 34)">
              <rect x="0" y="0" width="136" height="324" rx="14" fill="var(--card)" stroke="var(--line)" />

              <text x="12" y="26" fontSize="13" fontWeight="700" style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}>
                ● সূচক: y = aˣ
              </text>
              <text x="12" y="48" fontSize="13" fontWeight="700" style={{ fill: 'var(--ink)' }}>
                ({fmtBn(xVal)}, {fmtBn(yVal)})
              </text>

              <line x1="12" y1="64" x2="124" y2="64" stroke="var(--line)" />

              <text x="12" y="88" fontSize="13" fontWeight="700" style={{ fill: 'var(--neel)', fontFamily: 'var(--f-disp)' }}>
                ● লগ: y = logₐ(x)
              </text>
              <text x="12" y="110" fontSize="13" fontWeight="700" style={{ fill: 'var(--ink)' }}>
                ({fmtBn(yVal)}, {fmtBn(xVal)})
              </text>

              <line x1="12" y1="126" x2="124" y2="126" stroke="var(--line)" />

              <text x="12" y="150" fontSize="12" fontWeight="700" style={{ fill: 'var(--holud)' }}>
                ┅ আয়না: y = x
              </text>
              <text x="12" y="170" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
                (x, y) ↔ (y, x)
              </text>
              <text x="12" y="186" fontSize="11" style={{ fill: 'var(--ink-2)' }}>
                স্থানাঙ্ক অদল-বদল!
              </text>

              {/* Big highlight badge when 2^5 = 32 */}
              <rect
                x="10"
                y="214"
                width="116"
                height="96"
                rx="12"
                fill={challengeMet ? 'var(--shobuj-soft)' : 'var(--paper-2)'}
                stroke={challengeMet ? 'var(--shobuj)' : 'var(--line)'}
                strokeWidth={challengeMet ? 2 : 1}
              />
              <text
                x="68"
                y="238"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                style={{ fill: challengeMet ? 'var(--shobuj)' : 'var(--ink-2)' }}
              >
                {challengeMet ? '✨ দারুণ মিলেছে!' : 'বর্তমান রূপান্তর'}
              </text>
              <text
                x="68"
                y="264"
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}
              >
                {fmtBn(base)}^({fmtBn(xVal)}) = {fmtBn(yVal)}
              </text>
              <text
                x="68"
                y="292"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                style={{ fill: challengeMet ? 'var(--shobuj)' : 'var(--neel)', fontFamily: 'var(--f-disp)' }}
              >
                log({fmtBn(base)}) {fmtBn(yVal)} = {fmtBn(xVal)}
              </text>
            </g>

            <text x="232" y="392" textAnchor="middle" fontSize="12" style={{ fill: 'var(--ink-3)' }}>
              লাল বিন্দুটি ডানে-বামে টেনে সূচক ও লগারিদমের আয়না প্রতিফলন দেখো
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 560 400" role="img" aria-label="কাগজ ভাঁজ ও দাবা বোর্ডের সূচকীয় বৃদ্ধি">
            <text
              x="280"
              y="32"
              textAnchor="middle"
              fontSize="17"
              fontWeight="800"
              style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
            >
              কাগজ ভাঁজ ও দাবা বোর্ড: ২ⁿ এর অবিশ্বাস্য ঝাঁপ!
            </text>

            {/* Bar chart of powers 2^0 .. 2^folds (last 8 steps) */}
            {(() => {
              const start = Math.max(0, folds - 6)
              const count = folds - start + 1
              const maxPow = Math.pow(2, folds)
              const barW = Math.min(54, 420 / count - 10)
              const baseY = 285
              const maxH = 195
              return Array.from({ length: count }, (_, idx) => {
                const k = start + idx
                const val = Math.pow(2, k)
                const h = Math.max(10, (val / maxPow) * maxH)
                const bx = 70 + idx * (barW + 12)
                const isLast = k === folds
                return (
                  <g key={k}>
                    <rect
                      x={bx}
                      y={baseY - h}
                      width={barW}
                      height={h}
                      rx="8"
                      fill={isLast ? 'var(--sindoor)' : 'var(--neel)'}
                      fillOpacity={isLast ? 0.92 : 0.45 + (idx / count) * 0.4}
                    />
                    <text
                      x={bx + barW / 2}
                      y={baseY - h - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      style={{ fill: isLast ? 'var(--sindoor)' : 'var(--ink-2)' }}
                    >
                      {bn(val.toLocaleString('en-US'))}
                    </text>
                    <text
                      x={bx + barW / 2}
                      y={baseY + 20}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
                    >
                      ২^{bn(k)}
                    </text>
                  </g>
                )
              })
            })()}

            <line x1="48" y1="286" x2="512" y2="286" stroke="var(--ink-2)" strokeWidth="2" />

            {/* Summary box */}
            <rect x="44" y="322" width="472" height="62" rx="14" fill="var(--card)" stroke="var(--line)" />
            <text
              x="280"
              y="348"
              textAnchor="middle"
              fontSize="16"
              fontWeight="800"
              style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}
            >
              {bn(folds)} ভাঁজে স্তর = ২^{bn(folds)} = {bn(foldCount.toLocaleString('en-US'))} টি
            </text>
            <text x="280" y="372" textAnchor="middle" fontSize="13" style={{ fill: 'var(--ink-2)' }}>
              পুরুত্ব: {paperStory(folds)}
            </text>
          </svg>
        )}
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${tab === 'mirror' ? 'on' : ''}`}
            onClick={() => setTab('mirror')}
          >
            🪞 প্রতিফলন গ্রাফ
          </button>
          <button
            type="button"
            className={`chip ${tab === 'fold' ? 'on' : ''}`}
            onClick={() => setTab('fold')}
          >
            📄 কাগজ ভাঁজ (২ⁿ)
          </button>
        </div>

        {tab === 'mirror' ? (
          <>
            <div className="ctrl">
              <label htmlFor="lab04-base">
                <span>ভিত্তি (a)</span>
                <output>{fmtBn(base)}</output>
              </label>
              <input
                id="lab04-base"
                type="range"
                min={1.5}
                max={4}
                step={0.5}
                value={Math.min(4, base)}
                onChange={(e) => updateBaseAndX(Number(e.target.value), xVal)}
              />
              <div className="row">
                {[2, 3, 10].map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`chip ${Math.abs(base - b) < 0.01 ? 'on' : ''}`}
                    onClick={() => updateBaseAndX(b, xVal)}
                  >
                    ভিত্তি a = {bn(b)}
                  </button>
                ))}
              </div>
            </div>

            <div className="ctrl">
              <label htmlFor="lab04-x">
                <span>সূচক (x)</span>
                <output>{fmtBn(xVal)}</output>
              </label>
              <input
                id="lab04-x"
                type="range"
                min={-2}
                max={6}
                step={0.5}
                value={xVal}
                onChange={(e) => updateBaseAndX(base, Number(e.target.value))}
              />
            </div>

            <div
              className="readout"
              style={{
                background: challengeMet ? 'var(--ok-soft)' : undefined,
              }}
            >
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="small muted">সূচক রূপ:</span>
                <b>
                  {fmtBn(base)}
                  <sup>{fmtBn(xVal)}</sup> = {fmtBn(yVal)}
                </b>
              </div>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <span className="small muted">লগারিদম রূপ:</span>
                <b style={{ color: challengeMet ? 'var(--shobuj)' : 'var(--neel)' }}>
                  log<sub>{fmtBn(base)}</sub>({fmtBn(yVal)}) = {fmtBn(xVal)}
                </b>
              </div>
            </div>
          </>
        ) : (
          <div className="ctrl">
            <label htmlFor="lab04-folds">
              <span>ভাঁজের সংখ্যা (n)</span>
              <output>{bn(folds)}</output>
            </label>
            <input
              id="lab04-folds"
              type="range"
              min={0}
              max={20}
              step={1}
              value={folds}
              onChange={(e) => setFolds(Number(e.target.value))}
            />
            <div className="row">
              <button
                type="button"
                className="btn sm soft"
                disabled={folds <= 0}
                onClick={() => setFolds((v) => Math.max(0, v - 1))}
              >
                −১ ভাঁজ
              </button>
              <button
                type="button"
                className="btn sm primary"
                disabled={folds >= 20}
                onClick={() => setFolds((v) => Math.min(20, v + 1))}
              >
                +১ ভাঁজ (দ্বিগুণ!)
              </button>
            </div>
            <div className="readout">
              <div className="big">২<sup>{bn(folds)}</sup> = {bn(foldCount.toLocaleString('en-US'))}</div>
              <div className="small muted" style={{ marginTop: 4 }}>
                লগারিদম বলে: {bn(foldCount.toLocaleString('en-US'))} পেতে ২-কে কতবার গুণ করতে হবে? উত্তর: log₂ = {bn(folds)}!
              </div>
            </div>
          </div>
        )}

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? 'দারুণ! ২⁵ = ৩২ এবং এর বিপরীত লগারিদম রূপ log₂(৩২) = ৫ নিখুঁতভাবে জ্বলে উঠেছে!'
              : 'প্রতিফলন গ্রাফে ভিত্তি a = ২ রাখো এবং x এমনভাবে সরাও যেন ২ˣ = ৩২ হয় (আর log₂ ৩২ = ৫ জ্বলে ওঠে)!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>লগারিদমের সহজ কথা:</b> সূচক জিজ্ঞেস করে “ভিত্তিকে x বার গুণ করলে কত হয়?”, আর লগারিদম উল্টো
          প্রশ্ন করে “ঐ ফল পেতে ভিত্তিকে কত ঘাত দিতে হবে?”
        </div>
      </div>
    </div>
  )
}
