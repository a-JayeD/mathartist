import { useCallback, useEffect, useRef, useState } from 'react'
import { bn } from '../lib/bangla'
import { MathFormula } from './RichMath'

type ArtMode = 'rose' | 'spiro' | 'alpona' | 'lissajous' | 'sunflower'

interface Palette {
  id: string
  name: string
  bg: string
  colors: string[]
  guide: string
}

const PALETTES: Palette[] = [
  {
    id: 'rickshaw',
    name: 'রিকশা আর্ট',
    bg: '#1c1424',
    colors: ['#ff5a3c', '#ffc23d', '#37cfa3', '#ff6f9d', '#7aa2ff'],
    guide: 'rgba(255,255,255,0.14)',
  },
  {
    id: 'boishakh',
    name: 'পহেলা বৈশাখ',
    bg: '#fbf5e6',
    colors: ['#d61c24', '#e2412b', '#f2a900', '#1d1612', '#0e8a6c'],
    guide: 'rgba(180,45,27,0.16)',
  },
  {
    id: 'padma',
    name: 'নীল পদ্ম',
    bg: '#0c192c',
    colors: ['#48e5c2', '#64a6ff', '#ffd166', '#ff70a6', '#c7f9cc'],
    guide: 'rgba(100,166,255,0.16)',
  },
  {
    id: 'alpona',
    name: 'সাদা আলপনা',
    bg: '#8a1c26',
    colors: ['#fffdf8', '#ffe49e', '#ffd166', '#fff2d6', '#ffb4a2'],
    guide: 'rgba(255,253,248,0.18)',
  },
]

interface Stroke {
  color: string
  width: number
  folds: number
  mirror: boolean
  pts: Array<[number, number]>
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function ArtStudio() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<ArtMode>('rose')
  const [palId, setPalId] = useState<string>('rickshaw')
  const [animate, setAnimate] = useState<boolean>(true)
  const phaseRef = useRef(0)

  // Rose curve params
  const [roseN, setRoseN] = useState(5)
  const [roseD, setRoseD] = useState(2)
  const [roseLayers, setRoseLayers] = useState(3)

  // Spirograph params
  const [spiroR, setSpiroR] = useState(140)
  const [spiroSmallR, setSpiroSmallR] = useState(52)
  const [spiroD, setSpiroD] = useState(88)

  // Lissajous params
  const [lissA, setLissA] = useState(3)
  const [lissB, setLissB] = useState(4)
  const [lissDelta, setLissDelta] = useState(90)

  // Sunflower params
  const [seedCount, setSeedCount] = useState(320)
  const [divAngle, setDivAngle] = useState(137.5)

  // Freehand Alpona symmetry painter
  const [folds, setFolds] = useState(8)
  const [mirror, setMirror] = useState(true)
  const [brushIdx, setBrushIdx] = useState(0)
  const [brushW, setBrushW] = useState(4)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const drawingRef = useRef<Stroke | null>(null)

  const palette = PALETTES.find((p) => p.id === palId) ?? PALETTES[0]

