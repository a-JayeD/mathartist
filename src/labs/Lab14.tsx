import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

type TabKind = 'similarity' | 'symmetry'
type AxesCount = 1 | 2 | 4 | 6

interface AlponaDot {
  ring: number
  slot: number
  color: string
}

const PALETTE = [
  { id: 'sindoor', label: 'সিঁদুর', color: 'var(--sindoor)' },
  { id: 'holud', label: 'হলুদ', color: 'var(--holud)' },
  { id: 'shobuj', label: 'সবুজ', color: 'var(--shobuj)' },
  { id: 'neel', label: 'নীল', color: 'var(--neel)' },
  { id: 'golapi', label: 'গোলাপি', color: 'var(--golapi)' },
] as const

const RINGS = [36, 68, 100, 130] as const
const SLOTS = 24

const INITIAL_DOTS: AlponaDot[] = [
  { ring: 0, slot: 1, color: 'var(--holud)' },
  { ring: 1, slot: 2, color: 'var(--sindoor)' },
  { ring: 2, slot: 1, color: 'var(--shobuj)' },
  { ring: 3, slot: 0, color: 'var(--golapi)' },
]

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

function getSymmetricSlots(slot: number, axes: AxesCount): number[] {
  const out = new Set<number>()
  const norm = (v: number) => ((v % SLOTS) + SLOTS) % SLOTS
  if (axes === 1) {
    out.add(norm(slot))
    out.add(norm(-slot))
  } else {
    const step = SLOTS / axes
    for (let i = 0; i < axes; i++) {
      out.add(norm(slot + i * step))
      out.add(norm(-slot + i * step))
    }
  }
  return Array.from(out)
}

