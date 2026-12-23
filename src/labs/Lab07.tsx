import { useEffect, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type ConstructionId = 'bisector' | 'angle60' | 'sss'

interface StepInfo {
  title: string
  desc: string
}

interface ConstructionDef {
  id: ConstructionId
  label: string
  heading: string
  steps: readonly StepInfo[]
}

const CONSTRUCTIONS: readonly ConstructionDef[] = [
  {
    id: 'bisector',
    label: 'লম্ব সমদ্বিখণ্ডক',
    heading: 'রেখাংশ AB-এর লম্ব সমদ্বিখণ্ডক অঙ্কন',
    steps: [
      { title: 'ধাপ ১: রেখাংশ আঁকা', desc: 'স্কেল বসিয়ে নির্দিষ্ট দৈর্ঘ্যের রেখাংশ AB আঁকো।' },
      {
        title: 'ধাপ ২: A থেকে বৃত্তচাপ',
        desc: 'A-কে কেন্দ্র করে AB-এর অর্ধেকের চেয়ে বেশি ব্যাসার্ধ নিয়ে উপরে ও নিচে বৃত্তচাপ আঁকো।',
      },
      {
        title: 'ধাপ ৩: B থেকে বৃত্তচাপ',
        desc: 'একই ব্যাসার্ধ নিয়ে B-কে কেন্দ্র করে বৃত্তচাপ আঁকো—যেন আগের চাপকে P ও Q বিন্দুতে ছেদ করে।',
      },
      {
        title: 'ধাপ ৪: P ও Q যোগ করা',
        desc: 'স্কেল দিয়ে P ও Q যোগ করো। রেখাটি AB-কে মধ্যবিন্দু M-এ ছেদ করে।',
      },
      {
        title: 'ধাপ ৫: যাচাই ও সমাপ্তি',
        desc: 'দেখো! AM = BM এবং ∠PMB = ৯০°। অর্থাৎ PQ হলো AB-এর লম্ব সমদ্বিখণ্ডক!',
      },
    ],
  },
  {
    id: 'angle60',
    label: '৬০° কোণ অঙ্কন',
    heading: 'কম্পাস দিয়ে নিখুঁত ৬০° কোণ অঙ্কন',
    steps: [
      { title: 'ধাপ ১: রশ্মি আঁকা', desc: 'স্কেল দিয়ে যেকোনো রশ্মি OA আঁকো।' },
      {
        title: 'ধাপ ২: O থেকে প্রথম চাপ',
        desc: 'O-কে কেন্দ্র করে যেকোনো সুবিধাজনক ব্যাসার্ধ r নিয়ে বৃত্তচাপ আঁকো, যা OA-কে B বিন্দুতে ছেদ করে।',
      },
      {
        title: 'ধাপ ৩: B থেকে সমান চাপ',
        desc: 'একই ব্যাসার্ধ r বজায় রেখে B-কে কেন্দ্র করে আগের বৃত্তচাপের ওপর আরেকটি চাপ আঁকো; ছেদবিন্দু C।',
      },
      { title: 'ধাপ ৪: O ও C যোগ করা', desc: 'স্কেল দিয়ে O ও C যোগ করে রশ্মি OC আঁকো।' },
      {
        title: 'ধাপ ৫: যাচাই ও সমাপ্তি',
        desc: 'OB = OC = BC = r হওয়ায় △OBC সমবাহু ত্রিভুজ—তাই ∠AOC = ৬০°!',
      },
    ],
  },
  {
    id: 'sss',
    label: '৩ বাহু দিয়ে ত্রিভুজ',
    heading: 'তিনটি বাহু (a, b, c) দিয়ে ত্রিভুজ অঙ্কন',
    steps: [
      {
        title: 'ধাপ ১: ভূমি BC কাটা',
        desc: 'যেকোনো রশ্মি BE থেকে বাহু a (৫ সেমি)-এর সমান করে ভূমি BC কেটে নাও।',
      },
      {
        title: 'ধাপ ২: B থেকে c ব্যাসার্ধের চাপ',
        desc: 'B-কে কেন্দ্র করে বাহু c (৩.৫ সেমি)-এর সমান ব্যাসার্ধ নিয়ে BC-এর ওপরে একটি বৃত্তচাপ আঁকো।',
      },
      {
        title: 'ধাপ ৩: C থেকে b ব্যাসার্ধের চাপ',
        desc: 'C-কে কেন্দ্র করে বাহু b (৪ সেমি)-এর সমান ব্যাসার্ধ নিয়ে আগের চাপের ওপর আরেকটি চাপ আঁকো; ছেদবিন্দু A।',
      },
      { title: 'ধাপ ৪: বাহু যোগ করা', desc: 'স্কেল দিয়ে A, B এবং A, C যোগ করো।' },
      {
        title: 'ধাপ ৫: যাচাই ও সমাপ্তি',
        desc: 'নিখুঁত △ABC তৈরি হয়েছে—যার বাহুগুলো যথাক্রমে a = ৫, b = ৪ এবং c = ৩.৫ সেমি!',
      },
    ],
  },
]

function polarPt(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function arcPathDeg(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = polarPt(cx, cy, r, startDeg)
  const e = polarPt(cx, cy, r, endDeg)
  const delta = endDeg - startDeg
  const large = Math.abs(delta) > 180 ? 1 : 0
  const sweep = delta >= 0 ? 1 : 0
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`
}

/** Draws a playful stylized virtual compass with needle at (cx, cy) and pencil tip at (px, py). */
function CompassTool({ cx, cy, px, py }: { cx: number; cy: number; px: number; py: number }) {
  const mx = (cx + px) / 2
  const my = (cy + py) / 2
  const dx = px - cx
  const dy = py - cy
  const d = Math.hypot(dx, dy) || 1
  // Hinge sits perpendicular above the midpoint
  const nx = -dy / d
  const ny = dx / d
  const sign = ny < 0 ? 1 : -1
  const lift = Math.max(55, d * 0.48)
  const hx = mx + nx * lift * sign
  const hy = my + ny * lift * sign

  return (
    <g pointerEvents="none" opacity="0.9">
      {/* Needle leg */}
      <line x1={hx} y1={hy} x2={cx} y2={cy} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="3.5" fill="var(--ink)" />
      {/* Pencil leg */}
      <line x1={hx} y1={hy} x2={px} y2={py} stroke="var(--sindoor)" strokeWidth="4" strokeLinecap="round" />
      <circle cx={px} cy={py} r="4.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="1.5" />
      {/* Top hinge & handle */}
      <circle cx={hx} cy={hy} r="8" fill="var(--holud)" stroke="var(--ink)" strokeWidth="2" />
      <line
        x1={hx}
        y1={hy - 8}
        x2={hx}
        y2={hy - 22}
        stroke="var(--ink)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  )
}

export default function Lab07({ onSolve, solved }: LabProps) {
  const [activeId, setActiveId] = useState<ConstructionId>('bisector')
  const [step, setStep] = useState(1)
  const [animT, setAnimT] = useState(1)
  const [autoPlay, setAutoPlay] = useState(false)
  const [completedIds, setCompletedIds] = useState<ConstructionId[]>([])
  const [localSolved, setLocalSolved] = useState(false)
  const firedRef = useRef(Boolean(solved))

  const def = CONSTRUCTIONS.find((c) => c.id === activeId) ?? CONSTRUCTIONS[0]
  const totalSteps = def.steps.length

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  // Animate each step smoothly from 0 -> 1 inside rAF callback
  useEffect(() => {
    let rafId = 0
    const start = performance.now()
    const duration = 560
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setAnimT(eased)
      if (p < 1) rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [activeId, step])

  // Auto-play stepping inside timer callback
  useEffect(() => {
    if (!autoPlay || step >= totalSteps) return
    const id = window.setTimeout(() => {
      const next = Math.min(totalSteps, step + 1)
      setAnimT(0)
      setStep(next)
      if (next >= totalSteps) {
        setAutoPlay(false)
        setCompletedIds((prev) => (prev.includes(activeId) ? prev : [...prev, activeId]))
        setLocalSolved(true)
        if (!firedRef.current && !solved) {
          firedRef.current = true
          onSolve?.()
        }
      }
    }, 1500)
    return () => window.clearTimeout(id)
  }, [autoPlay, step, totalSteps, activeId, solved, onSolve])

  function goToStep(next: number) {
    const clamped = Math.max(1, Math.min(totalSteps, next))
    setAnimT(0)
    setStep(clamped)
    if (clamped === totalSteps) {
      setCompletedIds((prev) => (prev.includes(activeId) ? prev : [...prev, activeId]))
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function switchConstruction(id: ConstructionId) {
    setAutoPlay(false)
    setActiveId(id)
    setAnimT(0)
    setStep(1)
  }

  function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  const prog = (s: number) => (step > s ? 1 : step === s ? animT : 0)
  const isDone = Boolean(solved) || localSolved

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 560 390" role="img" aria-label={def.heading}>
          {/* Subtle drafting grid */}
          <defs>
            <pattern id="lab07-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill="var(--ink-3)" fillOpacity="0.22" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="560" height="390" fill="url(#lab07-grid)" />

          {/* Title banner */}
          <text
            x="280"
            y="26"
            textAnchor="middle"
            fontSize="16"
            fontWeight="800"
            style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
          >
            {def.heading}
          </text>

          {/* ================= BISECTOR ================= */}
          {activeId === 'bisector' && (() => {
            const ax = 140
            const bx = 420
            const y = 212
            const r = 175
            const px = 280
            const py = 107
            const qx = 280
            const qy = 317

            const p1 = prog(1)
            const p2 = prog(2)
            const p3 = prog(3)
            const p4 = prog(4)
            const p5 = prog(5)

            const aEndDeg = lerp(-52, 52, p2)
            const bEndDeg = lerp(128, 232, p3)
            const compA = polarPt(ax, y, r, aEndDeg)
            const compB = polarPt(bx, y, r, bEndDeg)

            return (
              <g>
                {/* Step 1: Segment AB */}
                <line
                  x1={ax}
                  y1={y}
                  x2={lerp(ax, bx, p1)}
                  y2={y}
                  stroke="var(--ink)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle cx={ax} cy={y} r="5" fill="var(--ink)" />
                <text x={ax - 16} y={y + 6} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                  A
                </text>
                {p1 > 0.85 && (
                  <>
                    <circle cx={bx} cy={y} r="5" fill="var(--ink)" />
                    <text x={bx + 10} y={y + 6} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                      B
                    </text>
                  </>
                )}

                {/* Step 2: Arc from A */}
                {p2 > 0.01 && (
                  <path
                    d={arcPathDeg(ax, y, r, -52, aEndDeg)}
                    fill="none"
                    stroke="var(--neel)"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                  />
                )}
                {step === 2 && <CompassTool cx={ax} cy={y} px={compA.x} py={compA.y} />}

                {/* Step 3: Arc from B */}
                {p3 > 0.01 && (
                  <path
                    d={arcPathDeg(bx, y, r, 128, bEndDeg)}
                    fill="none"
                    stroke="var(--sindoor)"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                  />
                )}
                {step === 3 && <CompassTool cx={bx} cy={y} px={compB.x} py={compB.y} />}

                {/* Intersection points P & Q */}
                {p3 > 0.88 && (
                  <g>
                    <circle cx={px} cy={py} r="5.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2" />
                    <text x={px + 12} y={py - 6} fontSize="15" fontWeight="800" style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}>
                      P
                    </text>
                    <circle cx={qx} cy={qy} r="5.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2" />
                    <text x={qx + 12} y={qy + 16} fontSize="15" fontWeight="800" style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}>
                      Q
                    </text>
                  </g>
                )}

                {/* Step 4: Perpendicular bisector line PQ */}
                {p4 > 0.01 && (
                  <line
                    x1={px}
                    y1={76}
                    x2={qx}
                    y2={lerp(76, 348, p4)}
                    stroke="var(--shobuj)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                )}
                {p4 > 0.6 && (
                  <>
                    <circle cx={280} cy={y} r="5.5" fill="var(--shobuj)" stroke="var(--card)" strokeWidth="2" />
                    <text x={290} y={y + 20} fontSize="15" fontWeight="800" style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}>
                      M
                    </text>
                  </>
                )}

                {/* Step 5: Right angle & equal tick marks */}
                {p5 > 0.2 && (
                  <g opacity={p5}>
                    <path
                      d={`M ${280} ${y - 18} L ${298} ${y - 18} L ${298} ${y}`}
                      fill="none"
                      stroke="var(--shobuj)"
                      strokeWidth="2.5"
                    />
                    <text x={306} y={y - 10} fontSize="13" fontWeight="800" style={{ fill: 'var(--shobuj)' }}>
                      ৯০°
                    </text>
                    {/* Equal segment tick marks on AM and BM */}
                    <line x1={206} y1={y - 7} x2={212} y2={y + 7} stroke="var(--holud)" strokeWidth="3" />
                    <line x1={346} y1={y - 7} x2={352} y2={y + 7} stroke="var(--holud)" strokeWidth="3" />
                    <rect x="148" y="352" width="264" height="28" rx="14" fill="var(--ok-soft)" stroke="var(--shobuj)" />
                    <text
                      x="280"
                      y="371"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
                    >
                      ✓ AM = BM এবং PQ ⊥ AB প্রমাণিত!
                    </text>
                  </g>
                )}
              </g>
            )
          })()}

          {/* ================= 60 DEGREE ANGLE ================= */}
          {activeId === 'angle60' && (() => {
            const ox = 132
            const oy = 304
            const r = 172
            const bx = ox + r
            const by = oy
            const cx = ox + r * 0.5
            const cy = oy - r * (Math.sqrt(3) / 2)
            const rayEndX = ox + 265 * 0.5
            const rayEndY = oy - 265 * (Math.sqrt(3) / 2)

            const p1 = prog(1)
            const p2 = prog(2)
            const p3 = prog(3)
            const p4 = prog(4)
            const p5 = prog(5)

            const oEndDeg = lerp(8, -82, p2)
            const bEndDeg = lerp(-98, -142, p3)
            const compO = polarPt(ox, oy, r, oEndDeg)
            const compB = polarPt(bx, by, r, bEndDeg)

            return (
              <g>
                {/* Step 1: Ray OA */}
                <line
                  x1={ox}
                  y1={oy}
                  x2={lerp(ox, 470, p1)}
                  y2={oy}
                  stroke="var(--ink)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle cx={ox} cy={oy} r="5.5" fill="var(--ink)" />
                <text x={ox - 18} y={oy + 6} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                  O
                </text>
                {p1 > 0.85 && (
                  <text x={476} y={oy + 5} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                    A
                  </text>
                )}

                {/* Step 2: Arc from O */}
                {p2 > 0.01 && (
                  <path
                    d={arcPathDeg(ox, oy, r, 8, oEndDeg)}
                    fill="none"
                    stroke="var(--neel)"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}
                {p2 > 0.2 && (
                  <>
                    <circle cx={bx} cy={by} r="5.5" fill="var(--neel)" stroke="var(--card)" strokeWidth="2" />
                    <text x={bx + 6} y={by + 22} fontSize="15" fontWeight="800" style={{ fill: 'var(--neel)', fontFamily: 'var(--f-disp)' }}>
                      B
                    </text>
                  </>
                )}
                {step === 2 && <CompassTool cx={ox} cy={oy} px={compO.x} py={compO.y} />}

                {/* Step 3: Arc from B with same radius r */}
                {p3 > 0.01 && (
                  <path
                    d={arcPathDeg(bx, by, r, -98, bEndDeg)}
                    fill="none"
                    stroke="var(--sindoor)"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}
                {step === 3 && <CompassTool cx={bx} cy={by} px={compB.x} py={compB.y} />}
                {p3 > 0.72 && (
                  <>
                    <circle cx={cx} cy={cy} r="5.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2" />
                    <text x={cx - 18} y={cy - 8} fontSize="15" fontWeight="800" style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}>
                      C
                    </text>
                  </>
                )}

                {/* Step 4: Ray OC */}
                {p4 > 0.01 && (
                  <line
                    x1={ox}
                    y1={oy}
                    x2={lerp(ox, rayEndX, p4)}
                    y2={lerp(oy, rayEndY, p4)}
                    stroke="var(--shobuj)"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                  />
                )}

                {/* Step 5: Verification */}
                {p5 > 0.2 && (
                  <g opacity={p5}>
                    {/* Dashed side BC to highlight equilateral triangle */}
                    <line
                      x1={bx}
                      y1={by}
                      x2={cx}
                      y2={cy}
                      stroke="var(--holud)"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                    <path
                      d={`M ${ox} ${oy} L ${ox + 56} ${oy} A 56 56 0 0 0 ${ox + 28} ${oy - 48.5} Z`}
                      fill="var(--shobuj)"
                      fillOpacity="0.32"
                      stroke="var(--shobuj)"
                      strokeWidth="2"
                    />
                    <text
                      x={ox + 72}
                      y={oy - 22}
                      fontSize="17"
                      fontWeight="800"
                      style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
                    >
                      ৬০°
                    </text>
                    <rect x="122" y="346" width="316" height="28" rx="14" fill="var(--ok-soft)" stroke="var(--shobuj)" />
                    <text
                      x="280"
                      y="365"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
                    >
                      ✓ OB = OC = BC ⇒ সমবাহু △OBC ⇒ ∠AOC = ৬০°!
                    </text>
                  </g>
                )}
              </g>
            )
          })()}

          {/* ================= SSS TRIANGLE ================= */}
          {activeId === 'sss' && (() => {
            const bx = 148
            const by = 308
            const aLen = 240 // 5 cm
            const bLen = 192 // 4 cm
            const cLen = 168 // 3.5 cm
            const cx = bx + aLen
            const cy = by
            const ax = 250 // exact: 148 + 102
            const ay = 174.51 // exact: 308 - 133.49

            const p1 = prog(1)
            const p2 = prog(2)
            const p3 = prog(3)
            const p4 = prog(4)
            const p5 = prog(5)

            const bArcEnd = lerp(-24, -80, p2)
            const cArcEnd = lerp(-108, -162, p3)
            const compB = polarPt(bx, by, cLen, bArcEnd)
            const compC = polarPt(cx, cy, bLen, cArcEnd)

            return (
              <g>
                {/* Given side lengths box in top-left */}
                <rect x="18" y="42" width="164" height="76" rx="12" fill="var(--card)" stroke="var(--line)" />
                <text x="28" y="60" fontSize="11" fontWeight="700" style={{ fill: 'var(--ink-2)' }}>
                  প্রদত্ত তিনটি বাহু:
                </text>
                <line x1="28" y1="73" x2="128" y2="73" stroke="var(--ink)" strokeWidth="2.5" />
                <text x="134" y="77" fontSize="11" fontWeight="700" style={{ fill: 'var(--ink)' }}>
                  a = ৫
                </text>
                <line x1="28" y1="90" x2="108" y2="90" stroke="var(--sindoor)" strokeWidth="2.5" />
                <text x="114" y="94" fontSize="11" fontWeight="700" style={{ fill: 'var(--sindoor)' }}>
                  b = ৪
                </text>
                <line x1="28" y1="107" x2="98" y2="107" stroke="var(--neel)" strokeWidth="2.5" />
                <text x="104" y="111" fontSize="11" fontWeight="700" style={{ fill: 'var(--neel)' }}>
                  c = ৩.৫
                </text>

                {/* Step 1: Ray BE and segment BC = a */}
                <line
                  x1={bx}
                  y1={by}
                  x2={lerp(bx, 472, p1)}
                  y2={by}
                  stroke="var(--ink-3)"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                />
                <line
                  x1={bx}
                  y1={by}
                  x2={lerp(bx, cx, p1)}
                  y2={by}
                  stroke="var(--ink)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                <circle cx={bx} cy={by} r="5" fill="var(--ink)" />
                <text x={bx - 16} y={by + 6} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                  B
                </text>
                {p1 > 0.85 && (
                  <>
                    <circle cx={cx} cy={cy} r="5" fill="var(--ink)" />
                    <text x={cx + 8} y={cy + 20} fontSize="15" fontWeight="800" style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}>
                      C
                    </text>
                    <text x={(bx + cx) / 2} y={by + 22} textAnchor="middle" fontSize="13" fontWeight="700" style={{ fill: 'var(--ink)' }}>
                      a = ৫ সেমি
                    </text>
                    <text x={476} y={by + 5} fontSize="13" fontWeight="700" style={{ fill: 'var(--ink-3)' }}>
                      E
                    </text>
                  </>
                )}

                {/* Step 2: Arc from B with radius c */}
                {p2 > 0.01 && (
                  <path
                    d={arcPathDeg(bx, by, cLen, -24, bArcEnd)}
                    fill="none"
                    stroke="var(--neel)"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}
                {step === 2 && <CompassTool cx={bx} cy={by} px={compB.x} py={compB.y} />}

                {/* Step 3: Arc from C with radius b */}
                {p3 > 0.01 && (
                  <path
                    d={arcPathDeg(cx, cy, bLen, -108, cArcEnd)}
                    fill="none"
                    stroke="var(--sindoor)"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}
                {step === 3 && <CompassTool cx={cx} cy={cy} px={compC.x} py={compC.y} />}
                {p3 > 0.72 && (
                  <>
                    <circle cx={ax} cy={ay} r="6" fill="var(--shobuj)" stroke="var(--card)" strokeWidth="2" />
                    <text x={ax} y={ay - 12} textAnchor="middle" fontSize="16" fontWeight="800" style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}>
                      A
                    </text>
                  </>
                )}

                {/* Step 4: Connect AB and AC */}
                {p4 > 0.01 && (
                  <g>
                    <line
                      x1={bx}
                      y1={by}
                      x2={lerp(bx, ax, p4)}
                      y2={lerp(by, ay, p4)}
                      stroke="var(--neel)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <line
                      x1={cx}
                      y1={cy}
                      x2={lerp(cx, ax, p4)}
                      y2={lerp(cy, ay, p4)}
                      stroke="var(--sindoor)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Step 5: Shaded finished triangle */}
                {p5 > 0.15 && (
                  <g opacity={p5}>
                    <polygon
                      points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
                      fill="var(--shobuj)"
                      fillOpacity="0.16"
                    />
                    <text x={(ax + bx) / 2 - 22} y={(ay + by) / 2} fontSize="13" fontWeight="700" style={{ fill: 'var(--neel)' }}>
                      c = ৩.৫
                    </text>
                    <text x={(ax + cx) / 2 + 12} y={(ay + cy) / 2} fontSize="13" fontWeight="700" style={{ fill: 'var(--sindoor)' }}>
                      b = ৪
                    </text>
                    <rect x="132" y="348" width="296" height="28" rx="14" fill="var(--ok-soft)" stroke="var(--shobuj)" />
                    <text
                      x="280"
                      y="367"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      style={{ fill: 'var(--shobuj)', fontFamily: 'var(--f-disp)' }}
                    >
                      ✓ নির্ণেয় △ABC অঙ্কন সম্পন্ন হয়েছে!
                    </text>
                  </g>
                )}
              </g>
            )
          })()}
        </svg>
      </div>

      <div className="lab-panel">
        <div>
          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            জ্যামিতিক অঙ্কন বেছে নাও:
          </div>
          <div className="row">
            {CONSTRUCTIONS.map((c) => {
              const finished = completedIds.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`chip ${activeId === c.id ? 'on' : ''}`}
                  onClick={() => switchConstruction(c.id)}
                >
                  {finished ? '✓ ' : ''}
                  {c.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Step progress bar */}
        <div className="row">
          {def.steps.map((s, idx) => {
            const num = idx + 1
            return (
              <button
                key={s.title}
                type="button"
                className={`chip ${step === num ? 'on' : ''}`}
                style={{
                  background: step === num ? 'var(--sindoor)' : num < step ? 'var(--shobuj-soft)' : undefined,
                  color: step === num ? '#fff' : num < step ? 'var(--shobuj)' : undefined,
                }}
                onClick={() => {
                  setAutoPlay(false)
                  goToStep(num)
                }}
              >
                {bn(num)}
              </button>
            )
          })}
          <span className="small muted">
            ধাপ {bn(step)} / {bn(totalSteps)}
          </span>
        </div>

        <div className="readout">
          <div style={{ fontWeight: 800, fontFamily: 'var(--f-disp)', fontSize: 17, marginBottom: 4 }}>
            {def.steps[step - 1].title}
          </div>
          <div className="small" style={{ color: 'var(--ink-2)' }}>
            {def.steps[step - 1].desc}
          </div>
        </div>

        <div className="row">
          <button
            type="button"
            className="btn sm soft"
            disabled={step <= 1}
            onClick={() => {
              setAutoPlay(false)
              goToStep(step - 1)
            }}
          >
            ◀ আগের ধাপ
          </button>
          <button
            type="button"
            className="btn sm primary"
            disabled={step >= totalSteps}
            onClick={() => {
              setAutoPlay(false)
              goToStep(step + 1)
            }}
          >
            পরের ধাপ ▶
          </button>
          <button
            type="button"
            className={`btn sm ${autoPlay ? 'gold' : 'green'}`}
            onClick={() => {
              if (autoPlay) {
                setAutoPlay(false)
              } else {
                if (step >= totalSteps) goToStep(1)
                setAutoPlay(true)
              }
            }}
          >
            {autoPlay ? '⏸ থামাও' : '▶ স্বয়ংক্রিয়'}
          </button>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? `দারুণ! তুমি সফলভাবে ${bn(Math.max(1, completedIds.length))}টি জ্যামিতিক অঙ্কনের সব ধাপ সম্পন্ন করেছ। চাইলে বাকি অঙ্কনগুলোও চালিয়ে দেখো!`
              : 'যেকোনো একটি অঙ্কনের ধাপ ১ থেকে শেষ ধাপ ৫ পর্যন্ত সম্পূর্ণ চালিয়ে দেখো!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>কম্পাসের জাদু:</b> একই ব্যাসার্ধের বৃত্তচাপ দিয়ে সমান দূরত্ব তৈরি হয়—এই সহজ ধর্ম থেকেই
          লম্ব সমদ্বিখণ্ডক, ৬০° কোণ আর ত্রিভুজ আঁকা যায়!
        </div>
      </div>
    </div>
  )
}
