import { RichMath } from './RichMath'

interface MascotProps {
  tipTitle: string
  tipText: string
  onNextTip: () => void
}

/**
 * "পাই-পেঁচা" (Pi-Owl) — MathArtist's friendly Bengali folk-art owl artist
 * wearing a beret and holding a paintbrush & golden compass.
 */
export function Mascot({ tipTitle, tipText, onNextTip }: MascotProps) {
  return (
    <div className="mascot-wrap">
      <button
        type="button"
        className="mascot-bubble"
        onClick={onNextTip}
        title="আরেকটি মজার কৌশল দেখতে ক্লিক করো"
        aria-live="polite"
      >
        <span className="mascot-tag">পাই-পেঁচার কৌশল · {tipTitle}</span>
        <span className="mascot-text">
          <RichMath text={tipText} inline />
        </span>
        <span className="mascot-hint">আরেকটি কৌশল দেখো ↻</span>
      </button>

      <div className="mascot-figure" aria-hidden="true">
        <svg viewBox="0 0 180 155" width="164" height="142">
          {/* Wooden branch */}
          <path
            d="M12 138 Q90 124 168 136"
            stroke="#5a4a3a"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="152" cy="133" r="6" fill="#3b8463" />
          <ellipse cx="163" cy="126" rx="9" ry="5" transform="rotate(-24 163 126)" fill="#6bc49c" />

          {/* Claws */}
          <path d="M74 128 L72 136 M80 128 L80 137 M102 128 L102 137 M108 128 L110 136" stroke="#d4a64a" strokeWidth="3.5" strokeLinecap="round" />

          {/* Owl Body */}
          <ellipse cx="90" cy="86" rx="44" ry="45" fill="#233338" />
          {/* Warm soft mist belly with subtle alpona scallops */}
          <ellipse cx="90" cy="96" rx="28" ry="30" fill="#f3f6f2" />
          <path
            d="M72 90 Q78 96 84 90 Q90 96 96 90 Q102 96 108 90"
            stroke="#2a7b72"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M76 104 Q83 110 90 104 Q97 110 104 104"
            stroke="#c7963a"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />

          {/* Wings */}
          <path d="M47 74 Q32 94 52 114 Q58 98 56 80 Z" fill="#182529" />
          <path d="M133 74 Q148 94 128 114 Q122 98 124 80 Z" fill="#182529" />

          {/* Paintbrush tucked in right wing */}
          <g transform="rotate(22 140 92)">
            <rect x="135" y="42" width="6" height="66" rx="3" fill="#d4a64a" />
            <rect x="134" y="34" width="8" height="10" rx="2" fill="#d2dbd8" />
            <path d="M134 34 Q138 14 142 34 Z" fill="#7a6696" />
          </g>

          {/* Ear tufts */}
          <path d="M56 50 L46 30 L68 42 Z" fill="#233338" />
          <path d="M124 50 L134 30 L112 42 Z" fill="#233338" />

          {/* Artist Beret */}
          <ellipse cx="88" cy="36" rx="34" ry="11" transform="rotate(-8 88 36)" fill="#2a7b72" />
          <path d="M84 25 L86 19" stroke="#2a7b72" strokeWidth="4" strokeLinecap="round" />
          {/* Soft gold Pi pin on beret */}
          <text x="86" y="40" textAnchor="middle" fontSize="14" fontWeight="800" fill="#edd18d" fontFamily="serif">
            π
          </text>

          {/* Big expressive eyes */}
          <circle cx="74" cy="64" r="14" fill="#f7faf7" stroke="#d4a64a" strokeWidth="3" />
          <circle cx="106" cy="64" r="14" fill="#f7faf7" stroke="#d4a64a" strokeWidth="3" />
          <circle cx="76" cy="64" r="6.5" fill="#182428" />
          <circle cx="108" cy="64" r="6.5" fill="#182428" />
          <circle cx="78.5" cy="61.5" r="2.3" fill="#ffffff" />
          <circle cx="110.5" cy="61.5" r="2.3" fill="#ffffff" />

          {/* Beak */}
          <polygon points="90,68 83,79 97,79" fill="#d4a64a" />

          {/* Tiny brass divider held on left */}
          <g transform="translate(36 86) rotate(-18)">
            <line x1="0" y1="0" x2="-9" y2="28" stroke="#dfb665" strokeWidth="3" strokeLinecap="round" />
            <line x1="0" y1="0" x2="9" y2="28" stroke="#dfb665" strokeWidth="3" strokeLinecap="round" />
            <circle cx="0" cy="0" r="4" fill="#2a7b72" stroke="#dfb665" strokeWidth="2" />
          </g>
        </svg>
      </div>
    </div>
  )
}
