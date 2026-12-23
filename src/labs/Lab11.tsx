import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

function gcd(x: number, y: number): number {
  let a = Math.abs(x)
  let b = Math.abs(y)
  while (b !== 0) {
    const t = a % b
    a = b
    b = t
  }
  return a || 1
}

function mixMangoJamunColor(mango: number, jamun: number): string {
  const ratio = mango / Math.max(1, mango + jamun)
  // Mango (#f2a900) <-> Jamun (#d6336c)
  const r = Math.round(214 + (242 - 214) * ratio)
  const g = Math.round(51 + (169 - 51) * ratio)
  const b = Math.round(108 + (0 - 108) * ratio)
  return `rgb(${r}, ${g}, ${b})`
}

function fmt(n: number, digits = 2): string {
  return bn(Number(n.toFixed(digits)))
}

export default function Lab11({ onSolve, solved }: LabProps) {
  const [a, setA] = useState(3)
  const [b, setB] = useState(4)
  const [c, setC] = useState(6)
  const [d, setD] = useState(10)

  const g1 = gcd(a, b)
  const simpA = a / g1
  const simpB = b / g1

  const g2 = gcd(c, d)
  const simpC = c / g2
  const simpD = d / g2

  const ad = a * d
  const bc = b * c
  const isProportion = ad === bc

  const color1 = mixMangoJamunColor(a, b)
  const color2 = mixMangoJamunColor(c, d)

  const cd1 = a === b ? null : (a + b) / (a - b)
  const cd2 = c === d ? null : (c + d) / (c - d)

  const isChallengeMet = simpA === 2 && simpB === 3 && c === 8 && d === 12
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

  const renderJug = (
    x: number,
    title: string,
    mango: number,
    jamun: number,
    blendColor: string,
    sMango: number,
    sJamun: number
  ) => {
    const jugW = 152
    const jugH = 160
    const jugY = 58
    const total = mango + jamun
    const maxCups = 28
    const fillRatio = Math.min(1, Math.max(0.22, total / maxCups))
    const liquidH = (jugH - 14) * fillRatio
    const mangoH = liquidH * (mango / total)
    const jamunH = liquidH * (jamun / total)
    const liquidBottom = jugY + jugH - 6

    return (
      <g>
        <text x={x + jugW / 2} y="30" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--ink)">
          {title}
        </text>
        <text x={x + jugW / 2} y="48" textAnchor="middle" fontSize="12.5" fill="var(--ink-2)">
          সরল অনুপাত {bn(sMango)} : {bn(sJamun)}
        </text>

        {/* Jug handle */}
        <path
          d={`M ${x + jugW} ${jugY + 28} C ${x + jugW + 26} ${jugY + 28}, ${x + jugW + 26} ${jugY + 114}, ${x + jugW} ${jugY + 114}`}
          fill="none"
          stroke="var(--ink-2)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Jug body */}
        <rect
          x={x}
          y={jugY}
          width={jugW}
          height={jugH}
          rx="16"
          fill="var(--card)"
          stroke="var(--ink-2)"
          strokeWidth="2.4"
        />

        {/* Jamun (pink) layer at bottom */}
        <rect
          x={x + 6}
          y={liquidBottom - jamunH}
          width={jugW - 12}
          height={jamunH}
          rx="8"
          fill="var(--golapi)"
          opacity="0.88"
        />
        {/* Mango (yellow) layer on top */}
        <rect
          x={x + 6}
          y={liquidBottom - jamunH - mangoH}
          width={jugW - 12}
          height={mangoH}
          rx="6"
          fill="var(--holud)"
          opacity="0.92"
        />

        {/* Cup division tick lines */}
        <text
          x={x + jugW / 2}
          y={liquidBottom - jamunH - mangoH / 2 + 4}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#261800"
        >
          আম {bn(mango)}
        </text>
        <text
          x={x + jugW / 2}
          y={liquidBottom - jamunH / 2 + 4}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#fff"
        >
          জাম {bn(jamun)}
        </text>

        {/* Blended colour swatch bar underneath */}
        <rect
          x={x}
          y={jugY + jugH + 16}
          width={jugW}
          height="32"
          rx="10"
          fill={blendColor}
          stroke="var(--line)"
          strokeWidth="2"
        />
        <text
          x={x + jugW / 2}
          y={jugY + jugH + 37}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#fff"
        >
          স্বাদ ও রং ({bn(Math.round((mango / total) * 100))}% আম)
        </text>
      </g>
    )
  }

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 540 330" role="img" aria-label="আম-জাম শরবত অনুপাত ও সমানুপাত মিক্সার">
          {renderJug(40, `প্রথম জগ (${bn(a)} : ${bn(b)})`, a, b, color1, simpA, simpB)}
          {renderJug(332, `দ্বিতীয় জগ (${bn(c)} : ${bn(d)})`, c, d, color2, simpC, simpD)}

          {/* Center equality badge */}
          <g transform="translate(264, 140)">
            <circle
              cx="0"
              cy="0"
              r="30"
              fill={isProportion ? 'var(--shobuj)' : 'var(--sindoor)'}
              opacity="0.16"
            />
            <circle
              cx="0"
              cy="0"
              r="22"
              fill={isProportion ? 'var(--shobuj)' : 'var(--sindoor)'}
            />
            <text x="0" y="8" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">
              {isProportion ? '=' : '≠'}
            </text>
            <text
              x="0"
              y="46"
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="700"
              fill={isProportion ? 'var(--shobuj)' : 'var(--sindoor)'}
            >
              {isProportion ? 'সমানুপাতী!' : 'সমান নয়'}
            </text>
          </g>

          {/* Bottom live ad = bc verification strip */}
          <rect
            x="40"
            y="280"
            width="444"
            height="38"
            rx="12"
            fill={isProportion ? 'var(--shobuj-soft)' : 'var(--card)'}
            stroke={isProportion ? 'var(--shobuj)' : 'var(--line)'}
            strokeWidth="1.6"
          />
          <text
            x="262"
            y="304"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill={isProportion ? 'var(--shobuj)' : 'var(--ink)'}
          >
            প্রান্তীয় গুণফল a×d = {bn(a)}×{bn(d)} = {bn(ad)} {isProportion ? '=' : '≠'} মধ্যম গুণফল b×c ={' '}
            {bn(b)}×{bn(c)} = {bn(bc)}
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA(2)
              setB(3)
              setC(8)
              setD(7)
            }}
          >
            অনুপাত ২:৩ (চ্যালেঞ্জ)
          </button>
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA(2)
              setB(5)
              setC(4)
              setD(10)
            }}
          >
            ২:৫ = ৪:১০
          </button>
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              setA(4)
              setB(4)
              setC(6)
              setD(6)
            }}
          >
            ১:১ সমান
          </button>
        </div>

        <div className="ctrl">
          <label htmlFor="l11-a">
            <span>প্রথম জগ — আম (a)</span>
            <output>{bn(a)} কাপ</output>
          </label>
          <input
            id="l11-a"
            type="range"
            min={1}
            max={12}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
          />
        </div>

        <div className="ctrl">
          <label htmlFor="l11-b">
            <span>প্রথম জগ — জাম (b)</span>
            <output>{bn(b)} কাপ</output>
          </label>
          <input
            id="l11-b"
            type="range"
            min={1}
            max={12}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
          />
        </div>

        <div className="ctrl">
          <label htmlFor="l11-c">
            <span>দ্বিতীয় জগ — আম (c)</span>
            <output>{bn(c)} কাপ</output>
          </label>
          <input
            id="l11-c"
            type="range"
            min={1}
            max={16}
            value={c}
            onChange={(e) => setC(Number(e.target.value))}
          />
        </div>

        <div className="ctrl">
          <label htmlFor="l11-d">
            <span>দ্বিতীয় জগ — জাম (d)</span>
            <output>{bn(d)} কাপ</output>
          </label>
          <input
            id="l11-d"
            type="range"
            min={1}
            max={16}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
          />
        </div>

        <div className="readout">
          <div className="small muted">যোজন-বিয়োজন যাচাই: (a + b) / (a − b)</div>
          <div style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span>
              প্রথম জগ:{' '}
              <b>
                {cd1 === null ? 'অসংজ্ঞায়িত (a=b)' : `${bn(a + b)} / ${bn(a - b)} = ${fmt(cd1, 2)}`}
              </b>
            </span>
            <span>
              দ্বিতীয় জগ:{' '}
              <b>
                {cd2 === null ? 'অসংজ্ঞায়িত (c=d)' : `${bn(c + d)} / ${bn(c - d)} = ${fmt(cd2, 2)}`}
              </b>
            </span>
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>
            {isProportion
              ? '✨ দুই জগের রং ও স্বাদ হুবহু এক — ad = bc হওয়ায় যোজন-বিয়োজনও সমান!'
              : 'দুই জগের রং ভিন্ন — সমান স্বাদের শরবত বানাতে ad = bc মিলাও।'}
          </div>
        </div>

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'খুব সুন্দর! ২ : ৩ = ৮ : ১২, কারণ ২×১২ = ২৪ এবং ৩×৮ = ২৪।'
              : 'এমন সমানুপাত a : b = c : d তৈরি করো যেখানে a : b = ২ : ৩ এবং c = ৮ হয় (তাহলে d কত কাপ হবে?)।'}
          </p>
        </div>
      </div>
    </div>
  )
}
