import { useEffect, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type IdentityMode = 'sumSq' | 'diffSq'

export default function Lab03({ onSolve, solved }: LabProps) {
  const [a, setA] = useState(4)
  const [b, setB] = useState(2)
  const [mode, setMode] = useState<IdentityMode>('sumSq')
  const [rearranged, setRearranged] = useState(false)
  const [localSolved, setLocalSolved] = useState(false)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  const sum = a + b
  const diff = a - b
  const sumSq = sum * sum
  const diffSq = a * a - b * b

  // Challenge: a > b, (a+b)^2 = 100 and a^2 - b^2 = 40 -> a = 7, b = 3
  const sumOk = sumSq === 100
  const diffOk = a > b && diffSq === 40

  function updateAB(nextA: number, nextB: number) {
    setA(nextA)
    setB(nextB)
    if (nextA > nextB && (nextA + nextB) ** 2 === 100 && nextA * nextA - nextB * nextB === 40) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  const isDone = Boolean(solved) || localSolved

  // Layout for (a + b)^2
  const unitSum = Math.min(265 / sum, 34)
  const sqSide = sum * unitSum
  const ox1 = (560 - sqSide) / 2
  const oy1 = 56
  const aPx1 = a * unitSum
  const bPx1 = b * unitSum

  // Layout for a^2 - b^2
  const maxW = Math.max(a, sum)
  const unitDiff = Math.min(420 / maxW, 240 / Math.max(a, 1), 36)
  const ox2 = (560 - (rearranged ? sum * unitDiff : a * unitDiff)) / 2
  const oy2 = 72
  const aPx2 = a * unitDiff
  const bPx2 = b * unitDiff
  const diffPx2 = Math.max(0, diff) * unitDiff

  function renderGridLines(x: number, y: number, cols: number, rows: number, step: number) {
    const lines = []
    for (let i = 1; i < cols; i++) {
      lines.push(
        <line
          key={`v-${i}`}
          x1={x + i * step}
          y1={y}
          x2={x + i * step}
          y2={y + rows * step}
          stroke="var(--card)"
          strokeOpacity="0.38"
          strokeWidth="1"
        />,
      )
    }
    for (let j = 1; j < rows; j++) {
      lines.push(
        <line
          key={`h-${j}`}
          x1={x}
          y1={y + j * step}
          x2={x + cols * step}
          y2={y + j * step}
          stroke="var(--card)"
          strokeOpacity="0.38"
          strokeWidth="1"
        />,
      )
    }
    return lines
  }

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 560 400" role="img" aria-label="বীজগাণিতিক অভেদের ক্ষেত্রফল টাইলস">
          {mode === 'sumSq' ? (
            <g>
              <text
                x="280"
                y="24"
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
              >
                (a + b)² = a² + ২ab + b²
              </text>

              {/* Top dimension labels */}
              <text
                x={ox1 + aPx1 / 2}
                y={oy1 - 10}
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                style={{ fill: 'var(--sindoor)' }}
              >
                a = {bn(a)}
              </text>
              <text
                x={ox1 + aPx1 + bPx1 / 2}
                y={oy1 - 10}
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                style={{ fill: 'var(--shobuj)' }}
              >
                b = {bn(b)}
              </text>

              {/* Left dimension labels */}
              <text
                x={ox1 - 12}
                y={oy1 + aPx1 / 2 + 5}
                textAnchor="end"
                fontSize="14"
                fontWeight="700"
                style={{ fill: 'var(--sindoor)' }}
              >
                a = {bn(a)}
              </text>
              <text
                x={ox1 - 12}
                y={oy1 + aPx1 + bPx1 / 2 + 5}
                textAnchor="end"
                fontSize="14"
                fontWeight="700"
                style={{ fill: 'var(--shobuj)' }}
              >
                b = {bn(b)}
              </text>

              {/* Tile 1: a^2 */}
              <rect
                x={ox1}
                y={oy1}
                width={aPx1}
                height={aPx1}
                rx="4"
                fill="var(--sindoor)"
                fillOpacity="0.86"
                stroke="var(--card)"
                strokeWidth="2.5"
              />
              {renderGridLines(ox1, oy1, a, a, unitSum)}
              <text
                x={ox1 + aPx1 / 2}
                y={oy1 + aPx1 / 2 - 4}
                textAnchor="middle"
                fontSize="16"
                fontWeight="800"
                style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
              >
                a²
              </text>
              <text
                x={ox1 + aPx1 / 2}
                y={oy1 + aPx1 / 2 + 16}
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                style={{ fill: '#fff' }}
              >
                = {bn(a * a)}
              </text>

              {/* Tile 2: top-right ab */}
              <rect
                x={ox1 + aPx1}
                y={oy1}
                width={bPx1}
                height={aPx1}
                rx="4"
                fill="var(--holud)"
                fillOpacity="0.92"
                stroke="var(--card)"
                strokeWidth="2.5"
              />
              {renderGridLines(ox1 + aPx1, oy1, b, a, unitSum)}
              <text
                x={ox1 + aPx1 + bPx1 / 2}
                y={oy1 + aPx1 / 2 + 5}
                textAnchor="middle"
                fontSize={bPx1 < 40 ? 11 : 14}
                fontWeight="700"
                style={{ fill: '#2a1a00', fontFamily: 'var(--f-disp)' }}
              >
                ab={bn(a * b)}
              </text>

              {/* Tile 3: bottom-left ab */}
              <rect
                x={ox1}
                y={oy1 + aPx1}
                width={aPx1}
                height={bPx1}
                rx="4"
                fill="var(--holud)"
                fillOpacity="0.92"
                stroke="var(--card)"
                strokeWidth="2.5"
              />
              {renderGridLines(ox1, oy1 + aPx1, a, b, unitSum)}
              <text
                x={ox1 + aPx1 / 2}
                y={oy1 + aPx1 + bPx1 / 2 + 5}
                textAnchor="middle"
                fontSize={bPx1 < 34 ? 11 : 14}
                fontWeight="700"
                style={{ fill: '#2a1a00', fontFamily: 'var(--f-disp)' }}
              >
                ab = {bn(a * b)}
              </text>

              {/* Tile 4: b^2 */}
              <rect
                x={ox1 + aPx1}
                y={oy1 + aPx1}
                width={bPx1}
                height={bPx1}
                rx="4"
                fill="var(--shobuj)"
                fillOpacity="0.9"
                stroke="var(--card)"
                strokeWidth="2.5"
              />
              {renderGridLines(ox1 + aPx1, oy1 + aPx1, b, b, unitSum)}
              <text
                x={ox1 + aPx1 + bPx1 / 2}
                y={oy1 + aPx1 + bPx1 / 2 + 5}
                textAnchor="middle"
                fontSize={bPx1 < 38 ? 11 : 14}
                fontWeight="700"
                style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
              >
                b²={bn(b * b)}
              </text>

              {/* Outer border */}
              <rect
                x={ox1}
                y={oy1}
                width={sqSide}
                height={sqSide}
                rx="4"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2"
              />

              {/* Bottom live sum bar */}
              <rect x="28" y="344" width="504" height="40" rx="12" fill="var(--card)" stroke="var(--line)" />
              <text
                x="280"
                y="370"
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
              >
                ({bn(a)} + {bn(b)})² = {bn(a * a)} + {bn(a * b)} + {bn(a * b)} + {bn(b * b)} = {bn(sumSq)}
              </text>
            </g>
          ) : (
            <g>
              <text
                x="280"
                y="24"
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
              >
                a² − b² = (a + b)(a − b)
              </text>

              {a <= b ? (
                <g>
                  <rect x="75" y="135" width="410" height="110" rx="16" fill="var(--holud-soft)" stroke="var(--holud)" />
                  <text
                    x="280"
                    y="182"
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="700"
                    style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
                  >
                    b² অংশটি a²-এর ভেতর থেকে কাটতে a &gt; b হতে হবে!
                  </text>
                  <text x="280" y="212" textAnchor="middle" fontSize="14" style={{ fill: 'var(--ink-2)' }}>
                    স্লাইডার দিয়ে a-কে {bn(b)}-এর চেয়ে বড় করো (এখন a = {bn(a)}, b = {bn(b)})।
                  </text>
                </g>
              ) : (
                <g>
                  {/* Piece 1: a × (a - b) rectangle */}
                  <rect
                    x={ox2}
                    y={oy2}
                    width={aPx2}
                    height={diffPx2}
                    rx="4"
                    fill="var(--neel)"
                    fillOpacity="0.88"
                    stroke="var(--card)"
                    strokeWidth="2.5"
                    style={{ transition: 'all 0.35s ease' }}
                  />
                  {renderGridLines(ox2, oy2, a, diff, unitDiff)}
                  <text
                    x={ox2 + aPx2 / 2}
                    y={oy2 + diffPx2 / 2 + 5}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
                  >
                    a(a − b) = {bn(a * diff)}
                  </text>

                  {/* Piece 2: either bottom-left (a-b) × b OR rearranged right b × (a-b) */}
                  {!rearranged ? (
                    <g>
                      <rect
                        x={ox2}
                        y={oy2 + diffPx2}
                        width={diffPx2}
                        height={bPx2}
                        rx="4"
                        fill="var(--golapi)"
                        fillOpacity="0.88"
                        stroke="var(--card)"
                        strokeWidth="2.5"
                      />
                      {renderGridLines(ox2, oy2 + diffPx2, diff, b, unitDiff)}
                      <text
                        x={ox2 + diffPx2 / 2}
                        y={oy2 + diffPx2 + bPx2 / 2 + 5}
                        textAnchor="middle"
                        fontSize={diffPx2 < 52 ? 11 : 14}
                        fontWeight="700"
                        style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
                      >
                        b(a−b)={bn(b * diff)}
                      </text>

                      {/* Cut out b^2 corner */}
                      <rect
                        x={ox2 + diffPx2}
                        y={oy2 + diffPx2}
                        width={bPx2}
                        height={bPx2}
                        rx="4"
                        fill="var(--bad-soft)"
                        stroke="var(--bad)"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                      />
                      <text
                        x={ox2 + diffPx2 + bPx2 / 2}
                        y={oy2 + diffPx2 + bPx2 / 2 + 5}
                        textAnchor="middle"
                        fontSize={bPx2 < 46 ? 11 : 14}
                        fontWeight="700"
                        style={{ fill: 'var(--bad)' }}
                      >
                        −b² ({bn(b * b)})
                      </text>

                      {/* Side dimensions */}
                      <text
                        x={ox2 + aPx2 / 2}
                        y={oy2 - 12}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="700"
                        style={{ fill: 'var(--neel)' }}
                      >
                        a = {bn(a)}
                      </text>
                      <text
                        x={ox2 - 12}
                        y={oy2 + diffPx2 / 2 + 5}
                        textAnchor="end"
                        fontSize="13"
                        fontWeight="700"
                        style={{ fill: 'var(--neel)' }}
                      >
                        a−b = {bn(diff)}
                      </text>
                      <text
                        x={ox2 - 12}
                        y={oy2 + diffPx2 + bPx2 / 2 + 5}
                        textAnchor="end"
                        fontSize="13"
                        fontWeight="700"
                        style={{ fill: 'var(--golapi)' }}
                      >
                        b = {bn(b)}
                      </text>
                    </g>
                  ) : (
                    <g>
                      <rect
                        x={ox2 + aPx2}
                        y={oy2}
                        width={bPx2}
                        height={diffPx2}
                        rx="4"
                        fill="var(--golapi)"
                        fillOpacity="0.88"
                        stroke="var(--card)"
                        strokeWidth="2.5"
                      />
                      {renderGridLines(ox2 + aPx2, oy2, b, diff, unitDiff)}
                      <text
                        x={ox2 + aPx2 + bPx2 / 2}
                        y={oy2 + diffPx2 / 2 + 5}
                        textAnchor="middle"
                        fontSize={bPx2 < 52 ? 11 : 14}
                        fontWeight="700"
                        style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
                      >
                        {bn(b * diff)}
                      </text>

                      {/* Combined outer border */}
                      <rect
                        x={ox2}
                        y={oy2}
                        width={aPx2 + bPx2}
                        height={diffPx2}
                        rx="4"
                        fill="none"
                        stroke="var(--ink)"
                        strokeWidth="2"
                      />

                      {/* Dimensions of combined rectangle */}
                      <text
                        x={ox2 + aPx2 / 2}
                        y={oy2 - 12}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="700"
                        style={{ fill: 'var(--neel)' }}
                      >
                        a = {bn(a)}
                      </text>
                      <text
                        x={ox2 + aPx2 + bPx2 / 2}
                        y={oy2 - 12}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="700"
                        style={{ fill: 'var(--golapi)' }}
                      >
                        b = {bn(b)}
                      </text>
                      <text
                        x={ox2 + (aPx2 + bPx2) / 2}
                        y={oy2 + diffPx2 + 24}
                        textAnchor="middle"
                        fontSize="15"
                        fontWeight="700"
                        style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
                      >
                        মোট দৈর্ঘ্য = a + b = {bn(sum)}
                      </text>
                      <text
                        x={ox2 - 12}
                        y={oy2 + diffPx2 / 2 + 5}
                        textAnchor="end"
                        fontSize="13"
                        fontWeight="700"
                        style={{ fill: 'var(--ink)' }}
                      >
                        a−b = {bn(diff)}
                      </text>
                    </g>
                  )}

                  {/* Bottom live formula */}
                  <rect x="28" y="344" width="504" height="40" rx="12" fill="var(--card)" stroke="var(--line)" />
                  <text
                    x="280"
                    y="370"
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="700"
                    style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
                  >
                    {bn(a)}² − {bn(b)}² = ({bn(a)} + {bn(b)})({bn(a)} − {bn(b)}) = {bn(sum)} × {bn(diff)} ={' '}
                    {bn(diffSq)}
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${mode === 'sumSq' ? 'on' : ''}`}
            onClick={() => setMode('sumSq')}
          >
            (a + b)² বর্গক্ষেত্র
          </button>
          <button
            type="button"
            className={`chip ${mode === 'diffSq' ? 'on' : ''}`}
            onClick={() => setMode('diffSq')}
          >
            a² − b² বিচ্ছেদ
          </button>
        </div>

        {mode === 'diffSq' && a > b && (
          <button
            type="button"
            className={`btn sm ${rearranged ? 'green' : 'gold'}`}
            onClick={() => setRearranged((v) => !v)}
          >
            {rearranged ? '✂️ কাটা বর্গে ফিরে যাও' : '🧩 (a+b)(a−b) আয়তক্ষেত্রে সাজাও!'}
          </button>
        )}

        <div className="ctrl">
          <label htmlFor="lab03-a">
            <span>বাহু a-এর মান</span>
            <output>{bn(a)}</output>
          </label>
          <input
            id="lab03-a"
            type="range"
            min={2}
            max={8}
            step={1}
            value={a}
            onChange={(e) => updateAB(Number(e.target.value), b)}
          />
        </div>

        <div className="ctrl">
          <label htmlFor="lab03-b">
            <span>বাহু b-এর মান</span>
            <output>{bn(b)}</output>
          </label>
          <input
            id="lab03-b"
            type="range"
            min={1}
            max={6}
            step={1}
            value={b}
            onChange={(e) => updateAB(a, Number(e.target.value))}
          />
        </div>

        <div className="readout">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>(a + b)² = ({bn(sum)})²</span>
            <b>{bn(sumSq)}</b>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <span>a² − b² = {bn(a * a)} − {bn(b * b)}</span>
            <b style={{ color: diffSq < 0 ? 'var(--bad)' : 'var(--neel)' }}>{bn(diffSq)}</b>
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>
            অংশগুলো: a² = {bn(a * a)}, ২ab = {bn(2 * a * b)}, b² = {bn(b * b)}
          </div>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 6 }}>
            {isDone
              ? 'বাহ্! a = ৭ এবং b = ৩ হলেই (৭+৩)² = ১০০ এবং ৭² − ৩² = ৪০ হয়।'
              : 'a ও b এমনভাবে ঠিক করো (a > b) যেন (a + b)² = ১০০ এবং a² − b² = ৪০ হয়!'}
          </p>
          <div className="row small">
            <span className="chip" style={{ background: sumOk ? 'var(--ok-soft)' : 'var(--card)' }}>
              {sumOk ? '✓' : '○'} (a+b)² = {bn(sumSq)} / ১০০
            </span>
            <span className="chip" style={{ background: diffOk ? 'var(--ok-soft)' : 'var(--card)' }}>
              {diffOk ? '✓' : '○'} a²−b² = {bn(diffSq)} / ৪০
            </span>
          </div>
        </div>

        <div className="lab-note">
          💡 <b>জ্যামিতিক প্রমাণ:</b> (a + b)² শুধু a² + b² নয়—কোণার দুটি ab আয়তক্ষেত্র মিলিয়ে আরও ২ab
          যোগ হয়!
        </div>
      </div>
    </div>
  )
}
