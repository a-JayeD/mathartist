import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

type Lab15Tab = 'pythagoras' | 'shear'

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

export default function Lab15({ onSolve, solved }: LabProps) {
  const [tab, setTab] = useState<Lab15Tab>('pythagoras')

  // Pythagoras default: a=4, b=5 -> c = sqrt(41) (not integer, so learner adjusts!)
  const [a, setA] = useState(4)
  const [b, setB] = useState(5)

  // Parallel shearing state
  const [baseLen, setBaseLen] = useState(6)
  const [heightLen, setHeightLen] = useState(5)
  const [apexX, setApexX] = useState(270)
  const [showGhost, setShowGhost] = useState(true)
  const [dragging, setDragging] = useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)

  const aSq = a * a
  const bSq = b * b
  const cSq = aSq + bSq
  const c = Math.sqrt(cSq)
  const cRounded = Math.round(c)
  const isPythagoreanTriple = cRounded * cRounded === cSq

  const isChallengeMet = tab === 'pythagoras' && isPythagoreanTriple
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

  // Pythagoras dynamic layout (total units: width = a + 2b, height = 2a + b)
  const W = 540
  const H = 360
  const s = Math.min(430 / (a + 2 * b), 296 / (2 * a + b))
  const totalPxW = (a + 2 * b) * s
  const totalPxH = (2 * a + b) * s
  const x0 = (W - totalPxW) / 2 + b * s
  const y0 = (H - totalPxH) / 2 + (a + b) * s

  const Ax = x0 + a * s
  const Ay = y0
  const Bx = x0
  const By = y0 - b * s

  // Outward square on hypotenuse BA
  const nx = b * s
  const ny = -a * s
  const C1x = Ax + nx
  const C1y = Ay + ny
  const C2x = Bx + nx
  const C2y = By + ny
  const cCenterX = (Bx + Ax + nx) / 2
  const cCenterY = (By + Ay + ny) / 2

  // Parallel shearing coordinates
  const shearU = 28
  const yBase = 284
  const yTop = yBase - heightLen * shearU
  const pAx = 270 - (baseLen * shearU) / 2
  const pBx = 270 + (baseLen * shearU) / 2
  const shearArea = 0.5 * baseLen * heightLen

  const updateApexFromClientX = (clientX: number) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (rect.width <= 0) return
    const svgX = ((clientX - rect.left) / rect.width) * W
    setApexX(Math.round(Math.max(46, Math.min(W - 46, svgX))))
  }

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (tab !== 'shear') return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    updateApexFromClientX(e.clientX)
  }

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragging || tab !== 'shear') return
    updateApexFromClientX(e.clientX)
  }

  const handlePointerUp = () => {
    setDragging(false)
  }

  return (
    <div className="lab">
      <div className="lab-stage">
        {tab === 'pythagoras' ? (
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="পিথাগোরাসের উপপাদ্যের দৃশ্যমান প্রমাণ">
            {/* Square on side a (bottom, neel) */}
            <g>
              <rect
                x={x0}
                y={y0}
                width={a * s}
                height={a * s}
                fill="var(--neel)"
                fillOpacity="0.22"
                stroke="var(--neel)"
                strokeWidth="2.4"
              />
              {Array.from({ length: a - 1 }, (_, i) => (
                <g key={`ag-${i}`} opacity="0.35">
                  <line
                    x1={x0 + (i + 1) * s}
                    y1={y0}
                    x2={x0 + (i + 1) * s}
                    y2={y0 + a * s}
                    stroke="var(--neel)"
                    strokeWidth="1"
                  />
                  <line
                    x1={x0}
                    y1={y0 + (i + 1) * s}
                    x2={x0 + a * s}
                    y2={y0 + (i + 1) * s}
                    stroke="var(--neel)"
                    strokeWidth="1"
                  />
                </g>
              ))}
              <text
                x={x0 + (a * s) / 2}
                y={y0 + (a * s) / 2 + 5}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill="var(--neel)"
              >
                a² = {bn(aSq)}
              </text>
            </g>

            {/* Square on side b (left, shobuj) */}
            <g>
              <rect
                x={x0 - b * s}
                y={By}
                width={b * s}
                height={b * s}
                fill="var(--shobuj)"
                fillOpacity="0.22"
                stroke="var(--shobuj)"
                strokeWidth="2.4"
              />
              {Array.from({ length: b - 1 }, (_, i) => (
                <g key={`bg-${i}`} opacity="0.35">
                  <line
                    x1={x0 - b * s + (i + 1) * s}
                    y1={By}
                    x2={x0 - b * s + (i + 1) * s}
                    y2={y0}
                    stroke="var(--shobuj)"
                    strokeWidth="1"
                  />
                  <line
                    x1={x0 - b * s}
                    y1={By + (i + 1) * s}
                    x2={x0}
                    y2={By + (i + 1) * s}
                    stroke="var(--shobuj)"
                    strokeWidth="1"
                  />
                </g>
              ))}
              <text
                x={x0 - (b * s) / 2}
                y={By + (b * s) / 2 + 5}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill="var(--shobuj)"
              >
                b² = {bn(bSq)}
              </text>
            </g>

            {/* Square on hypotenuse c (tilted, sindoor) */}
            <g>
              <polygon
                points={`${Bx},${By} ${Ax},${Ay} ${C1x},${C1y} ${C2x},${C2y}`}
                fill="var(--sindoor)"
                fillOpacity={isPythagoreanTriple ? '0.32' : '0.22'}
                stroke="var(--sindoor)"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <text
                x={cCenterX}
                y={cCenterY - 2}
                textAnchor="middle"
                fontSize="15.5"
                fontWeight="800"
                fill="var(--sindoor)"
              >
                c² = {bn(cSq)}
              </text>
              <text
                x={cCenterX}
                y={cCenterY + 17}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="700"
                fill="var(--ink)"
              >
                c = {isPythagoreanTriple ? bn(cRounded) : fmt(c, 2)}
              </text>
            </g>

            {/* Central Right Triangle */}
            <polygon
              points={`${x0},${y0} ${Ax},${Ay} ${Bx},${By}`}
              fill="var(--holud)"
              fillOpacity="0.45"
              stroke="var(--ink)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect
              x={x0}
              y={y0 - Math.min(12, s * 0.6)}
              width={Math.min(12, s * 0.6)}
              height={Math.min(12, s * 0.6)}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="1.6"
            />

            {/* Side labels */}
            <text x={x0 + (a * s) / 2} y={y0 - 6} textAnchor="middle" fontSize="12.5" fontWeight="700">
              a={bn(a)}
            </text>
            <text x={x0 + 16} y={y0 - (b * s) / 2 + 4} textAnchor="middle" fontSize="12.5" fontWeight="700">
              b={bn(b)}
            </text>

            {/* Triple celebratory pill */}
            {isPythagoreanTriple && (
              <g transform="translate(16, 16)">
                <rect x="0" y="0" width="186" height="30" rx="15" fill="var(--shobuj)" />
                <text x="93" y="20" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">
                  ✨ পিথাগোরীয় ত্রয়ী ({bn(a)}, {bn(b)}, {bn(cRounded)})!
                </text>
              </g>
            )}
          </svg>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="drag"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="img"
            aria-label="একই ভূমি ও একই সমান্তরাল যুগলের মধ্যে ত্রিভুজের ক্ষেত্রফল"
          >
            {/* Parallel lines */}
            <line x1="22" y1={yTop} x2={W - 22} y2={yTop} stroke="var(--neel)" strokeWidth="2.5" />
            <line x1="22" y1={yBase} x2={W - 22} y2={yBase} stroke="var(--neel)" strokeWidth="2.5" />

            {/* Parallel arrow ticks */}
            <text x="34" y={yTop - 8} fontSize="12" fontWeight="700" fill="var(--neel)">
              সমান্তরাল রেখা L₂ ∥ L₁
            </text>
            <text x="34" y={yBase + 20} fontSize="12" fontWeight="700" fill="var(--neel)">
              L₁ (ভূমি রেখা)
            </text>

            {/* Optional ghost upright triangle */}
            {showGhost && (
              <polygon
                points={`${pAx},${yBase} ${pBx},${yBase} ${270},${yTop}`}
                fill="var(--holud)"
                fillOpacity="0.18"
                stroke="var(--holud)"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            )}

            {/* Sheared Triangle ABC */}
            <polygon
              points={`${pAx},${yBase} ${pBx},${yBase} ${apexX},${yTop}`}
              fill="var(--sindoor)"
              fillOpacity="0.28"
              stroke="var(--sindoor)"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Altitude line dropping straight from C to base line */}
            <line
              x1={apexX}
              y1={yTop}
              x2={apexX}
              y2={yBase}
              stroke="var(--shobuj)"
              strokeWidth="2.2"
              strokeDasharray="5 4"
            />
            <rect
              x={apexX}
              y={yBase - 10}
              width="10"
              height="10"
              fill="none"
              stroke="var(--shobuj)"
              strokeWidth="1.5"
            />
            <text
              x={apexX + 10}
              y={(yTop + yBase) / 2 + 4}
              fontSize="13"
              fontWeight="700"
              fill="var(--shobuj)"
            >
              h = {bn(heightLen)}
            </text>

            {/* Highlighted Base AB */}
            <line x1={pAx} y1={yBase} x2={pBx} y2={yBase} stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx={pAx} cy={yBase} r="5" fill="var(--ink)" />
            <circle cx={pBx} cy={yBase} r="5" fill="var(--ink)" />
            <text x={pAx} y={yBase + 22} textAnchor="middle" fontSize="13.5" fontWeight="700">
              A
            </text>
            <text x={pBx} y={yBase + 22} textAnchor="middle" fontSize="13.5" fontWeight="700">
              B
            </text>
            <text x={(pAx + pBx) / 2} y={yBase + 22} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--sindoor)">
              ভূমি b = {bn(baseLen)}
            </text>

            {/* Draggable Apex C handle */}
            <g>
              <circle cx={apexX} cy={yTop} r="17" fill="var(--sindoor)" opacity="0.2" />
              <circle
                cx={apexX}
                cy={yTop}
                r="9"
                fill="var(--sindoor)"
                stroke="var(--card)"
                strokeWidth="2.5"
              />
              <text x={apexX} y={yTop - 16} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--sindoor)">
                ← C (টেনে সরাও) →
              </text>
            </g>

            {/* Constant area pill */}
            <rect
              x="145"
              y="314"
              width="250"
              height="34"
              rx="10"
              fill="var(--shobuj-soft)"
              stroke="var(--shobuj)"
              strokeWidth="1.5"
            />
            <text x="270" y="336" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="var(--shobuj)">
              ক্ষেত্রফল = ½ × {bn(baseLen)} × {bn(heightLen)} = {fmt(shearArea, 1)} বর্গ একক (স্থির!)
            </text>
          </svg>
        )}
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${tab === 'pythagoras' ? 'on' : ''}`}
            onClick={() => setTab('pythagoras')}
          >
            পিথাগোরাস প্রমাণ
          </button>
          <button
            type="button"
            className={`chip ${tab === 'shear' ? 'on' : ''}`}
            onClick={() => setTab('shear')}
          >
            সমান্তরাল রেখায় ত্রিভুজ
          </button>
        </div>

        {tab === 'pythagoras' ? (
          <>
            <div className="ctrl">
              <label htmlFor="l15-a">
                <span>ভূমি (a)</span>
                <output>{bn(a)} একক</output>
              </label>
              <input
                id="l15-a"
                type="range"
                min={3}
                max={8}
                step={1}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l15-b">
                <span>লম্ব (b)</span>
                <output>{bn(b)} একক</output>
              </label>
              <input
                id="l15-b"
                type="range"
                min={3}
                max={8}
                step={1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
              />
            </div>

            <div className="readout">
              <div className="small muted">বর্গক্ষেত্রগুলোর যোগফল: a² + b² = c²</div>
              <div className="big" style={{ fontSize: 22, marginTop: 4 }}>
                {bn(aSq)} + {bn(bSq)} = {bn(cSq)}
              </div>
              <div className="small" style={{ marginTop: 6 }}>
                অতিভুজ c = √{bn(cSq)} ={' '}
                <b style={{ color: isPythagoreanTriple ? 'var(--shobuj)' : 'var(--ink)' }}>
                  {isPythagoreanTriple ? `${bn(cRounded)} (পূর্ণসংখ্যা!)` : fmt(c, 3)}
                </b>
              </div>
            </div>

            <div className="lab-note">
              💡 নীল বর্গ (a²) ও সবুজ বর্গ (b²)-এর ক্ষেত্রফল যোগ করলে সবসময় লাল বর্গ (c²)-এর একদম সমান হয়!
            </div>
          </>
        ) : (
          <>
            <div className="ctrl">
              <label htmlFor="l15-apex">
                <span>শীর্ষবিন্দু C-এর অবস্থান (বাম ↔ ডান)</span>
                <output>{bn(Math.round((apexX - 270) / 10)).replace('-', '−')}</output>
              </label>
              <input
                id="l15-apex"
                type="range"
                min={46}
                max={W - 46}
                value={apexX}
                onChange={(e) => setApexX(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l15-base">
                <span>ভূমি AB (b)</span>
                <output>{bn(baseLen)} একক</output>
              </label>
              <input
                id="l15-base"
                type="range"
                min={4}
                max={10}
                value={baseLen}
                onChange={(e) => setBaseLen(Number(e.target.value))}
              />
            </div>

            <div className="ctrl">
              <label htmlFor="l15-h">
                <span>সমান্তরাল রেখার দূরত্ব (h)</span>
                <output>{bn(heightLen)} একক</output>
              </label>
              <input
                id="l15-h"
                type="range"
                min={3}
                max={7}
                value={heightLen}
                onChange={(e) => setHeightLen(Number(e.target.value))}
              />
            </div>

            <div className="row">
              <button
                type="button"
                className={`chip ${showGhost ? 'on' : ''}`}
                onClick={() => setShowGhost((v) => !v)}
              >
                {showGhost ? '✓ মূল ত্রিভুজের ছায়া চালু' : 'মূল ত্রিভুজের ছায়া দেখাও'}
              </button>
            </div>

            <div className="readout">
              <div className="small muted">ত্রিভুজটির ক্ষেত্রফল (½ × ভূমি × উচ্চতা)</div>
              <div className="big" style={{ color: 'var(--shobuj)' }}>
                {fmt(shearArea, 1)} বর্গ একক
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                C-কে যতই ডানে বা বামে টানো না কেন, ভূমি ও উচ্চতা না বদলানোয় ক্ষেত্রফল ১০০% স্থির থাকে!
              </div>
            </div>
          </>
        )}

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? `সাবাশ! (${bn(a)}, ${bn(b)}, ${bn(cRounded)}) একটি খাঁটি পিথাগোরীয় ত্রয়ী যেখানে ${bn(a)}² + ${bn(b)}² = ${bn(cRounded)}²!`
              : '‘পিথাগোরাস প্রমাণ’ ট্যাবে a ও b এমনভাবে ঠিক করো যেন অতিভুজ c একটি নিখুঁত পূর্ণসংখ্যা হয় (যেমন ৩, ৪ → ৫ বা ৬, ৮ → ১০)!'}
          </p>
        </div>
      </div>
    </div>
  )
}
