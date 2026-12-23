import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

type SeriesMode = 'ap' | 'gp'

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

const BAR_COLORS = [
  'var(--sindoor)',
  'var(--holud)',
  'var(--shobuj)',
  'var(--neel)',
  'var(--golapi)',
]

export default function Lab13({ onSolve, solved }: LabProps) {
  const [mode, setMode] = useState<SeriesMode>('ap')
  // AP state (default a=2, d=3, n=5 -> sum=40; challenge wants S_n = 77 at n=7)
  const [apA, setApA] = useState(2)
  const [apD, setApD] = useState(3)
  const [apN, setApN] = useState(5)
  const [showGauss, setShowGauss] = useState(false)

  // GP state
  const [gpA, setGpA] = useState(2)
  const [gpR, setGpR] = useState(2)
  const [gpN, setGpN] = useState(5)

  const terms: number[] =
    mode === 'ap'
      ? Array.from({ length: apN }, (_, i) => apA + i * apD)
      : Array.from({ length: gpN }, (_, i) => gpA * Math.pow(gpR, i))

  const nthTerm = terms[terms.length - 1]
  const sum =
    mode === 'ap'
      ? (apN * (2 * apA + (apN - 1) * apD)) / 2
      : gpR === 1
        ? gpA * gpN
        : (gpA * (Math.pow(gpR, gpN) - 1)) / (gpR - 1)

  const isChallengeMet = mode === 'ap' && apA === 2 && apD === 3 && apN === 7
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

  // SVG bar layout
  const W = 540
  const H = 330
  const padL = 44
  const padR = 24
  const padT = 38
  const baseY = 278
  const plotW = W - padL - padR
  const plotH = baseY - padT

  const pairHeight = mode === 'ap' ? apA + nthTerm : 0
  const maxVal =
    mode === 'ap' && showGauss
      ? Math.max(pairHeight, 1)
      : Math.max(...terms, 1)

  const count = terms.length
  const gap = count > 8 ? 6 : 10
  const barW = Math.max(18, (plotW - gap * (count - 1)) / count)

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="সমান্তর ও গুণোত্তর ধারার স্তম্ভচিত্র">
          {/* Baseline & subtle guide lines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = baseY - plotH * frac
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--ink-3)">
                  {fmt(maxVal * frac, maxVal < 10 ? 1 : 0)}
                </text>
              </g>
            )
          })}
          <line x1={padL} y1={baseY} x2={W - padR} y2={baseY} stroke="var(--ink-2)" strokeWidth="2" />

          {/* Gauss Rectangle Outline */}
          {mode === 'ap' && showGauss && (
            <g>
              <rect
                x={padL - 4}
                y={baseY - (pairHeight / maxVal) * plotH - 4}
                width={plotW + 8}
                height={(pairHeight / maxVal) * plotH + 8}
                rx="10"
                fill="none"
                stroke="var(--neel)"
                strokeWidth="2.2"
                strokeDasharray="7 5"
              />
              <text
                x={padL + plotW / 2}
                y={padT - 14}
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="var(--neel)"
              >
                গাউস আয়তক্ষেত্র: প্রস্থ {bn(apN)} × উচ্চতা ({bn(apA)} + {bn(nthTerm)} = {bn(pairHeight)}) ={' '}
                {bn(apN * pairHeight)} = ২ × Sₙ
              </text>
            </g>
          )}

          {/* Series bars */}
          {terms.map((val, idx) => {
            const x = padL + idx * (barW + gap)
            const h = (val / maxVal) * plotH
            const y = baseY - h
            const color = mode === 'ap' ? 'var(--sindoor)' : BAR_COLORS[idx % BAR_COLORS.length]

            const pairedVal = mode === 'ap' ? terms[count - 1 - idx] : 0
            const pairedH = (pairedVal / maxVal) * plotH
            const pairedY = y - pairedH

            return (
              <g key={idx}>
                {/* Inverted Gauss copy stacked on top */}
                {mode === 'ap' && showGauss && (
                  <g>
                    <rect
                      x={x}
                      y={pairedY}
                      width={barW}
                      height={Math.max(2, pairedH - 2)}
                      rx="6"
                      fill="var(--neel)"
                      opacity="0.32"
                      stroke="var(--neel)"
                      strokeWidth="1.4"
                    />
                    {pairedH > 18 && (
                      <text
                        x={x + barW / 2}
                        y={pairedY + pairedH / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="var(--neel)"
                      >
                        +{fmt(pairedVal, 0)}
                      </text>
                    )}
                  </g>
                )}

                {/* Main term block */}
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(3, h)}
                  rx="6"
                  fill={color}
                  opacity="0.88"
                />

                {/* Term value label */}
                <text
                  x={x + barW / 2}
                  y={mode === 'ap' && showGauss ? y + h / 2 + 4 : y - 7}
                  textAnchor="middle"
                  fontSize={count > 9 ? '11' : '12.5'}
                  fontWeight="700"
                  fill={mode === 'ap' && showGauss && h > 20 ? '#fff' : 'var(--ink)'}
                >
                  {fmt(val, val % 1 === 0 ? 0 : 1)}
                </text>

                {/* Term index label */}
                <text
                  x={x + barW / 2}
                  y={baseY + 18}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="var(--ink-2)"
                >
                  পদ {bn(idx + 1)}
                </text>
              </g>
            )
          })}

          {/* Bottom title caption */}
          <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--ink-2)">
            {mode === 'ap'
              ? `সমান্তর ধারা: প্রতিটি ধাপে +${bn(apD)} করে বাড়ছে`
              : `গুণোত্তর ধারা: প্রতিটি ধাপে ×${fmt(gpR, 1)} গুণ হচ্ছে`}
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${mode === 'ap' ? 'on' : ''}`}
            onClick={() => setMode('ap')}
          >
            সমান্তর ধারা (AP)
          </button>
          <button
            type="button"
            className={`chip ${mode === 'gp' ? 'on' : ''}`}
            onClick={() => setMode('gp')}
          >
            গুণোত্তর ধারা (GP)
          </button>
        </div>

        {mode === 'ap' ? (
          <>
            <div className="ctrl">
              <label htmlFor="l13-apa">
                <span>প্রথম পদ (a)</span>
                <output>{bn(apA)}</output>
              </label>
              <input
                id="l13-apa"
                type="range"
                min={1}
                max={10}
                value={apA}
                onChange={(e) => setApA(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l13-apd">
                <span>সাধারণ অন্তর (d)</span>
                <output>{bn(apD)}</output>
              </label>
              <input
                id="l13-apd"
                type="range"
                min={0}
                max={8}
                value={apD}
                onChange={(e) => setApD(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l13-apn">
                <span>পদসংখ্যা (n)</span>
                <output>{bn(apN)}টি পদ</output>
              </label>
              <input
                id="l13-apn"
                type="range"
                min={2}
                max={12}
                value={apN}
                onChange={(e) => setApN(Number(e.target.value))}
              />
            </div>

            <div className="row">
              <button
                type="button"
                className={`btn sm ${showGauss ? 'blue' : 'soft'}`}
                onClick={() => setShowGauss((v) => !v)}
              >
                {showGauss ? '✓ গাউস জোড়া চালু আছে' : 'গাউস জোড়া দেখাও'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="ctrl">
              <label htmlFor="l13-gpa">
                <span>প্রথম পদ (a)</span>
                <output>{bn(gpA)}</output>
              </label>
              <input
                id="l13-gpa"
                type="range"
                min={1}
                max={5}
                value={gpA}
                onChange={(e) => setGpA(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l13-gpr">
                <span>সাধারণ অনুপাত (r)</span>
                <output>{fmt(gpR, 1)}</output>
              </label>
              <input
                id="l13-gpr"
                type="range"
                min={0.5}
                max={3}
                step={0.5}
                value={gpR}
                onChange={(e) => setGpR(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l13-gpn">
                <span>পদসংখ্যা (n)</span>
                <output>{bn(gpN)}টি পদ</output>
              </label>
              <input
                id="l13-gpn"
                type="range"
                min={2}
                max={7}
                value={gpN}
                onChange={(e) => setGpN(Number(e.target.value))}
              />
            </div>
          </>
        )}

        <div className="readout">
          <div className="small muted">ধারা:</div>
          <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 8, wordBreak: 'break-word' }}>
            {terms.map((t) => fmt(t, t % 1 === 0 ? 0 : 2)).join(' + ')}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
            <div>
              <div className="small muted">{bn(count)}-তম পদ</div>
              <b>{fmt(nthTerm, 2)}</b>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="small muted">মোট সমষ্টি (Sₙ)</div>
              <div className="big">{fmt(sum, 2)}</div>
            </div>
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>
            {mode === 'ap'
              ? 'সূত্র: Sₙ = (n/২) × {২a + (n − ১)d}'
              : gpR === 1
                ? 'সূত্র: r = ১ হলে Sₙ = n·a'
                : 'সূত্র: Sₙ = a(rⁿ − ১) / (r − ১)'}
          </div>
        </div>

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'অসাধারণ! ২ + ৫ + ৮ + ১১ + ১৪ + ১৭ + ২০ = ৭৭, অর্থাৎ n = ৭টি পদের সমষ্টি ৭৭।'
              : 'সমান্তর ধারা (AP) মোডে a = ২ এবং d = ৩ রেখে পদসংখ্যা n এমনভাবে ঠিক করো যেন সমষ্টি Sₙ = ৭৭ হয়!'}
          </p>
        </div>
      </div>
    </div>
  )
}
