import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

interface ClassBin {
  low: number
  high: number
  mid: number
  label: string
}

const BINS: readonly ClassBin[] = [
  { low: 10, high: 20, mid: 15, label: '১০–২০' },
  { low: 20, high: 30, mid: 25, label: '২০–৩০' },
  { low: 30, high: 40, mid: 35, label: '৩০–৪০' },
  { low: 40, high: 50, mid: 45, label: '৪০–৫০' },
  { low: 50, high: 60, mid: 55, label: '৫০–৬০' },
  { low: 60, high: 70, mid: 65, label: '৬০–৭০' },
]

const PRESETS: Record<'cricket' | 'math' | 'flat', { label: string; values: number[] }> = {
  cricket: { label: 'ক্রিকেট রান', values: [3, 7, 10, 6, 4, 2] },
  math: { label: 'গণিত নম্বর', values: [2, 5, 9, 8, 5, 3] },
  flat: { label: 'সমতল বণ্টন', values: [4, 4, 4, 4, 4, 4] },
}

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

export default function Lab17({ onSolve, solved }: LabProps) {
  const [freqs, setFreqs] = useState<number[]>(() => [...PRESETS.cricket.values])
  const [showHist, setShowHist] = useState(true)
  const [showPoly, setShowPoly] = useState(true)
  const [showOgive, setShowOgive] = useState(false)

  const totalN = freqs.reduce((acc, f) => acc + f, 0)
  const cumFreqs: number[] = []
  let running = 0
  for (const f of freqs) {
    running += f
    cumFreqs.push(running)
  }

  // Mean
  const mean =
    totalN > 0
      ? freqs.reduce((acc, f, idx) => acc + f * BINS[idx].mid, 0) / totalN
      : null

  // Median (grouped NCTB formula: L + ((n/2 - Fc) / fm) * h)
  let median: number | null = null
  if (totalN > 0) {
    const half = totalN / 2
    const medIdx = cumFreqs.findIndex((cf, idx) => cf >= half && freqs[idx] > 0)
    if (medIdx !== -1) {
      const prevFc = medIdx === 0 ? 0 : cumFreqs[medIdx - 1]
      const fm = freqs[medIdx]
      median = BINS[medIdx].low + ((half - prevFc) / fm) * 10
    }
  }

  // Mode (grouped NCTB formula: L + (f1 / (f1 + f2)) * h)
  const maxF = Math.max(...freqs)
  const modalIndices = maxF > 0 ? freqs.map((f, i) => (f === maxF ? i : -1)).filter((i) => i !== -1) : []
  const uniqueModalIdx = modalIndices.length === 1 ? modalIndices[0] : -1
  const primaryModalIdx = modalIndices.length > 0 ? modalIndices[0] : -1

  let modeVal: number | null = null
  if (primaryModalIdx !== -1) {
    const fPrev = primaryModalIdx === 0 ? 0 : freqs[primaryModalIdx - 1]
    const fNext = primaryModalIdx === freqs.length - 1 ? 0 : freqs[primaryModalIdx + 1]
    const f1 = freqs[primaryModalIdx] - fPrev
    const f2 = freqs[primaryModalIdx] - fNext
    if (f1 + f2 > 0) {
      modeVal = BINS[primaryModalIdx].low + (f1 / (f1 + f2)) * 10
    } else {
      modeVal = BINS[primaryModalIdx].mid
    }
  }

  // Challenge: modal class strictly 40-50 (index 3) AND totalN >= 30
  const isChallengeMet = totalN >= 30 && uniqueModalIdx === 3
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

  const updateFreq = (index: number, nextVal: number) => {
    const clamped = Math.max(0, Math.min(20, nextVal))
    setFreqs((prev) => prev.map((v, i) => (i === index ? clamped : v)))
  }

  // SVG chart layout
  const W = 540
  const H = 340
  const padL = 48
  const padR = showOgive ? 54 : 28
  const padT = 36
  const baseY = 278
  const plotH = baseY - padT
  const startX = padL + 28
  const endX = W - padR - 14
  const binW = (endX - startX) / BINS.length

  const maxFreqAxis = Math.max(12, Math.ceil(Math.max(maxF, 1) / 4) * 4)
  const maxCumAxis = Math.max(10, Math.ceil(Math.max(totalN, 1) / 10) * 10)

  const yFromFreq = (f: number) => baseY - (f / maxFreqAxis) * plotH
  const yFromCum = (c: number) => baseY - (c / maxCumAxis) * plotH
  const xFromClassVal = (val: number) => startX + ((val - 10) / 10) * binW

  // Polygon path points
  const polyPoints = [
    `${startX},${baseY}`,
    ...freqs.map((f, i) => `${startX + (i + 0.5) * binW},${yFromFreq(f)}`),
    `${endX},${baseY}`,
  ].join(' ')

  // Ogive path points (upper class limits vs cumulative frequency)
  const ogiveCoords = [
    { x: startX, y: baseY, val: 0 },
    ...cumFreqs.map((cf, i) => ({
      x: startX + (i + 1) * binW,
      y: yFromCum(cf),
      val: cf,
    })),
  ]
  const ogivePoints = ogiveCoords.map((p) => `${p.x},${p.y}`).join(' ')

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="আয়তলেখ, গণসংখ্যা বহুভুজ ও ক্রমযোজিত অজিভ রেখা">
          {/* Horizontal grid & left Y-axis ticks (Frequency) */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const y = baseY - plotH * frac
            const fTick = Math.round(maxFreqAxis * frac)
            const cTick = Math.round(maxCumAxis * frac)
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={y}
                  x2={endX + 10}
                  y2={y}
                  stroke={frac === 0 ? 'var(--ink-2)' : 'var(--line)'}
                  strokeWidth={frac === 0 ? 2 : 1}
                  strokeDasharray={frac === 0 ? undefined : '4 4'}
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--ink-2)">
                  {bn(fTick)}
                </text>
                {showOgive && (
                  <text x={endX + 18} y={y + 4} textAnchor="start" fontSize="11" fontWeight="600" fill="var(--shobuj)">
                    {bn(cTick)}
                  </text>
                )}
              </g>
            )
          })}

          {/* Left Y-axis & Right Y-axis lines */}
          <line x1={padL} y1={padT - 8} x2={padL} y2={baseY} stroke="var(--ink-2)" strokeWidth="2" />
          <text x={padL} y={padT - 15} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--ink-2)">
            গণসংখ্যা
          </text>

          {showOgive && (
            <>
              <line x1={endX + 10} y1={padT - 8} x2={endX + 10} y2={baseY} stroke="var(--shobuj)" strokeWidth="1.8" />
              <text
                x={endX + 10}
                y={padT - 15}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="var(--shobuj)"
              >
                ক্রমযোজিত
              </text>
            </>
          )}

          {/* Broken-axis zigzag between 0 and 10 */}
          <polyline
            points={`${padL},${baseY} ${padL + 8},${baseY} ${padL + 11},${baseY - 5} ${padL + 16},${baseY + 5} ${padL + 20},${baseY} ${startX},${baseY}`}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2"
          />

          {/* Histogram bars */}
          {showHist &&
            freqs.map((f, i) => {
              const x = startX + i * binW
              const y = yFromFreq(f)
              const barH = Math.max(0, baseY - y)
              const isModal = maxF > 0 && f === maxF
              return (
                <g
                  key={BINS[i].label}
                  style={{ cursor: 'pointer' }}
                  onClick={() => updateFreq(i, f >= 20 ? 0 : f + 1)}
                >
                  <rect
                    x={x + 1.5}
                    y={y}
                    width={binW - 3}
                    height={barH}
                    rx="4"
                    fill={isModal ? 'var(--sindoor)' : 'var(--neel)'}
                    fillOpacity={isModal ? '0.84' : '0.42'}
                    stroke={isModal ? 'var(--sindoor)' : 'var(--neel)'}
                    strokeWidth={isModal ? 2.2 : 1.5}
                  />
                  {barH > 16 && (
                    <text
                      x={x + binW / 2}
                      y={y + 16}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill={isModal ? '#fff' : 'var(--ink)'}
                    >
                      {bn(f)}
                    </text>
                  )}
                  {isModal && (
                    <text
                      x={x + binW / 2}
                      y={Math.max(padT + 8, y - 8)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="var(--sindoor)"
                    >
                      ★ প্রচুরক
                    </text>
                  )}
                </g>
              )
            })}

          {/* Frequency Polygon */}
          {showPoly && (
            <g>
              <polyline
                points={polyPoints}
                fill="none"
                stroke="var(--holud)"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {freqs.map((f, i) => (
                <circle
                  key={`pt-${i}`}
                  cx={startX + (i + 0.5) * binW}
                  cy={yFromFreq(f)}
                  r="4.5"
                  fill="var(--golapi)"
                  stroke="var(--card)"
                  strokeWidth="1.6"
                />
              ))}
            </g>
          )}

          {/* Cumulative Ogive Curve */}
          {showOgive && (
            <g>
              <polyline
                points={ogivePoints}
                fill="none"
                stroke="var(--shobuj)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {ogiveCoords.map((p, i) => (
                <g key={`og-${i}`}>
                  <circle cx={p.x} cy={p.y} r="4.5" fill="var(--shobuj)" stroke="var(--card)" strokeWidth="1.6" />
                  {i > 0 && (
                    <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--shobuj)">
                      {bn(p.val)}
                    </text>
                  )}
                </g>
              ))}
              {/* Median visual projection from n/2 on Ogive */}
              {median !== null && totalN > 0 && (
                <g opacity="0.85">
                  <line
                    x1={endX + 10}
                    y1={yFromCum(totalN / 2)}
                    x2={xFromClassVal(median)}
                    y2={yFromCum(totalN / 2)}
                    stroke="var(--golapi)"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                  />
                  <line
                    x1={xFromClassVal(median)}
                    y1={yFromCum(totalN / 2)}
                    x2={xFromClassVal(median)}
                    y2={baseY}
                    stroke="var(--golapi)"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                  />
                  <circle cx={xFromClassVal(median)} cy={yFromCum(totalN / 2)} r="4" fill="var(--golapi)" />
                </g>
              )}
            </g>
          )}

          {/* X-axis class boundary ticks */}
          {[10, 20, 30, 40, 50, 60, 70].map((val, idx) => (
            <text
              key={val}
              x={startX + idx * binW}
              y={baseY + 18}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="var(--ink-2)"
            >
              {bn(val)}
            </text>
          ))}
          <text x={(startX + endX) / 2} y={baseY + 38} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-2)">
            শ্রেণিব্যাপ্তি (যেকোনো স্তম্ভে ক্লিক করলেও গণসংখ্যা +১ বাড়বে)
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map((key) => (
            <button
              key={key}
              type="button"
              className="btn sm soft"
              onClick={() => setFreqs([...PRESETS[key].values])}
            >
              {PRESETS[key].label}
            </button>
          ))}
        </div>

        <div className="row">
          <button
            type="button"
            className={`chip ${showHist ? 'on' : ''}`}
            onClick={() => setShowHist((v) => !v)}
          >
            আয়তলেখ
          </button>
          <button
            type="button"
            className={`chip ${showPoly ? 'on' : ''}`}
            onClick={() => setShowPoly((v) => !v)}
          >
            গণসংখ্যা বহুভুজ
          </button>
          <button
            type="button"
            className={`chip ${showOgive ? 'on' : ''}`}
            onClick={() => setShowOgive((v) => !v)}
          >
            অজিভ রেখা
          </button>
        </div>

        {/* Interactive frequency sliders with +/- controls */}
        <div className="readout" style={{ display: 'grid', gap: 8 }}>
          {BINS.map((bin, i) => {
            const isModal = maxF > 0 && freqs[i] === maxF
            return (
              <div
                key={bin.label}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '56px 28px 1fr 28px 28px',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span
                  className="small"
                  style={{
                    fontWeight: 700,
                    color: isModal ? 'var(--sindoor)' : 'var(--ink)',
                  }}
                >
                  {bin.label}
                </span>
                <button
                  type="button"
                  className="btn sm soft icon"
                  style={{ width: 28, minHeight: 28, padding: 0 }}
                  aria-label={`${bin.label} গণসংখ্যা কমাও`}
                  onClick={() => updateFreq(i, freqs[i] - 1)}
                >
                  −
                </button>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={freqs[i]}
                  aria-label={`${bin.label} গণসংখ্যা`}
                  onChange={(e) => updateFreq(i, Number(e.target.value))}
                />
                <button
                  type="button"
                  className="btn sm soft icon"
                  style={{ width: 28, minHeight: 28, padding: 0 }}
                  aria-label={`${bin.label} গণসংখ্যা বাড়াও`}
                  onClick={() => updateFreq(i, freqs[i] + 1)}
                >
                  +
                </button>
                <span
                  style={{
                    textAlign: 'right',
                    fontWeight: 700,
                    color: isModal ? 'var(--sindoor)' : 'var(--ink-2)',
                  }}
                >
                  {bn(freqs[i])}
                </span>
              </div>
            )
          })}
        </div>

        {/* Live statistics readout */}
        <div className="readout">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <div className="small muted">মোট গণসংখ্যা (n)</div>
              <b style={{ color: totalN >= 30 ? 'var(--shobuj)' : 'var(--ink)' }}>{bn(totalN)}</b>
            </div>
            <div>
              <div className="small muted">গাণিতিক গড়</div>
              <b>{mean === null ? '—' : fmt(mean, 2)}</b>
            </div>
            <div>
              <div className="small muted">মধ্যক (Median)</div>
              <b>{median === null ? '—' : fmt(median, 2)}</b>
            </div>
            <div>
              <div className="small muted">প্রচুরক (Mode)</div>
              <b style={{ color: 'var(--sindoor)' }}>{modeVal === null ? '—' : fmt(modeVal, 2)}</b>
            </div>
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>
            প্রচুরক শ্রেণি:{' '}
            <b>
              {modalIndices.length === 0
                ? 'নেই'
                : modalIndices.map((idx) => BINS[idx].label).join(', ')}
            </b>
          </div>
        </div>

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? `চমৎকার! মোট গণসংখ্যা n = ${bn(totalN)} এবং প্রচুরক শ্রেণি এখন এককভাবে ৪০–৫০ (প্রচুরক ≈ ${modeVal !== null ? fmt(modeVal, 1) : '—'})।`
              : 'গণসংখ্যাগুলো এমনভাবে পরিবর্তন করো যেন প্রচুরক শ্রেণি এককভাবে ৪০–৫০ হয় এবং মোট গণসংখ্যা n ≥ ৩০ হয়!'}
          </p>
        </div>
      </div>
    </div>
  )
}