  const drawFrame = useCallback(
    (phase: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const size = 560
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr
        canvas.height = size * dpr
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.fillStyle = palette.bg
      ctx.fillRect(0, 0, size, size)

      const cx = size / 2
      const cy = size / 2

      // Subtle decorative outer alpona frame
      ctx.strokeStyle = palette.guide
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2)
      ctx.stroke()

      if (mode === 'rose') {
        const k = roseN / roseD
        const cycles = roseD * ((roseN * roseD) % 2 === 0 ? 2 : 1)
        const maxTheta = Math.PI * cycles
        const steps = Math.max(900, Math.round(cycles * 360))

        for (let layer = 0; layer < roseLayers; layer++) {
          const radius = (size * 0.42) * (1 - layer * 0.22)
          const rot = phase * (layer % 2 === 0 ? 0.35 : -0.25) + (layer * Math.PI) / (roseN * 2)
          ctx.beginPath()
          for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * maxTheta
            const r = radius * Math.cos(k * t)
            const x = cx + r * Math.cos(t + rot)
            const y = cy + r * Math.sin(t + rot)
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.strokeStyle = palette.colors[layer % palette.colors.length]
          ctx.lineWidth = 2.6 - layer * 0.3
          ctx.stroke()
        }
        // Center dot
        ctx.fillStyle = palette.colors[1 % palette.colors.length]
        ctx.beginPath()
        ctx.arc(cx, cy, 6, 0, Math.PI * 2)
        ctx.fill()
      } else if (mode === 'spiro') {
        const R = spiroR
        const r = Math.max(8, spiroSmallR)
        const d = spiroD
        const g = gcd(R, r)
        const revolutions = r / g
        const maxT = Math.PI * 2 * Math.min(revolutions, 36)
        const steps = Math.max(1200, Math.round(revolutions * 180))
        const scale = (size * 0.42) / Math.max(1, Math.abs(R - r) + d)
        const rot = phase * 0.22

        ctx.lineCap = 'round'
        const segs = palette.colors.length
        const perSeg = Math.ceil(steps / segs)
        for (let s = 0; s < segs; s++) {
          const start = s * perSeg
          const end = Math.min(steps, (s + 1) * perSeg + 1)
          ctx.beginPath()
          for (let i = start; i <= end; i++) {
            const t = (i / steps) * maxT
            const x0 = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t)
            const y0 = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t)
            const xr = x0 * Math.cos(rot) - y0 * Math.sin(rot)
            const yr = x0 * Math.sin(rot) + y0 * Math.cos(rot)
            const px = cx + xr * scale
            const py = cy + yr * scale
            if (i === start) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.strokeStyle = palette.colors[s % palette.colors.length]
          ctx.lineWidth = 2.2
          ctx.stroke()
        }
      } else if (mode === 'lissajous') {
        const deltaRad = (lissDelta * Math.PI) / 180 + phase * 0.7
        const steps = 1200
        const amp = size * 0.39
        const segs = palette.colors.length
        const perSeg = Math.ceil(steps / segs)
        for (let s = 0; s < segs; s++) {
          const start = s * perSeg
          const end = Math.min(steps, (s + 1) * perSeg + 1)
          ctx.beginPath()
          for (let i = start; i <= end; i++) {
            const t = (i / steps) * Math.PI * 2
            const x = cx + amp * Math.sin(lissA * t + deltaRad)
            const y = cy + amp * Math.sin(lissB * t)
            if (i === start) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.strokeStyle = palette.colors[s % palette.colors.length]
          ctx.lineWidth = 3
          ctx.stroke()
        }
      } else if (mode === 'sunflower') {
        const angleRad = (divAngle * Math.PI) / 180
        const maxR = size * 0.43
        const c = maxR / Math.sqrt(Math.max(1, seedCount))
        for (let n = 1; n <= seedCount; n++) {
          const r = c * Math.sqrt(n)
          const theta = n * angleRad + phase * 0.15
          const x = cx + r * Math.cos(theta)
          const y = cy + r * Math.sin(theta)
          const dotR = 2.5 + (n / seedCount) * 4.5
          ctx.fillStyle = palette.colors[n % palette.colors.length]
          ctx.beginPath()
          ctx.arc(x, y, dotR, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (mode === 'alpona') {
        // Symmetry axes guide
        ctx.strokeStyle = palette.guide
        ctx.lineWidth = 1
        ctx.setLineDash([4, 6])
        for (let f = 0; f < folds; f++) {
          const ang = (f * Math.PI * 2) / folds
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + Math.cos(ang) * (size * 0.46), cy + Math.sin(ang) * (size * 0.46))
          ctx.stroke()
        }
        ctx.setLineDash([])

        const all = drawingRef.current ? [...strokes, drawingRef.current] : strokes
        if (all.length === 0) {
          ctx.fillStyle = palette.guide
          ctx.font = '600 17px "Hind Siliguri", sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText('এখানে আঙুল বা মাউস টেনে নিজের আলপনা আঁকো ✨', cx, cy - 10)
        }

        for (const st of all) {
          if (st.pts.length < 2) continue
          ctx.strokeStyle = st.color
          ctx.lineWidth = st.width
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'

          for (let f = 0; f < st.folds; f++) {
            const ang = (f * Math.PI * 2) / st.folds
            const drawSymmetric = (flip: boolean) => {
              ctx.save()
              ctx.translate(cx, cy)
              ctx.rotate(ang)
              if (flip) ctx.scale(1, -1)
              ctx.beginPath()
              st.pts.forEach(([px, py], i) => {
                if (i === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
              })
              ctx.stroke()
              ctx.restore()
            }
            drawSymmetric(false)
            if (st.mirror) drawSymmetric(true)
          }
        }
      }

      ctx.restore()
    },
    [
      mode,
      palette,
      roseN,
      roseD,
      roseLayers,
      spiroR,
      spiroSmallR,
      spiroD,
      lissA,
      lissB,
      lissDelta,
      seedCount,
      divAngle,
      folds,
      strokes,
    ],
  )

  useEffect(() => {
    if (!animate || mode === 'alpona') {
      drawFrame(phaseRef.current)
      return
    }
    let raf = 0
    const loop = () => {
      phaseRef.current += 0.014
      drawFrame(phaseRef.current)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [animate, mode, drawFrame])

  const getLocalPt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 560 - 280
    const y = ((e.clientY - rect.top) / rect.height) * 560 - 280
    return [x, y]
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'alpona') return
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getLocalPt(e)
    drawingRef.current = {
      color: palette.colors[brushIdx % palette.colors.length],
      width: brushW,
      folds,
      mirror,
      pts: [pt, [pt[0] + 0.5, pt[1] + 0.5]],
    }
    drawFrame(0)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'alpona' || !drawingRef.current) return
    drawingRef.current.pts.push(getLocalPt(e))
    drawFrame(0)
  }

  const onPointerUp = () => {
    if (mode !== 'alpona' || !drawingRef.current) return
    const finished = drawingRef.current
    drawingRef.current = null
    setStrokes((prev) => [...prev, finished])
  }

  const downloadPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `mathartist-${mode}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const applyPreset = (id: string) => {
    if (id === 'shapla') {
      setMode('rose')
      setPalId('alpona')
      setRoseN(7)
      setRoseD(3)
      setRoseLayers(3)
    } else if (id === 'rickshaw') {
      setMode('spiro')
      setPalId('rickshaw')
      setSpiroR(150)
      setSpiroSmallR(42)
      setSpiroD(92)
    } else if (id === 'sunflower') {
      setMode('sunflower')
      setPalId('padma')
      setSeedCount(420)
      setDivAngle(137.5)
    } else if (id === 'wave') {
      setMode('lissajous')
      setPalId('rickshaw')
      setLissA(5)
      setLissB(4)
      setLissDelta(90)
    }
  }

  const formulaInfo = (): { tex: string; chapter: string } => {
    if (mode === 'rose') {
      return {
        tex: `r = a\\cos\\!\\left(\\frac{${roseN}}{${roseD}}\\theta\\right)`,
        chapter: 'অধ্যায় ৯ (ত্রিকোণমিতিক অনুপাত): কস ফাংশনের পাপড়ি দিয়েই তৈরি হয় ফুল ও আলপনা!',
      }
    }
    if (mode === 'spiro') {
      const petals = Math.round(spiroR / gcd(spiroR, Math.max(8, spiroSmallR)))
      return {
        tex: `x = (${spiroR}-${spiroSmallR})\\cos t + ${spiroD}\\cos\\!\\left(\\frac{${spiroR - spiroSmallR}}{${spiroSmallR}}t\\right)`,
        chapter: `অধ্যায় ৮ (বৃত্ত) ও ১১ (অনুপাত): গ.সা.গু অনুপাতে এখানে মোট ${bn(petals)}টি পাপড়ি তৈরি হয়েছে!`,
      }
    }
    if (mode === 'lissajous') {
      return {
        tex: `x = A\\sin(${lissA}t + ${lissDelta}^\\circ),\\quad y = B\\sin(${lissB}t)`,
        chapter: 'অধ্যায় ৯ (ত্রিকোণমিতি): দুইটি সাইন তরঙ্গ লম্বভাবে মিললে তৈরি হয় এই অপূর্ব জ্যামিতিক গিঁট।',
      }
    }
    if (mode === 'sunflower') {
      return {
        tex: `r = c\\sqrt{n},\\quad \\theta = n \\times ${divAngle.toFixed(1)}^\\circ`,
        chapter: 'অধ্যায় ১৩ (ধারা): সূর্যমুখী ফুলের বীজ ১৩৭.৫° সোনালি কোণে সাজানো থাকে!',
      }
    }
    return {
      tex: `\\theta_k = \\frac{360^\\circ}{${folds}} = ${(360 / folds).toFixed(1)}^\\circ`,
      chapter: `অধ্যায় ১৪ (প্রতিসমতা): ${bn(folds)}-গুণ ঘূর্ণন প্রতিসমতা ও আয়না-প্রতিফলনে এক আঁচড়েই পূর্ণ আলপনা!`,
    }
  }

  const eq = formulaInfo()

  return (
    <section className="wrap page-section">
      <header className="section-head">
        <div>
          <h1>🎨 গণিত শিল্পশালা — Math Art Studio</h1>
          <p className="muted">
            গণিত শুধু পরীক্ষার খাতার অঙ্ক নয়—গণিত দিয়ে আঁকা যায় আলপনা, রিকশা ফুল আর প্রকৃতির নকশা! স্লাইডার ঘুরিয়ে নিজের শিল্পকর্ম তৈরি করো।
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn gold sm" onClick={downloadPng}>
            ছবি ডাউনলোড করো ↓
          </button>
        </div>
      </header>

      <div className="row" style={{ marginBottom: 14 }}>
        <span className="small muted">চটজলদি প্রিসেট:</span>
        <button type="button" className="chip" onClick={() => applyPreset('shapla')}>🌺 শাপলা আলপনা</button>
        <button type="button" className="chip" onClick={() => applyPreset('rickshaw')}>🛺 রিকশা স্পাইরোগ্রাফ</button>
        <button type="button" className="chip" onClick={() => applyPreset('sunflower')}>🌻 সূর্যমুখী ধারা</button>
        <button type="button" className="chip" onClick={() => applyPreset('wave')}>〰️ সাইন তরঙ্গ</button>
        <button type="button" className="chip" onClick={() => setMode('alpona')}>🖌️ হাতে আলপনা আঁকো</button>
      </div>

      <div className="studio-grid">
        <div className="card studio-canvas-wrap">
          <canvas
            ref={canvasRef}
            className={`studio-canvas ${mode === 'alpona' ? 'paintable' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
          <div className="studio-eq">
            <MathFormula tex={eq.tex} display />
            <p className="small muted" style={{ margin: '4px 0 0' }}>
              {eq.chapter}
            </p>
          </div>
        </div>

        <div className="card studio-controls">
          <div className="mock-group">
            <span className="mock-lbl">শিল্পের ধরন বেছে নাও</span>
            <div className="row">
              {(
                [
                  ['rose', '🌺 রোজ কার্ভ'],
                  ['spiro', '🎡 স্পাইরোগ্রাফ'],
                  ['alpona', '🖌️ প্রতিসম আলপনা'],
                  ['lissajous', '〰️ লিসাজু'],
                  ['sunflower', '🌻 সূর্যমুখী'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${mode === id ? 'on' : ''}`}
                  onClick={() => setMode(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mock-group">
            <span className="mock-lbl">রঙের প্যালেট</span>
            <div className="row">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip ${palId === p.id ? 'on' : ''}`}
                  onClick={() => setPalId(p.id)}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: p.colors[0],
                      display: 'inline-block',
                    }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {mode === 'rose' && (
            <>
              <div className="ctrl">
                <label>পাপড়ির লব (n) <output>{bn(roseN)}</output></label>
                <input type="range" min={1} max={12} value={roseN} onChange={(e) => setRoseN(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>পাপড়ির হর (d) <output>{bn(roseD)}</output></label>
                <input type="range" min={1} max={9} value={roseD} onChange={(e) => setRoseD(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>স্তরের সংখ্যা <output>{bn(roseLayers)}</output></label>
                <input type="range" min={1} max={5} value={roseLayers} onChange={(e) => setRoseLayers(Number(e.target.value))} />
              </div>
            </>
          )}

          {mode === 'spiro' && (
            <>
              <div className="ctrl">
                <label>বড় বৃত্তের ব্যাসার্ধ (R) <output>{bn(spiroR)}</output></label>
                <input type="range" min={60} max={200} value={spiroR} onChange={(e) => setSpiroR(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>ছোট চাকার ব্যাসার্ধ (r) <output>{bn(spiroSmallR)}</output></label>
                <input type="range" min={14} max={120} value={spiroSmallR} onChange={(e) => setSpiroSmallR(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>তুলির দূরত্ব (d) <output>{bn(spiroD)}</output></label>
                <input type="range" min={15} max={140} value={spiroD} onChange={(e) => setSpiroD(Number(e.target.value))} />
              </div>
            </>
          )}

          {mode === 'lissajous' && (
            <>
              <div className="ctrl">
                <label>অনুভূমিক কম্পাঙ্ক (a) <output>{bn(lissA)}</output></label>
                <input type="range" min={1} max={9} value={lissA} onChange={(e) => setLissA(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>উল্লম্ব কম্পাঙ্ক (b) <output>{bn(lissB)}</output></label>
                <input type="range" min={1} max={9} value={lissB} onChange={(e) => setLissB(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>দশা পার্থক্য (δ) <output>{bn(lissDelta)}°</output></label>
                <input type="range" min={0} max={180} value={lissDelta} onChange={(e) => setLissDelta(Number(e.target.value))} />
              </div>
            </>
          )}

          {mode === 'sunflower' && (
            <>
              <div className="ctrl">
                <label>বীজের সংখ্যা (n) <output>{bn(seedCount)}</output></label>
                <input type="range" min={40} max={600} step={10} value={seedCount} onChange={(e) => setSeedCount(Number(e.target.value))} />
              </div>
              <div className="ctrl">
                <label>ঘূর্ণন কোণ <output>{bn(divAngle.toFixed(1))}°</output></label>
                <input type="range" min={120} max={155} step={0.1} value={divAngle} onChange={(e) => setDivAngle(Number(e.target.value))} />
              </div>
              <button type="button" className="btn soft sm" onClick={() => setDivAngle(137.5)}>
                সোনালি কোণ ১৩৭.৫° সেট করো ✨
              </button>
            </>
          )}

          {mode === 'alpona' && (
            <>
              <div className="ctrl">
                <label>প্রতিসম মাত্রা (ঘূর্ণন) <output>{bn(folds)}-গুণ</output></label>
                <div className="row">
                  {[4, 6, 8, 12, 16].map((f) => (
                    <button key={f} type="button" className={`chip ${folds === f ? 'on' : ''}`} onClick={() => setFolds(f)}>
                      {bn(f)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ctrl">
                <label>তুলির রং</label>
                <div className="row">
                  {palette.colors.map((c, i) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBrushIdx(i)}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: c,
                        border: brushIdx === i ? '3px solid var(--ink)' : '2px solid transparent',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                      }}
                      aria-label={`রং ${i + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div className="ctrl">
                <label>তুলির পুরুত্ব <output>{bn(brushW)} px</output></label>
                <input type="range" min={2} max={12} value={brushW} onChange={(e) => setBrushW(Number(e.target.value))} />
              </div>

              <div className="row">
                <button
                  type="button"
                  className={`chip ${mirror ? 'on' : ''}`}
                  onClick={() => setMirror((m) => !m)}
                >
                  🪞 আয়না প্রতিফলন: {mirror ? 'চালু' : 'বন্ধ'}
                </button>
                <button
                  type="button"
                  className="btn soft sm"
                  disabled={strokes.length === 0}
                  onClick={() => setStrokes((s) => s.slice(0, -1))}
                >
                  ↩ পূর্বের ধাপ
                </button>
                <button
                  type="button"
                  className="btn soft sm"
                  disabled={strokes.length === 0}
                  onClick={() => setStrokes([])}
                >
                  🗑️ মুছে ফেলো
                </button>
              </div>
            </>
          )}

          {mode !== 'alpona' && (
            <div className="row" style={{ marginTop: 8 }}>
              <button
                type="button"
                className={`btn ${animate ? 'green' : 'soft'} sm`}
                onClick={() => setAnimate((a) => !a)}
              >
                {animate ? '⏸ অ্যানিমেশন থামাও' : '▶ অ্যানিমেশন চালাও'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
