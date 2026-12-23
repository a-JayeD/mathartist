import { useEffect, useRef, useState } from 'react'
import type { LabProps } from './types'
import { bn } from '../lib/bangla'

type SceneKind = 'minar' | 'tree'

function fmt(n: number, digits = 2): string {
  const fixed = Number(n.toFixed(digits))
  return bn(fixed)
}

export default function Lab10({ onSolve, solved }: LabProps) {
  const [distance, setDistance] = useState(30)
  const [angle, setAngle] = useState(35)
  const [eyeHeight, setEyeHeight] = useState(1.5)
  const [scene, setScene] = useState<SceneKind>('minar')
  const [showExtras, setShowExtras] = useState(true)

  const rad = (angle * Math.PI) / 180
  const tanVal = Math.tan(rad)
  const deltaH = distance * tanVal
  const totalH = eyeHeight + deltaH
  const sightLen = distance / Math.cos(rad)
  const shadowLen = totalH / tanVal

  const isChallengeMet = distance === 20 && eyeHeight === 0 && angle === 45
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

  // Uniform world-to-SVG scale so angles are always geometrically exact
  const W = 540
  const H = 340
  const groundY = 286
  const towerX = 432
  const maxSpanX = 320
  const maxSpanY = 212

  const scale = Math.min(maxSpanX / Math.max(distance, 18), maxSpanY / Math.max(totalH, 18))
  const obsX = towerX - distance * scale
  const eyeY = groundY - eyeHeight * scale
  const topY = groundY - totalH * scale
  const shadowX = Math.max(24, towerX - shadowLen * scale)

  // Elevation & depression angle arcs
  const arcR = Math.max(24, Math.min(44, distance * scale * 0.34))
  const elevEndX = obsX + arcR * Math.cos(rad)
  const elevEndY = eyeY - arcR * Math.sin(rad)

  const depArcR = Math.max(22, Math.min(40, distance * scale * 0.3))
  const depEndX = towerX - depArcR * Math.cos(rad)
  const depEndY = topY + depArcR * Math.sin(rad)

  // Student visual figure height (at least readable if eyeHeight > 0)
  const towerHpx = Math.max(24, groundY - topY)
  const minarW = Math.max(36, Math.min(68, towerHpx * 0.38))

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="উচ্চতা ও উন্নতি কোণ সিমুলেটর">
          <defs>
            <linearGradient id="l10-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--neel-soft)" stopOpacity="0.65" />
              <stop offset="100%" stopColor="var(--card-2)" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="l10-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--shobuj-soft)" />
              <stop offset="100%" stopColor="var(--paper-2)" />
            </linearGradient>
          </defs>

          {/* Sky & Ground */}
          <rect x="0" y="0" width={W} height={groundY} fill="url(#l10-sky)" rx="12" />
          <rect x="0" y={groundY} width={W} height={H - groundY} fill="url(#l10-ground)" rx="6" />
          <line x1="12" y1={groundY} x2={W - 12} y2={groundY} stroke="var(--shobuj)" strokeWidth="2.5" />

          {/* Sun indicator in top right */}
          <circle cx="496" cy="44" r="18" fill="var(--holud)" opacity="0.85" />
          <circle cx="496" cy="44" r="24" fill="var(--holud)" opacity="0.22" />

          {/* Shadow along ground */}
          {showExtras && (
            <g>
              <line
                x1={shadowX}
                y1={groundY + 5}
                x2={towerX}
                y2={groundY + 5}
                stroke="var(--ink-2)"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.24"
              />
              <text
                x={(shadowX + towerX) / 2}
                y={groundY + 24}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="var(--ink-2)"
              >
                ছায়া = {fmt(shadowLen, 1)} মি.
              </text>
            </g>
          )}

          {/* Landmark: Shaheed Minar or Palm Tree */}
          {scene === 'minar' ? (
            <g>
              {/* Iconic red sun behind Shaheed Minar */}
              <circle
                cx={towerX + 20}
                cy={topY + towerHpx * 0.48}
                r={Math.max(16, Math.min(34, towerHpx * 0.25))}
                fill="var(--sindoor)"
                opacity="0.85"
              />
              {/* Base platform */}
              <rect
                x={towerX - 8}
                y={groundY - 9}
                width={minarW + 20}
                height="9"
                rx="2"
                fill="var(--card)"
                stroke="var(--ink-2)"
                strokeWidth="1.4"
              />
              {/* Left small frame */}
              <rect
                x={towerX - 2}
                y={groundY - towerHpx * 0.62}
                width={minarW * 0.24}
                height={towerHpx * 0.57}
                fill="var(--card)"
                stroke="var(--ink)"
                strokeWidth="1.6"
              />
              {/* Tall central frame reaching exact topY */}
              <path
                d={`M ${towerX + minarW * 0.26} ${groundY - 9}
                    L ${towerX + minarW * 0.26} ${topY + towerHpx * 0.16}
                    L ${towerX + minarW * 0.14} ${topY}
                    L ${towerX + minarW * 0.66} ${topY}
                    L ${towerX + minarW * 0.72} ${topY + towerHpx * 0.16}
                    L ${towerX + minarW * 0.72} ${groundY - 9} Z`}
                fill="var(--card)"
                stroke="var(--ink)"
                strokeWidth="2"
              />
              {/* Inner pillars of central frame */}
              <line
                x1={towerX + minarW * 0.42}
                y1={topY + 2}
                x2={towerX + minarW * 0.42}
                y2={groundY - 9}
                stroke="var(--ink-2)"
                strokeWidth="1.5"
              />
              <line
                x1={towerX + minarW * 0.56}
                y1={topY + 2}
                x2={towerX + minarW * 0.56}
                y2={groundY - 9}
                stroke="var(--ink-2)"
                strokeWidth="1.5"
              />
              {/* Right small frame */}
              <rect
                x={towerX + minarW * 0.78}
                y={groundY - towerHpx * 0.55}
                width={minarW * 0.24}
                height={towerHpx * 0.5}
                fill="var(--card)"
                stroke="var(--ink)"
                strokeWidth="1.6"
              />
            </g>
          ) : (
            <g>
              {/* Palm tree trunk */}
              <path
                d={`M ${towerX - 5} ${groundY}
                    Q ${towerX + 6} ${topY + towerHpx * 0.55}, ${towerX + 1} ${topY + 14}
                    L ${towerX + 7} ${topY + 14}
                    Q ${towerX + 14} ${topY + towerHpx * 0.55}, ${towerX + 8} ${groundY} Z`}
                fill="var(--ink-2)"
                opacity="0.78"
              />
              {/* Palm crown right at topY */}
              <g transform={`translate(${towerX + 4}, ${topY + 14})`}>
                <path d="M 0 0 Q -26 -14 -38 2 Q -18 -2 0 4 Z" fill="var(--shobuj)" />
                <path d="M 0 0 Q 28 -14 40 3 Q 18 -1 0 4 Z" fill="var(--shobuj)" />
                <path d="M 0 0 Q -18 -20 -6 -14 Q -4 -8 0 0 Z" fill="var(--shobuj)" />
                <path d="M 0 0 Q 18 -20 26 -10 Q 12 -8 0 0 Z" fill="var(--shobuj)" />
                <path d="M 0 0 Q 0 -18 4 -14 Q 6 -6 0 0 Z" fill="var(--shobuj)" />
                <circle cx="-4" cy="5" r="4" fill="var(--holud)" />
                <circle cx="4" cy="6" r="4" fill="var(--holud)" />
              </g>
            </g>
          )}

          {/* Shaded Right Triangle */}
          <polygon
            points={`${obsX},${eyeY} ${towerX},${eyeY} ${towerX},${topY}`}
            fill="var(--holud)"
            opacity="0.16"
          />

          {/* Right angle symbol */}
          <rect
            x={towerX - 11}
            y={eyeY - 11}
            width="11"
            height="11"
            fill="none"
            stroke="var(--ink-2)"
            strokeWidth="1.5"
          />

          {/* Vertical height measurement line */}
          <line
            x1={towerX}
            y1={topY}
            x2={towerX}
            y2={groundY}
            stroke="var(--shobuj)"
            strokeWidth="2.8"
            strokeDasharray="6 4"
          />

          {/* Eye-level horizontal baseline */}
          <line
            x1={obsX}
            y1={eyeY}
            x2={towerX}
            y2={eyeY}
            stroke="var(--neel)"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />

          {/* Clinometer sightline (Hypotenuse) */}
          <line
            x1={obsX}
            y1={eyeY}
            x2={towerX}
            y2={topY}
            stroke="var(--sindoor)"
            strokeWidth="3"
          />

          {/* Top horizontal ray & Depression Angle */}
          {showExtras && (
            <g>
              <line
                x1={Math.max(obsX - 18, 36)}
                y1={topY}
                x2={towerX}
                y2={topY}
                stroke="var(--neel)"
                strokeWidth="1.8"
                strokeDasharray="5 5"
                opacity="0.85"
              />
              <path
                d={`M ${towerX - depArcR} ${topY} A ${depArcR} ${depArcR} 0 0 0 ${depEndX} ${depEndY}`}
                fill="none"
                stroke="var(--neel)"
                strokeWidth="2.4"
              />
              <text
                x={towerX - depArcR - 8}
                y={topY + 18}
                textAnchor="end"
                fontSize="12"
                fontWeight="700"
                fill="var(--neel)"
              >
                অবনতি {bn(angle)}°
              </text>
            </g>
          )}

          {/* Elevation angle arc */}
          <path
            d={`M ${obsX + arcR} ${eyeY} A ${arcR} ${arcR} 0 0 0 ${elevEndX} ${elevEndY}`}
            fill="none"
            stroke="var(--sindoor)"
            strokeWidth="2.8"
          />
          <text
            x={obsX + arcR + 7}
            y={eyeY - 8}
            fontSize="13"
            fontWeight="700"
            fill="var(--sindoor)"
          >
            θ = {bn(angle)}°
          </text>

          {/* Student / Clinometer at observation point */}
          {eyeHeight > 0 ? (
            <g>
              {/* Student body */}
              <line
                x1={obsX - 6}
                y1={groundY}
                x2={obsX - 3}
                y2={Math.min(eyeY + 8, groundY - 12)}
                stroke="var(--ink)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <line
                x1={obsX + 2}
                y1={groundY}
                x2={obsX - 3}
                y2={Math.min(eyeY + 8, groundY - 12)}
                stroke="var(--ink)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <line
                x1={obsX - 3}
                y1={Math.min(eyeY + 8, groundY - 12)}
                x2={obsX - 3}
                y2={Math.min(eyeY + 2, groundY - 22)}
                stroke="var(--neel)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle
                cx={obsX - 3}
                cy={Math.min(eyeY - 2, groundY - 27)}
                r="5.5"
                fill="var(--holud)"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              {/* Eye-height bracket */}
              <line
                x1={obsX - 18}
                y1={eyeY}
                x2={obsX - 18}
                y2={groundY}
                stroke="var(--golapi)"
                strokeWidth="2"
              />
              <text
                x={obsX - 23}
                y={(eyeY + groundY) / 2 + 4}
                textAnchor="end"
                fontSize="11.5"
                fontWeight="700"
                fill="var(--golapi)"
              >
                e={fmt(eyeHeight, 1)}
              </text>
            </g>
          ) : (
            <g>
              {/* Ground clinometer marker */}
              <polygon
                points={`${obsX},${eyeY} ${obsX - 8},${eyeY + 12} ${obsX + 8},${eyeY + 12}`}
                fill="var(--golapi)"
                opacity="0.85"
              />
            </g>
          )}
          <circle cx={obsX} cy={eyeY} r="4.5" fill="var(--sindoor)" stroke="var(--card)" strokeWidth="1.5" />
          <circle cx={towerX} cy={topY} r="4.5" fill="var(--shobuj)" stroke="var(--card)" strokeWidth="1.5" />

          {/* Dimension labels */}
          <text
            x={(obsX + towerX) / 2}
            y={eyeY + (eyeHeight === 0 ? -7 : 16)}
            textAnchor="middle"
            fontSize="13"
            fontWeight="700"
            fill="var(--neel)"
          >
            দূরত্ব d = {bn(distance)} মি.
          </text>

          <g transform={`translate(${towerX + 12}, ${(topY + groundY) / 2})`}>
            <rect
              x="-2"
              y="-15"
              width="88"
              height="30"
              rx="8"
              fill="var(--card)"
              stroke="var(--shobuj)"
              strokeWidth="1.5"
            />
            <text x="42" y="4" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--shobuj)">
              h = {fmt(totalH, 1)} মি.
            </text>
          </g>

          {/* Sightline label */}
          <text
            x={(obsX + towerX) / 2 - 14}
            y={(eyeY + topY) / 2 - 10}
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fill="var(--sindoor)"
          >
            দৃষ্টিরেখা {fmt(sightLen, 1)} মি.
          </text>
        </svg>
      </div>

      <div className="lab-panel">
        <div className="row">
          <button
            type="button"
            className={`chip ${scene === 'minar' ? 'on' : ''}`}
            onClick={() => setScene('minar')}
          >
            শহীদ মিনার
          </button>
          <button
            type="button"
            className={`chip ${scene === 'tree' ? 'on' : ''}`}
            onClick={() => setScene('tree')}
          >
            তালগাছ
          </button>
          <button
            type="button"
            className={`chip ${showExtras ? 'on' : ''}`}
            onClick={() => setShowExtras((v) => !v)}
          >
            অবনতি কোণ ও ছায়া
          </button>
        </div>

        <div className="ctrl">
          <label htmlFor="l10-dist">
            <span>অনুভূমিক দূরত্ব (d)</span>
            <output>{bn(distance)} মিটার</output>
          </label>
          <input
            id="l10-dist"
            type="range"
            min={10}
            max={80}
            step={1}
            value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
          />
        </div>

        <div className="ctrl">
          <label htmlFor="l10-angle">
            <span>উন্নতি কোণ (θ)</span>
            <output>{bn(angle)}°</output>
          </label>
          <input
            id="l10-angle"
            type="range"
            min={15}
            max={75}
            step={1}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
          <div className="row">
            {[30, 45, 60].map((deg) => (
              <button
                key={deg}
                type="button"
                className={`btn sm ${angle === deg ? 'primary' : 'soft'}`}
                onClick={() => setAngle(deg)}
              >
                {bn(deg)}°
              </button>
            ))}
          </div>
        </div>

        <div className="ctrl">
          <label htmlFor="l10-eye">
            <span>চোখের উচ্চতা (e)</span>
            <output>{fmt(eyeHeight, 1)} মিটার</output>
          </label>
          <input
            id="l10-eye"
            type="range"
            min={0}
            max={2}
            step={0.5}
            value={eyeHeight}
            onChange={(e) => setEyeHeight(Number(e.target.value))}
          />
        </div>

        <div className="readout">
          <div className="small muted">মোট উচ্চতা: h = e + d·tan θ</div>
          <div className="big">{fmt(totalH, 2)} মিটার</div>
          <div className="small" style={{ marginTop: 6 }}>
            tan {bn(angle)}° ≈ <b>{fmt(tanVal, 3)}</b> · অবনতি কোণ = <b>{bn(angle)}°</b>
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            হিসাব: {fmt(eyeHeight, 1)} + {bn(distance)} × {fmt(tanVal, 3)} = {fmt(totalH, 2)} মি.
          </div>
        </div>

        <div className="lab-note">
          💡 শীর্ষ থেকে নিচে তাকালে যে <b>অবনতি কোণ</b> তৈরি হয়, একান্তর কোণ বলে সেটি উন্নতি কোণ θ-এর একদম সমান!
        </div>

        <div className={`lab-challenge ${done ? 'done' : ''}`}>
          <b>{done ? '🎉 দারুণ! চ্যালেঞ্জ সম্পন্ন!' : '🎯 মিনি চ্যালেঞ্জ'}</b>
          <p style={{ margin: '4px 0 0' }}>
            {done
              ? 'ঠিক বলেছ! ৪৫° কোণে tan ৪৫° = ১, তাই ভূমি ২০ মিটার হলে উচ্চতাও ঠিক ২০ মিটার হয়।'
              : 'দূরত্ব d = ২০ মিটার ও চোখের উচ্চতা e = ০ মিটার রেখে কোণ θ এমনভাবে ঠিক করো যেন মিনারের উচ্চতা ঠিক ২০ মিটার হয়!'}
          </p>
        </div>
      </div>
    </div>
  )
}
