/** Tiny zero-dependency Web Audio API sound feedback. */

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
  return ctx
}

function tone(freq: number, startOffset: number, dur: number, type: OscillatorType = 'sine', gainVal = 0.08) {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime + startOffset
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
  osc.connect(g)
  g.connect(c.destination)
  osc.start(now)
  osc.stop(now + dur + 0.02)
}

export function playSound(kind: 'ok' | 'wrong' | 'win' | 'tap', enabled: boolean) {
  if (!enabled) return
  try {
    if (kind === 'tap') {
      tone(520, 0, 0.05, 'triangle', 0.04)
    } else if (kind === 'ok') {
      tone(523.25, 0, 0.11, 'triangle', 0.08)
      tone(659.25, 0.08, 0.14, 'triangle', 0.08)
    } else if (kind === 'wrong') {
      tone(220, 0, 0.14, 'sawtooth', 0.05)
      tone(185, 0.1, 0.18, 'sawtooth', 0.04)
    } else if (kind === 'win') {
      tone(523.25, 0, 0.12, 'triangle', 0.09)
      tone(659.25, 0.1, 0.12, 'triangle', 0.09)
      tone(783.99, 0.2, 0.14, 'triangle', 0.09)
      tone(1046.5, 0.32, 0.28, 'triangle', 0.1)
    }
  } catch {
    // Ignore audio context restrictions
  }
}
