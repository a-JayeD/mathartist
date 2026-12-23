import { useEffect, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

interface EqState {
  lhsX: number
  lhsC: number
  rhsX: number
  rhsC: number
}

interface Puzzle {
  id: string
  label: string
  initial: EqState
  solution: number
}

const PUZZLES: readonly Puzzle[] = [
  { id: 'p1', label: '৩x + ৪ = ১৯', initial: { lhsX: 3, lhsC: 4, rhsX: 0, rhsC: 19 }, solution: 5 },
  { id: 'p2', label: '২x + ৩ = ১১', initial: { lhsX: 2, lhsC: 3, rhsX: 0, rhsC: 11 }, solution: 4 },
  { id: 'p3', label: '৪x − ২ = ১০', initial: { lhsX: 4, lhsC: -2, rhsX: 0, rhsC: 10 }, solution: 3 },
  { id: 'p4', label: '২x + ২ = x + ৮', initial: { lhsX: 2, lhsC: 2, rhsX: 1, rhsC: 8 }, solution: 6 },
]

function formatSide(xCoef: number, c: number): string {
  const parts: string[] = []
  if (xCoef !== 0) {
    if (xCoef === 1) parts.push('x')
    else if (xCoef === -1) parts.push('−x')
    else if (xCoef < 0) parts.push(`−${bn(Math.abs(xCoef))}x`)
    else parts.push(`${bn(xCoef)}x`)
  }
  if (c !== 0) {
    if (parts.length === 0) {
      parts.push(c < 0 ? `−${bn(Math.abs(c))}` : bn(c))
    } else {
      parts.push(c < 0 ? `− ${bn(Math.abs(c))}` : `+ ${bn(c)}`)
    }
  }
  return parts.length === 0 ? '০' : parts.join(' ')
}

function formatEq(s: EqState): string {
  return `${formatSide(s.lhsX, s.lhsC)} = ${formatSide(s.rhsX, s.rhsC)}`
}

function isIsolated(s: EqState): boolean {
  return (
    (s.lhsX === 1 && s.lhsC === 0 && s.rhsX === 0) ||
    (s.rhsX === 1 && s.rhsC === 0 && s.lhsX === 0)
  )
}

export default function Lab05({ onSolve, solved }: LabProps) {
  const [puzzleIdx, setPuzzleIdx] = useState(0)
  const [eq, setEq] = useState<EqState>(PUZZLES[0].initial)
  const [history, setHistory] = useState<Array<{ state: EqState; note: string }>>([])
  const [tilt, setTilt] = useState(0)
  const [notice, setNotice] = useState<string>('উভয় পাল্লায় একই কাজ করে x-কে একা করো!')
  const [localSolved, setLocalSolved] = useState(false)
  const tiltTimerRef = useRef<number | null>(null)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  useEffect(() => {
    return () => {
      if (tiltTimerRef.current !== null) window.clearTimeout(tiltTimerRef.current)
    }
  }, [])

  const isolated = isIsolated(eq)
  const solvedValue = eq.lhsX === 1 ? eq.rhsC : eq.lhsC

  function commitEq(next: EqState, note: string) {
    setHistory((h) => [...h, { state: eq, note }])
    setEq(next)
    if (isIsolated(next)) {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function triggerWobble(angle: number) {
    setTilt(angle)
    if (tiltTimerRef.current !== null) window.clearTimeout(tiltTimerRef.current)
    tiltTimerRef.current = window.setTimeout(() => {
      setTilt(0)
    }, 280)
  }

  function selectPuzzle(idx: number) {
    setPuzzleIdx(idx)
    setEq(PUZZLES[idx].initial)
    setHistory([])
    setNotice(`নতুন সমীকরণ: ${PUZZLES[idx].label} — দুই পাশে একই কাজ করে x আলাদা করো!`)
    triggerWobble(-5)
  }

  function applyAddConst(delta: number) {
    const next: EqState = {
      ...eq,
      lhsC: eq.lhsC + delta,
      rhsC: eq.rhsC + delta,
    }
    if (Math.abs(next.lhsC) > 40 || Math.abs(next.rhsC) > 40) {
      setNotice('সংখ্যা অনেক বড় হয়ে যাচ্ছে—ছোট মান রাখো!')
      triggerWobble(8)
      return
    }
    const label = delta > 0 ? `উভয় পাশে +${bn(delta)}` : `উভয় পাশে −${bn(Math.abs(delta))}`
    commitEq(next, label)
    setNotice(`${label} প্রয়োগ করা হয়েছে → ${formatEq(next)}`)
    triggerWobble(delta > 0 ? 4.5 : -4.5)
  }

  function applyAddX(deltaX: number) {
    const next: EqState = {
      ...eq,
      lhsX: eq.lhsX + deltaX,
      rhsX: eq.rhsX + deltaX,
    }
    if (next.lhsX < 0 || next.rhsX < 0) {
      setNotice('ঋণাত্মক x এড়াতে যে পাশে x আছে সেখান থেকেই বাদ দাও!')
      triggerWobble(-7)
      return
    }
    const label = deltaX < 0 ? `উভয় পাশ থেকে −x` : `উভয় পাশে +x`
    commitEq(next, label)
    setNotice(`${label} → ${formatEq(next)}`)
    triggerWobble(-4.5)
  }

  function applyDiv(k: number) {
    if (eq.lhsX % k !== 0 || eq.lhsC % k !== 0 || eq.rhsX % k !== 0 || eq.rhsC % k !== 0) {
      setNotice(`সব পদ ${bn(k)} দিয়ে নিঃশেষে বিভাজ্য নয়! আগে ধ্রুবক পদ সরিয়ে নাও।`)
      triggerWobble(9)
      return
    }
    const next: EqState = {
      lhsX: eq.lhsX / k,
      lhsC: eq.lhsC / k,
      rhsX: eq.rhsX / k,
      rhsC: eq.rhsC / k,
    }
    const label = `উভয় পাশকে ÷${bn(k)}`
    commitEq(next, label)
    setNotice(`${label} → ${formatEq(next)}`)
    triggerWobble(-5)
  }

  function applyMul(k: number) {
    const next: EqState = {
      lhsX: eq.lhsX * k,
      lhsC: eq.lhsC * k,
      rhsX: eq.rhsX * k,
      rhsC: eq.rhsC * k,
    }
    if (Math.abs(next.lhsC) > 40 || Math.abs(next.rhsC) > 40 || next.lhsX > 12 || next.rhsX > 12) {
      setNotice('পাল্লায় জায়গা সীমিত—ভাগ বা বিয়োগ করে ছোট করো!')
      triggerWobble(7)
      return
    }
    const label = `উভয় পাশকে ×${bn(k)}`
    commitEq(next, label)
    setNotice(`${label} → ${formatEq(next)}`)
    triggerWobble(5)
  }

  function undo() {
    if (history.length === 0) return
    const last = history[history.length - 1]
    setEq(last.state)
    setHistory((h) => h.slice(0, -1))
    setNotice('আগের ধাপে ফিরে আসা হয়েছে।')
    triggerWobble(-3)
  }

  function renderPanContents(xCount: number, cVal: number, cx: number, panTopY: number) {
    const items = []

    // Render x-boxes on left portion or centered if no constants
    const absC = Math.abs(cVal)
    const showDetailedC = absC <= 20
    const hasX = xCount > 0
    const hasC = cVal !== 0

    // x-boxes
    const xStart = hasC ? cx - 64 : cx - ((xCount - 1) * 32) / 2
    for (let i = 0; i < Math.min(xCount, 8); i++) {
      const col = i % 2
      const row = Math.floor(i / 2)
      const bx = hasC ? xStart + col * 30 - 13 : cx - ((Math.min(xCount, 4) * 32) / 2) + (i % 4) * 32 + 2
      const by = panTopY - 28 - row * 28
      items.push(
        <g key={`x-${i}`}>
          <rect
            x={bx}
            y={by}
            width="26"
            height="26"
            rx="6"
            fill="var(--sindoor)"
            stroke="var(--card)"
            strokeWidth="1.8"
          />
          <text
            x={bx + 13}
            y={by + 18}
            textAnchor="middle"
            fontSize="14"
            fontWeight="800"
            style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
          >
            x
          </text>
        </g>,
      )
    }

    // Constant unit weights
    if (hasC) {
      const isNeg = cVal < 0
      const baseX = hasX ? cx + 8 : cx - 44
      if (showDetailedC) {
        const cols = 5
        for (let i = 0; i < absC; i++) {
          const col = i % cols
          const row = Math.floor(i / cols)
          const wx = baseX + col * 18
          const wy = panTopY - 12 - row * 18
          items.push(
            <g key={`c-${i}`}>
              <circle
                cx={wx}
                cy={wy}
                r="8"
                fill={isNeg ? 'var(--golapi)' : 'var(--shobuj)'}
                stroke="var(--card)"
                strokeWidth="1.2"
              />
              <text
                x={wx}
                y={wy + 3.5}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                style={{ fill: '#fff' }}
              >
                {isNeg ? '−১' : '১'}
              </text>
            </g>,
          )
        }
      } else {
        // Compact total block when > 20
        items.push(
          <g key="c-big">
            <rect
              x={baseX}
              y={panTopY - 38}
              width="66"
              height="36"
              rx="10"
              fill={isNeg ? 'var(--golapi)' : 'var(--shobuj)'}
              stroke="var(--card)"
              strokeWidth="2"
            />
            <text
              x={baseX + 33}
              y={panTopY - 14}
              textAnchor="middle"
              fontSize="16"
              fontWeight="800"
              style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
            >
              {isNeg ? `−${bn(absC)}` : bn(absC)}
            </text>
          </g>,
        )
      }
    }

    return items
  }

  const isDone = Boolean(solved) || localSolved

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 560 390" role="img" aria-label="সমীকরণের দাঁড়িপাল্লা">
          {/* Top live equation banner */}
          <rect
            x="95"
            y="14"
            width="370"
            height="48"
            rx="16"
            fill={isolated ? 'var(--ok-soft)' : 'var(--card)'}
            stroke={isolated ? 'var(--shobuj)' : 'var(--line)'}
            strokeWidth="2"
          />
          <text
            x="280"
            y="45"
            textAnchor="middle"
            fontSize="24"
            fontWeight="800"
            style={{
              fill: isolated ? 'var(--shobuj)' : 'var(--ink)',
              fontFamily: 'var(--f-disp)',
            }}
          >
            {formatEq(eq)}
          </text>

          {/* Stand / Fulcrum base */}
          <rect x="210" y="346" width="140" height="16" rx="8" fill="var(--ink-2)" />
          <polygon points="280,192 252,346 308,346" fill="var(--holud)" stroke="var(--ink)" strokeWidth="2" />
          <circle cx="280" cy="192" r="10" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="2.5" />

          {/* Status indicator badge on stand */}
          <rect x="234" y="294" width="92" height="24" rx="12" fill="var(--card)" stroke="var(--line)" />
          <text
            x="280"
            y="310"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            style={{ fill: tilt === 0 ? 'var(--shobuj)' : 'var(--sindoor)' }}
          >
            {tilt === 0 ? '⚖️ সমান আছে' : '↕ দুলছে...'}
          </text>

          {/* Rotating Balance Beam & Pans */}
          <g
            style={{
              transformOrigin: '280px 192px',
              transform: `rotate(${tilt}deg)`,
              transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {/* Beam bar */}
            <rect x="112" y="185" width="336" height="14" rx="7" fill="var(--ink)" />
            <circle cx="132" cy="192" r="5" fill="var(--holud)" />
            <circle cx="428" cy="192" r="5" fill="var(--holud)" />

            {/* Left hanging rods & pan */}
            <line x1="132" y1="196" x2="72" y2="254" stroke="var(--ink-2)" strokeWidth="2" />
            <line x1="132" y1="196" x2="192" y2="254" stroke="var(--ink-2)" strokeWidth="2" />
            <path
              d="M 58 254 Q 132 282 206 254 Z"
              fill="var(--holud)"
              stroke="var(--ink)"
              strokeWidth="2"
            />
            {renderPanContents(eq.lhsX, eq.lhsC, 132, 252)}
            <text
              x="132"
              y="292"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
            >
              বাম পক্ষ: {formatSide(eq.lhsX, eq.lhsC)}
            </text>

            {/* Right hanging rods & pan */}
            <line x1="428" y1="196" x2="368" y2="254" stroke="var(--ink-2)" strokeWidth="2" />
            <line x1="428" y1="196" x2="488" y2="254" stroke="var(--ink-2)" strokeWidth="2" />
            <path
              d="M 354 254 Q 428 282 502 254 Z"
              fill="var(--holud)"
              stroke="var(--ink)"
              strokeWidth="2"
            />
            {renderPanContents(eq.rhsX, eq.rhsC, 428, 252)}
            <text
              x="428"
              y="292"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              style={{ fill: 'var(--ink)', fontFamily: 'var(--f-disp)' }}
            >
              ডান পক্ষ: {formatSide(eq.rhsX, eq.rhsC)}
            </text>
          </g>

          {/* Celebratory badge if isolated */}
          {isolated && (
            <g>
              <rect x="130" y="70" width="300" height="32" rx="16" fill="var(--shobuj)" />
              <text
                x="280"
                y="91"
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                style={{ fill: '#fff', fontFamily: 'var(--f-disp)' }}
              >
                🎉 সমাধান পাওয়া গেছে: x = {bn(solvedValue)}
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="lab-panel">
        <div>
          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            সমীকরণ বেছে নাও:
          </div>
          <div className="row">
            {PUZZLES.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className={`chip ${puzzleIdx === idx ? 'on' : ''}`}
                onClick={() => selectPuzzle(idx)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            উভয় পাশে একই কাজ প্রয়োগ করো:
          </div>
          <div className="row" style={{ marginBottom: 8 }}>
            <button type="button" className="btn sm soft" onClick={() => applyAddConst(-1)}>
              −১
            </button>
            <button type="button" className="btn sm soft" onClick={() => applyAddConst(-4)}>
              −৪
            </button>
            <button type="button" className="btn sm soft" onClick={() => applyAddConst(2)}>
              +২
            </button>
            <button type="button" className="btn sm soft" onClick={() => applyAddConst(1)}>
              +১
            </button>
            <button type="button" className="btn sm gold" onClick={() => applyAddX(-1)}>
              −x
            </button>
          </div>
          <div className="row">
            <button type="button" className="btn sm blue" onClick={() => applyDiv(2)}>
              ÷২
            </button>
            <button type="button" className="btn sm blue" onClick={() => applyDiv(3)}>
              ÷৩
            </button>
            <button type="button" className="btn sm blue" onClick={() => applyDiv(4)}>
              ÷৪
            </button>
            <button type="button" className="btn sm soft" onClick={() => applyMul(2)}>
              ×২
            </button>
          </div>
        </div>

        <div className="readout">
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{notice}</div>
          <div className="row" style={{ marginTop: 8 }}>
            <button type="button" className="btn sm soft" disabled={history.length === 0} onClick={undo}>
              ↩ আগের ধাপ
            </button>
            <button type="button" className="btn sm soft" onClick={() => selectPuzzle(puzzleIdx)}>
              🔄 শুরুতে ফেরো
            </button>
            <span className="small muted">ধাপ: {bn(history.length)}</span>
          </div>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? `চমৎকার! তুমি দাঁড়িপাল্লার ভারসাম্য ঠিক রেখে x-কে আলাদা করে সমাধান বের করেছ!`
              : 'দাঁড়িপাল্লার উভয় পাশে যোগ, বিয়োগ বা ভাগ করে x-কে এক পাশে সম্পূর্ণ একা (x = মান) করো!'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>সমাধানের নিয়ম:</b> দাঁড়িপাল্লার দুই পাশে একই সংখ্যা যোগ, বিয়োগ, গুণ বা ভাগ করলে সমতা
          সবসময় অটুট থাকে।
        </div>
      </div>
    </div>
  )
}
