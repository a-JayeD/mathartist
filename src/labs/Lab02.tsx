import { useEffect, useMemo, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import type { LabProps } from './types'

type RegionKey = 'onlyA' | 'both' | 'onlyB' | 'outside'
type OpKey = 'union' | 'inter' | 'diffAB' | 'diffBA' | 'compA' | 'compUnion'

const UNIVERSE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
const DEFAULT_A = [1, 2, 3, 4, 6]
const DEFAULT_B = [2, 4, 6, 8, 10]

const OP_META: ReadonlyArray<{
  key: OpKey
  label: string
  bnName: string
  regions: readonly RegionKey[]
  color: string
}> = [
  { key: 'union', label: 'A ∪ B', bnName: 'সংযোগ সেট', regions: ['onlyA', 'both', 'onlyB'], color: 'var(--neel)' },
  { key: 'inter', label: 'A ∩ B', bnName: 'ছেদ সেট', regions: ['both'], color: 'var(--shobuj)' },
  { key: 'diffAB', label: 'A \\ B', bnName: 'অন্তর (শুধু A)', regions: ['onlyA'], color: 'var(--sindoor)' },
  { key: 'diffBA', label: 'B \\ A', bnName: 'অন্তর (শুধু B)', regions: ['onlyB'], color: 'var(--golapi)' },
  { key: 'compA', label: "A'", bnName: 'A-এর পূরক সেট', regions: ['onlyB', 'outside'], color: 'var(--holud)' },
  { key: 'compUnion', label: "(A ∪ B)'", bnName: 'সংযোগের পূরক', regions: ['outside'], color: 'var(--neel)' },
]

// Coordinates for tokens placed neatly inside each of the 4 Venn regions
const SLOTS: Record<RegionKey, ReadonlyArray<readonly [number, number]>> = {
  onlyA: [
    [168, 155],
    [138, 200],
    [186, 208],
    [165, 255],
    [206, 128],
    [208, 278],
    [120, 168],
    [122, 238],
    [192, 165],
    [190, 245],
  ],
  both: [
    [300, 150],
    [300, 202],
    [300, 254],
    [274, 176],
    [326, 176],
    [274, 228],
    [326, 228],
    [300, 118],
    [300, 286],
    [262, 202],
  ],
  onlyB: [
    [432, 155],
    [462, 200],
    [414, 208],
    [435, 255],
    [394, 128],
    [392, 278],
    [480, 168],
    [478, 238],
    [408, 165],
    [410, 245],
  ],
  outside: [
    [76, 86],
    [524, 86],
    [76, 336],
    [524, 336],
    [300, 62],
    [300, 354],
    [152, 62],
    [448, 62],
    [152, 354],
    [448, 354],
  ],
}

function formatSet(items: readonly number[]): string {
  if (items.length === 0) return '∅ (ফাঁকা সেট)'
  return `{${items.map((x) => bn(x)).join(', ')}}`
}

export default function Lab02({ onSolve, solved }: LabProps) {
  const [setA, setSetA] = useState<number[]>(DEFAULT_A)
  const [setB, setSetB] = useState<number[]>(DEFAULT_B)
  const [selectedRegions, setSelectedRegions] = useState<RegionKey[]>(['onlyA', 'both', 'onlyB'])
  const [localSolved, setLocalSolved] = useState(false)
  const firedRef = useRef(Boolean(solved))

  useEffect(() => {
    if (solved) firedRef.current = true
  }, [solved])

  const regionSet = useMemo(() => new Set<RegionKey>(selectedRegions), [selectedRegions])

  const matchedOp = useMemo(() => {
    return (
      OP_META.find(
        (m) =>
          m.regions.length === selectedRegions.length &&
          m.regions.every((r) => regionSet.has(r)),
      ) ?? null
    )
  }, [selectedRegions, regionSet])

  const byRegion = useMemo(() => {
    const aSet = new Set(setA)
    const bSet = new Set(setB)
    const map: Record<RegionKey, number[]> = { onlyA: [], both: [], onlyB: [], outside: [] }
    for (const x of UNIVERSE) {
      const inA = aSet.has(x)
      const inB = bSet.has(x)
      if (inA && inB) map.both.push(x)
      else if (inA) map.onlyA.push(x)
      else if (inB) map.onlyB.push(x)
      else map.outside.push(x)
    }
    return map
  }, [setA, setB])

  const activeElements = useMemo(() => {
    const out: number[] = []
    for (const r of ['onlyA', 'both', 'onlyB', 'outside'] as const) {
      if (regionSet.has(r)) out.push(...byRegion[r])
    }
    return out.sort((a, b) => a - b)
  }, [byRegion, regionSet])

  function applyRegions(next: RegionKey[]) {
    setSelectedRegions(next)
    if (next.length === 1 && next[0] === 'onlyA') {
      setLocalSolved(true)
      if (!firedRef.current && !solved) {
        firedRef.current = true
        onSolve?.()
      }
    }
  }

  function cycleElement(el: number) {
    const inA = setA.includes(el)
    const inB = setB.includes(el)
    // Cycle: onlyA -> both -> onlyB -> outside -> onlyA
    if (inA && !inB) {
      setSetB((prev) => [...prev, el].sort((x, y) => x - y))
    } else if (inA && inB) {
      setSetA((prev) => prev.filter((x) => x !== el))
    } else if (!inA && inB) {
      setSetB((prev) => prev.filter((x) => x !== el))
    } else {
      setSetA((prev) => [...prev, el].sort((x, y) => x - y))
    }
  }

  function toggleRegion(r: RegionKey) {
    const next = selectedRegions.includes(r)
      ? selectedRegions.filter((x) => x !== r)
      : [...selectedRegions, r]
    applyRegions(next)
  }

  function resetSets() {
    setSetA(DEFAULT_A)
    setSetB(DEFAULT_B)
  }

  const hlColor = matchedOp?.color ?? 'var(--sindoor)'
  const unionCount = byRegion.onlyA.length + byRegion.both.length + byRegion.onlyB.length
  const isDone = Boolean(solved) || localSolved

  const cxA = 235
  const cxB = 365
  const cy = 205
  const r = 122

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox="0 0 600 400" role="img" aria-label="ইন্টারেক্টিভ ভেনচিত্র">
          <defs>
            <clipPath id="venn-clip-a">
              <circle cx={cxA} cy={cy} r={r} />
            </clipPath>
            <clipPath id="venn-clip-b">
              <circle cx={cxB} cy={cy} r={r} />
            </clipPath>
            <mask id="venn-mask-only-a">
              <rect x="0" y="0" width="600" height="400" fill="white" />
              <circle cx={cxB} cy={cy} r={r} fill="black" />
            </mask>
            <mask id="venn-mask-only-b">
              <rect x="0" y="0" width="600" height="400" fill="white" />
              <circle cx={cxA} cy={cy} r={r} fill="black" />
            </mask>
            <mask id="venn-mask-outside">
              <rect x="0" y="0" width="600" height="400" fill="white" />
              <circle cx={cxA} cy={cy} r={r} fill="black" />
              <circle cx={cxB} cy={cy} r={r} fill="black" />
            </mask>
          </defs>

          {/* Universal Set Box U */}
          <rect
            x="24"
            y="24"
            width="552"
            height="352"
            rx="18"
            fill="var(--card)"
            stroke="var(--ink-2)"
            strokeWidth="2"
          />

          {/* Region: outside (A ∪ B)' */}
          <rect
            x="24"
            y="24"
            width="552"
            height="352"
            rx="18"
            fill={hlColor}
            fillOpacity={regionSet.has('outside') ? 0.2 : 0.001}
            mask="url(#venn-mask-outside)"
            onClick={() => toggleRegion('outside')}
            style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s ease' }}
          />

          {/* Region: only A (A \ B) */}
          <circle
            cx={cxA}
            cy={cy}
            r={r}
            fill={hlColor}
            fillOpacity={regionSet.has('onlyA') ? 0.34 : 0.06}
            mask="url(#venn-mask-only-a)"
            onClick={() => toggleRegion('onlyA')}
            style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s ease' }}
          />

          {/* Region: only B (B \ A) */}
          <circle
            cx={cxB}
            cy={cy}
            r={r}
            fill={hlColor}
            fillOpacity={regionSet.has('onlyB') ? 0.34 : 0.06}
            mask="url(#venn-mask-only-b)"
            onClick={() => toggleRegion('onlyB')}
            style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s ease' }}
          />

          {/* Region: both (A ∩ B) */}
          <circle
            cx={cxB}
            cy={cy}
            r={r}
            fill={hlColor}
            fillOpacity={regionSet.has('both') ? 0.42 : 0.09}
            clipPath="url(#venn-clip-a)"
            onClick={() => toggleRegion('both')}
            style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s ease' }}
          />

          {/* Circle Outlines */}
          <circle cx={cxA} cy={cy} r={r} fill="none" stroke="var(--sindoor)" strokeWidth="3" pointerEvents="none" />
          <circle cx={cxB} cy={cy} r={r} fill="none" stroke="var(--neel)" strokeWidth="3" pointerEvents="none" />

          {/* Set labels */}
          <text
            x="40"
            y="50"
            fontSize="15"
            fontWeight="700"
            style={{ fill: 'var(--ink-2)', fontFamily: 'var(--f-disp)' }}
            pointerEvents="none"
          >
            সার্বিক সেট U
          </text>
          <text
            x={cxA - 74}
            y={cy - r - 10}
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            style={{ fill: 'var(--sindoor)', fontFamily: 'var(--f-disp)' }}
            pointerEvents="none"
          >
            সেট A ({bn(setA.length)})
          </text>
          <text
            x={cxB + 74}
            y={cy - r - 10}
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            style={{ fill: 'var(--neel)', fontFamily: 'var(--f-disp)' }}
            pointerEvents="none"
          >
            সেট B ({bn(setB.length)})
          </text>

          {/* Clickable element tokens inside each region */}
          {(['onlyA', 'both', 'onlyB', 'outside'] as const).map((rKey) =>
            byRegion[rKey].map((el, idx) => {
              const [px, py] = SLOTS[rKey][idx] ?? [300, 200]
              const lit = regionSet.has(rKey)
              return (
                <g
                  key={el}
                  transform={`translate(${px}, ${py})`}
                  onClick={(e) => {
                    e.stopPropagation()
                    cycleElement(el)
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    r="16"
                    fill={lit ? hlColor : 'var(--card-2)'}
                    stroke={lit ? 'var(--card)' : 'var(--ink-3)'}
                    strokeWidth={lit ? 2.5 : 1.5}
                  />
                  <text
                    x="0"
                    y="5"
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="700"
                    style={{
                      fill: lit ? (hlColor === 'var(--holud)' ? '#2a1a00' : '#fff') : 'var(--ink)',
                      fontFamily: 'var(--f-disp)',
                    }}
                  >
                    {bn(el)}
                  </text>
                </g>
              )
            }),
          )}

          {/* Subtle tip */}
          <text
            x="300"
            y="393"
            textAnchor="middle"
            fontSize="12"
            style={{ fill: 'var(--ink-3)' }}
            pointerEvents="none"
          >
            যেকোনো সংখ্যায় ক্লিক করলে সেটি অন্য অঞ্চলে যাবে • ফাঁকা অঞ্চলে ক্লিক করে হাইলাইট বদলাও
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div>
          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            সেট অপারেশন বেছে নাও:
          </div>
          <div className="row">
            {OP_META.map((op) => {
              const active = matchedOp?.key === op.key
              return (
                <button
                  key={op.key}
                  type="button"
                  className={`chip ${active ? 'on' : ''}`}
                  onClick={() => applyRegions([...op.regions])}
                >
                  {op.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="readout">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontWeight: 700, color: 'var(--ink-2)' }}>
              {matchedOp ? `${matchedOp.label} (${matchedOp.bnName})` : 'কাস্টম নির্বাচিত অঞ্চল'}
            </span>
            <span className="big">n = {bn(activeElements.length)}</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
            {formatSet(activeElements)}
          </div>
          <div className="small muted" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
            <div>A = {formatSet(setA)} &nbsp;|&nbsp; B = {formatSet(setB)}</div>
            <div style={{ marginTop: 4 }}>
              সূত্র যাচাই: n(A ∪ B) = n(A) + n(B) − n(A ∩ B) ⇒{' '}
              <b>
                {bn(unionCount)} = {bn(setA.length)} + {bn(setB.length)} − {bn(byRegion.both.length)}
              </b>
            </div>
          </div>
        </div>

        <div className="row">
          <button type="button" className="btn sm soft" onClick={resetSets}>
            মূল সেটে ফেরো (A, B রিসেট)
          </button>
          <button type="button" className="btn sm soft" onClick={() => setSelectedRegions([])}>
            হাইলাইট মুছো
          </button>
        </div>

        <div className={`lab-challenge ${isDone ? 'done' : ''}`}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {isDone ? '✅ চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}
          </div>
          <p className="small" style={{ marginBottom: 0 }}>
            {isDone
              ? `চমৎকার! তুমি নিখুঁতভাবে A \\ B অঞ্চলটি হাইলাইট করেছ — যেখানে আছে ${formatSet(byRegion.onlyA)} (মোট ${bn(byRegion.onlyA.length)}টি উপাদান)।`
              : 'ভেনচিত্রে ঠিক A \\ B (শুধু A, কিন্তু B নয়) অঞ্চলটি হাইলাইট করে দেখাও! অপারেশন বোতাম অথবা সরাসরি অঞ্চলে ক্লিক করতে পারো।'}
          </p>
        </div>

        <div className="lab-note">
          💡 <b>মনে রাখো:</b> A \ B মানে এমন সব উপাদান যারা A-তে আছে, কিন্তু B-তে নেই। তাই A-এর ভেতর থেকে
          ছেদ অংশ A ∩ B বাদ দিলেই A \ B পাওয়া যায়!
        </div>
      </div>
    </div>
  )
}
