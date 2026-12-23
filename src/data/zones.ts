import type { ZoneId } from './types'

export interface ZoneMeta {
  id: ZoneId
  step: number
  title: string
  subtitle: string
  colorVar: string
  softVar: string
  symbol: string
}

export const ZONES: ZoneMeta[] = [
  {
    id: 'number',
    step: 1,
    title: 'সংখ্যা ও সেটের দুনিয়া',
    subtitle: 'বাস্তব সংখ্যার রহস্য, সংখ্যারেখা, ভেনচিত্র আর ফাংশনের জাদু',
    colorVar: 'var(--z-number)',
    softVar: 'var(--teal-soft)',
    symbol: 'ℝ',
  },
  {
    id: 'algebra',
    step: 2,
    title: 'বীজগণিতের কৌশলঘর',
    subtitle: 'সূত্র, সূচক-লগারিদম, সমীকরণের দাঁড়িপাল্লা, অনুপাত আর ধারার ছন্দ',
    colorVar: 'var(--z-algebra)',
    softVar: 'var(--shobuj-soft)',
    symbol: 'x²',
  },
  {
    id: 'geometry',
    step: 3,
    title: 'জ্যামিতির আলপনা',
    subtitle: 'রেখা-কোণ-ত্রিভুজ, কম্পাস অঙ্কন, বৃত্ত, সদৃশতা আর ক্ষেত্রফলের প্রমাণ',
    colorVar: 'var(--z-geometry)',
    softVar: 'var(--neel-soft)',
    symbol: '△',
  },
  {
    id: 'trig',
    step: 4,
    title: 'ত্রিকোণমিতি ও উচ্চতা',
    subtitle: 'কোণ মেপেই মিনার-পাহাড়ের উচ্চতা আর নদীর প্রস্থ বের করার কৌশল',
    colorVar: 'var(--z-trig)',
    softVar: 'var(--holud-soft)',
    symbol: 'sin',
  },
  {
    id: 'measure',
    step: 5,
    title: 'পরিমিতি ও পরিসংখ্যান',
    subtitle: 'জমি-ট্যাংকের মাপজোখ আর ক্রিকেট-পরীক্ষার ডেটা বিশ্লেষণ',
    colorVar: 'var(--z-measure)',
    softVar: 'var(--golapi-soft)',
    symbol: 'π',
  },
]

export const ZONE_BY_ID: Record<ZoneId, ZoneMeta> = Object.fromEntries(
  ZONES.map((z) => [z.id, z]),
) as Record<ZoneId, ZoneMeta>

export interface RankTier {
  minXp: number
  title: string
  badge: string
}

export const RANKS: RankTier[] = [
  { minXp: 0, title: 'অঙ্কুর শিল্পী', badge: '🌱' },
  { minXp: 150, title: 'রেখাশিল্পী', badge: '✏️' },
  { minXp: 400, title: 'বীজগণিত-বীর', badge: '🧩' },
  { minXp: 800, title: 'জ্যামিতি-জাদুকর', badge: '📐' },
  { minXp: 1400, title: 'ত্রিকোণমিতি-গুরু', badge: '🧭' },
  { minXp: 2200, title: 'গণিত শিল্পী', badge: '🎨' },
  { minXp: 3500, title: 'মহাশিল্পী', badge: '👑' },
]

export function getRank(xp: number): { current: RankTier; next: RankTier | null } {
  let current = RANKS[0]
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r
  }
  const next = RANKS.find((r) => r.minXp > xp) ?? null
  return { current, next }
}