export default function Lab14({ onSolve, solved }: LabProps) {
  const [tab, setTab] = useState<TabKind>('similarity')
  const [k, setK] = useState(1.5)

  // Alpona symmetry state
  const [axes, setAxes] = useState<AxesCount>(4)
  const [activeColor, setActiveColor] = useState<string>('var(--sindoor)')
  const [dots, setDots] = useState<AlponaDot[]>(INITIAL_DOTS)

  const isChallengeMet = tab === 'similarity' && Math.abs(k - 3) < 1e-6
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

  // Similarity geometry: base right triangle (3, 4, 5), area = 6
  const u = 22
  const baseW = 4 * u
  const baseH = 3 * u
  const origAx = 34
  const origAy = 280
  const scaledDx = 192
  const scaledDy = 280
  const scaledW = baseW * k
  const scaledH = baseH * k
  const isIntK = Math.abs(k - Math.round(k)) < 1e-6

  // Build tiling copies of the base triangle inside ΔDEF
  const tiles: { points: string; upright: boolean; cx: number; cy: number; num: number }[] = []
  let tileCounter = 0
  const maxGrid = 3
  for (let r = 0; r < maxGrid; r++) {
    for (let c = 0; c < maxGrid; c++) {
      const x = scaledDx + c * baseW
      const y = scaledDy - r * baseH
      // Upright triangle
      if (c + r < Math.ceil(k)) {
        tileCounter += 1
        tiles.push({
          points: `${x},${y} ${x + baseW},${y} ${x},${y - baseH}`,
          upright: true,
          cx: x + baseW / 3,
          cy: y - baseH / 3,
          num: tileCounter,
        })
      }
      // Inverted triangle
      if (c + r + 1 < Math.ceil(k)) {
        tileCounter += 1
        tiles.push({
          points: `${x + baseW},${y} ${x + baseW},${y - baseH} ${x},${y - baseH}`,
          upright: false,
          cx: x + (2 * baseW) / 3,
          cy: y - (2 * baseH) / 3,
          num: tileCounter,
        })
      }
    }
  }

  // Toggle or place a dot on the alpona grid
  const handleDotClick = (ring: number, slot: number) => {
    setDots((prev) => {
      // If any existing dot already covers (ring, slot) under current symmetry, remove it
      const existingIdx = prev.findIndex(
        (d) => d.ring === ring && getSymmetricSlots(d.slot, axes).includes(slot)
      )
      if (existingIdx !== -1) {
        return prev.filter((_, i) => i !== existingIdx)
      }
      return [...prev, { ring, slot, color: activeColor }]
    })
  }

  // Expand painted dots across symmetry axes
  const paintedMap = new Map<string, string>()
  for (const d of dots) {
    for (const s of getSymmetricSlots(d.slot, axes)) {
      paintedMap.set(`${d.ring}:${s}`, d.color)
    }
  }

  const cx = 270
  const cy = 172

  return (
    <div className="lab">
      <div className="lab-stage">
        {tab === 'similarity' ? (
          <svg viewBox="0 0 540 340" role="img" aria-label="সদৃশ ত্রিভুজ ও ক্ষেত্রফলের অনুপাত">
            <defs>
              <clipPath id="l14-scaled-clip">
                <polygon
                  points={`${scaledDx},${scaledDy} ${scaledDx + scaledW},${scaledDy} ${scaledDx},${scaledDy - scaledH}`}
                />
              </clipPath>
            </defs>

            {/* Original Triangle ABC */}
            <g>
              <polygon
                points={`${origAx},${origAy} ${origAx + baseW},${origAy} ${origAx},${origAy - baseH}`}
                fill="var(--holud)"
                fillOpacity="0.35"
                stroke="var(--neel)"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {/* Right angle mark */}
              <rect
                x={origAx}
                y={origAy - 11}
                width="11"
                height="11"
                fill="none"
                stroke="var(--neel)"
                strokeWidth="1.6"
              />
              {/* Angle arcs */}
              <path
                d={`M ${origAx + baseW - 18} ${origAy} A 18 18 0 0 1 ${origAx + baseW - 14.4} ${origAy - 10.8}`}
                fill="none"
                stroke="var(--sindoor)"
                strokeWidth="2.2"
              />
              <text x={origAx - 12} y={origAy + 14} fontSize="13" fontWeight="700" fill="var(--neel)">
                A
              </text>
              <text x={origAx + baseW + 4} y={origAy + 14} fontSize="13" fontWeight="700" fill="var(--neel)">
                B
              </text>
              <text x={origAx - 12} y={origAy - baseH - 6} fontSize="13" fontWeight="700" fill="var(--neel)">
                C
              </text>
              <text x={origAx + baseW / 2} y={origAy + 20} textAnchor="middle" fontSize="12.5" fontWeight="700">
                ৪
              </text>
              <text x={origAx - 14} y={origAy - baseH / 2 + 4} textAnchor="middle" fontSize="12.5" fontWeight="700">
                ৩
              </text>
              <text
                x={origAx + baseW / 2 + 12}
                y={origAy - baseH / 2 - 6}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="700"
                fill="var(--ink-2)"
              >
                ৫
              </text>
              <text x={origAx + baseW / 2} y="42" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="var(--neel)">
                মূল ΔABC
              </text>
              <text x={origAx + baseW / 2} y="60" textAnchor="middle" fontSize="12" fill="var(--ink-2)">
                ক্ষেত্রফল = ৬ বর্গ একক
              </text>
            </g>

            {/* Arrow showing scale k */}
            <g>
              <line
                x1="138"
                y1="230"
                x2="178"
                y2="230"
                stroke="var(--sindoor)"
                strokeWidth="2.4"
                strokeDasharray="4 3"
              />
              <polygon points="182,230 172,224 172,236" fill="var(--sindoor)" />
              <text x="158" y="218" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--sindoor)">
                ×{fmt(k, 2)}
              </text>
            </g>

            {/* Scaled Triangle DEF with tiled copies inside */}
            <g clipPath="url(#l14-scaled-clip)">
              {tiles.map((tile, idx) => (
                <g key={idx}>
                  <polygon
                    points={tile.points}
                    fill={tile.upright ? 'var(--holud)' : 'var(--sindoor)'}
                    fillOpacity={tile.upright ? '0.32' : '0.24'}
                    stroke="var(--card)"
                    strokeWidth="1.6"
                  />
                  {isIntK && (
                    <text
                      x={tile.cx}
                      y={tile.cy + 5}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="var(--ink)"
                    >
                      {bn(tile.num)}
                    </text>
                  )}
                </g>
              ))}
            </g>

            {/* Scaled triangle border & labels */}
            <polygon
              points={`${scaledDx},${scaledDy} ${scaledDx + scaledW},${scaledDy} ${scaledDx},${scaledDy - scaledH}`}
              fill="none"
              stroke="var(--sindoor)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect
              x={scaledDx}
              y={scaledDy - 12}
              width="12"
              height="12"
              fill="none"
              stroke="var(--sindoor)"
              strokeWidth="1.8"
            />
            <text x={scaledDx - 13} y={scaledDy + 15} fontSize="13.5" fontWeight="700" fill="var(--sindoor)">
              D
            </text>
            <text
              x={scaledDx + scaledW + 5}
              y={scaledDy + 15}
              fontSize="13.5"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              E
            </text>
            <text
              x={scaledDx - 13}
              y={scaledDy - scaledH - 6}
              fontSize="13.5"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              F
            </text>

            {/* Scaled side labels */}
            <text
              x={scaledDx + scaledW / 2}
              y={scaledDy + 22}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              {fmt(4 * k, 1)}
            </text>
            <text
              x={scaledDx - 16}
              y={scaledDy - scaledH / 2 + 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              {fmt(3 * k, 1)}
            </text>
            <text
              x={scaledDx + scaledW / 2 + 16}
              y={scaledDy - scaledH / 2 - 8}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--sindoor)"
            >
              {fmt(5 * k, 1)}
            </text>

            {/* Top banner badge */}
            <rect
              x="218"
              y="18"
              width="292"
              height="44"
              rx="12"
              fill="var(--card)"
              stroke="var(--line)"
              strokeWidth="1.5"
            />
            <text x="364" y="37" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">
              বাহু {fmt(k, 2)} গুণ হলে ক্ষেত্রফল হয় k² = {fmt(k * k, 2)} গুণ!
            </text>
            <text x="364" y="54" textAnchor="middle" fontSize="11.5" fill="var(--ink-2)">
              {isIntK
                ? `ভিতরে হুবহু ${bn(Math.round(k * k))}টি মূল ΔABC বসেছে!`
                : `ΔDEF-এর ক্ষেত্রফল = ${fmt(6 * k * k, 2)} বর্গ একক`}
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 540 344" role="img" aria-label="আলপনা প্রতিসমতার আয়না">
            {/* Alpona circular background plate */}
            <circle cx={cx} cy={cy} r="150" fill="var(--card)" stroke="var(--holud)" strokeWidth="3" />
            <circle cx={cx} cy={cy} r="144" fill="none" stroke="var(--sindoor)" strokeWidth="1.2" strokeDasharray="5 4" />

            {/* Concentric guide rings */}
            {RINGS.map((r) => (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="var(--line)"
                strokeWidth="1"
              />
            ))}

            {/* Mirror symmetry axes */}
            {Array.from({ length: axes }, (_, i) => {
              const deg = (i * 180) / axes
              const rad = ((deg - 90) * Math.PI) / 180
              const dx = Math.cos(rad) * 154
              const dy = Math.sin(rad) * 154
              return (
                <line
                  key={i}
                  x1={cx - dx}
                  y1={cy - dy}
                  x2={cx + dx}
                  y2={cy + dy}
                  stroke="var(--neel)"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                  opacity="0.7"
                />
              )
            })}

            {/* Center alpona bindi */}
            <circle cx={cx} cy={cy} r="12" fill="var(--sindoor)" />
            <circle cx={cx} cy={cy} r="5" fill="var(--holud)" />

            {/* Interactive polar dots / alpona petals */}
            {RINGS.map((r, ringIdx) =>
              Array.from({ length: SLOTS }, (_, slot) => {
                const angleDeg = (slot * 360) / SLOTS
                const rad = ((angleDeg - 90) * Math.PI) / 180
                const px = cx + r * Math.cos(rad)
                const py = cy + r * Math.sin(rad)
                const paintedColor = paintedMap.get(`${ringIdx}:${slot}`)

                return (
                  <g
                    key={`${ringIdx}-${slot}`}
                    transform={`translate(${px}, ${py}) rotate(${angleDeg})`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleDotClick(ringIdx, slot)}
                  >
                    {paintedColor ? (
                      <>
                        {/* Alpona petal shape */}
                        <path
                          d="M 0 -13 C 8 -5, 8 7, 0 11 C -8 7, -8 -5, 0 -13 Z"
                          fill={paintedColor}
                          stroke="var(--card)"
                          strokeWidth="1.3"
                        />
                        <circle cx="0" cy="-1" r="2.5" fill="var(--card)" opacity="0.8" />
                      </>
                    ) : (
                      <circle
                        cx="0"
                        cy="0"
                        r="6.5"
                        fill="var(--paper-2)"
                        stroke="var(--line)"
                        strokeWidth="1.2"
                        opacity="0.78"
                      />
                    )}
                  </g>
                )
              })
            )}

            <text x={cx} y="336" textAnchor="middle" fontSize="12" fill="var(--ink-2)">
              যেকোনো বিন্দুতে ক্লিক করে আলপনার পাপড়ি আঁকো বা মুছে ফেলো!
            </text>
          </svg>
        )}
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${tab === 'similarity' ? 'on' : ''}`}
            onClick={() => setTab('similarity')}
          >
            সদৃশ ত্রিভুজ
          </button>
          <button
            type="button"
            className={`chip ${tab === 'symmetry' ? 'on' : ''}`}
            onClick={() => setTab('symmetry')}
          >
            প্রতিসমতার আয়না (আলপনা)
          </button>
        </div>

        {tab === 'similarity' ? (
          <>
            <div className="ctrl">
              <label htmlFor="l14-k">
                <span>স্কেল গুণক (k)</span>
                <output>{fmt(k, 2)}</output>
              </label>
              <input
                id="l14-k"
                type="range"
                min={0.5}
                max={3}
                step={0.25}
                value={k}
                onChange={(e) => setK(Number(e.target.value))}
              />
              <div className="row">
                {[0.5, 1, 2, 2.5, 3].map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`btn sm ${Math.abs(k - val) < 1e-6 ? 'primary' : 'soft'}`}
                    onClick={() => setK(val)}
                  >
                    k = {fmt(val, 1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="readout">
              <div className="small muted">সদৃশ ত্রিভুজের অনুপাত সম্পর্ক</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
                <div>
                  <div className="small muted">বাহু ও পরিসীমা</div>
                  <b>{fmt(k, 2)} গুণ</b>
                </div>
                <div>
                  <div className="small muted">ক্ষেত্রফল (k²)</div>
                  <div className="big">{fmt(k * k, 2)} গুণ</div>
                </div>
              </div>
              <div className="small muted" style={{ marginTop: 6 }}>
                ΔABC ক্ষেত্রফল = ৬ · ΔDEF ক্ষেত্রফল = {fmt(6 * k * k, 2)} বর্গ একক
              </div>
            </div>

            <div className="lab-note">
              💡 দুটি সদৃশ ত্রিভুজের অনুরূপ বাহুর অনুপাত k হলে, তাদের ক্ষেত্রফলের অনুপাত সর্বদা k² হয়!
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>
                প্রতিসম অক্ষের সংখ্যা বেছে নাও:
              </div>
              <div className="row">
                {([1, 2, 4, 6] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`btn sm ${axes === m ? 'blue' : 'soft'}`}
                    onClick={() => setAxes(m)}
                  >
                    {bn(m)} অক্ষ
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>
                আলপনার রং:
              </div>
              <div className="row">
                {PALETTE.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip ${activeColor === p.color ? 'on' : ''}`}
                    onClick={() => setActiveColor(p.color)}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: p.color,
                        display: 'inline-block',
                      }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="row">
              <button type="button" className="btn sm soft" onClick={() => setDots(INITIAL_DOTS)}>
                নমুনা আলপনা
              </button>
              <button type="button" className="btn sm soft" onClick={() => setDots([])}>
                সব মুছে ফেলো
              </button>
            </div>

            <div className="readout">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <div className="small muted">প্রতিসম অক্ষ</div>
                  <b>{bn(axes)}টি</b>
                </div>
                <div>
                  <div className="small muted">ঘূর্ণন প্রতিসমতার মাত্রা</div>
                  <b>{bn(axes)}</b>
                </div>
              </div>
              <div className="small muted" style={{ marginTop: 6 }}>
                ঘূর্ণন কোণ = ৩৬০° ÷ {bn(axes)} = {bn(Math.round(360 / axes))}° · মোট পাপড়ি: {bn(paintedMap.size)}টি
              </div>
            </div>
          </>
        )}

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'চমৎকার! স্কেল গুণক k = ৩ করলে ক্ষেত্রফল k² = ৩² = ৯ গুণ হয় — ভিতরে ঠিক ৯টি ছোট ত্রিভুজ বসেছে!'
              : '‘সদৃশ ত্রিভুজ’ ট্যাবে স্কেল গুণক k এমনভাবে ঠিক করো যেন নতুন ত্রিভুজের ক্ষেত্রফল মূল ত্রিভুজের ঠিক ৯ গুণ হয়!'}
          </p>
        </div>
      </div>
    </div>
  )
}
