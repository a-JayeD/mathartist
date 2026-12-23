import { bn } from '../lib/bangla'
import type { ThemeMode } from '../lib/progress'

export type NavTab = 'map' | 'studio' | 'formulas' | 'mock' | 'khata'

interface NavbarProps {
  active: NavTab
  wrongCount: number
  xp: number
  theme: ThemeMode
  sound: boolean
  onNavigate: (tab: NavTab) => void
  onCycleTheme: () => void
  onToggleSound: () => void
}

export function Navbar({
  active,
  wrongCount,
  xp,
  theme,
  sound,
  onNavigate,
  onCycleTheme,
  onToggleSound,
}: NavbarProps) {
  const themeIcon = theme === 'dark' ? '🌙' : theme === 'light' ? '☀️' : '🌗'
  const themeLabel = theme === 'dark' ? 'ডার্ক থিম' : theme === 'light' ? 'লাইট থিম' : 'অটো থিম'

  return (
    <nav className="topnav" aria-label="মূল নেভিগেশন">
      <div className="wrap topnav-inner">
        <button type="button" className="brand" onClick={() => onNavigate('map')}>
          <span className="brand-mark" aria-hidden="true">π</span>
          <span className="brand-text">
            <strong>গণিত শিল্পী</strong>
            <small>MathArtist · নবম-দশম</small>
          </span>
        </button>

        <div className="nav-links" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={active === 'map'}
            className={`nav-btn ${active === 'map' ? 'on' : ''}`}
            onClick={() => onNavigate('map')}
          >
            🗺️ অধ্যায় মানচিত্র
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active === 'studio'}
            className={`nav-btn ${active === 'studio' ? 'on' : ''}`}
            onClick={() => onNavigate('studio')}
          >
            🎨 শিল্পশালা
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active === 'formulas'}
            className={`nav-btn ${active === 'formulas' ? 'on' : ''}`}
            onClick={() => onNavigate('formulas')}
          >
            📐 সূত্রের খাতা
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active === 'mock'}
            className={`nav-btn ${active === 'mock' ? 'on' : ''}`}
            onClick={() => onNavigate('mock')}
          >
            ⏱️ মডেল টেস্ট
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active === 'khata'}
            className={`nav-btn ${active === 'khata' ? 'on' : ''}`}
            onClick={() => onNavigate('khata')}
          >
            📓 ভুলের খাতা
            {wrongCount > 0 && <span className="nav-badge">{bn(wrongCount)}</span>}
          </button>
        </div>

        <div className="nav-utils">
          <span className="xp-pill" title="মোট XP">
            ★ {bn(xp)} XP
          </span>
          <button
            type="button"
            className="util-btn"
            onClick={onToggleSound}
            aria-label={sound ? 'শব্দ বন্ধ করো' : 'শব্দ চালু করো'}
            title={sound ? 'শব্দ চালু আছে' : 'শব্দ বন্ধ আছে'}
          >
            {sound ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            className="util-btn"
            onClick={onCycleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            {themeIcon}
          </button>
        </div>
      </div>
    </nav>
  )
}
