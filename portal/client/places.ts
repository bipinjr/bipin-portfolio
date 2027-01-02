import type { Word } from './words'

import type { Spot } from '../ui/Isle'

// Each part of the dashboard is a place on the island, looked after by its host, as on the portfolio.
export type PlaceId = 'home' | 'website' | 'progress' | 'needs' | 'visits' | 'payments' | 'ask'
export const PLACES: Record<Exclude<PlaceId, 'home'>, { word: Word; title: Word; say: Word; spot: Spot; picture: string; at: string }> = {
  website: { word: 'website', title: 'h_website', say: 'say_website', spot: 'foundry', picture: '/images/places/foundry.webp', at: '38% 55%' },
  progress: { word: 'progress', title: 'h_progress', say: 'say_progress', spot: 'summit', picture: '/images/places/summit.webp', at: '60% 45%' },
  needs: { word: 'p_needs', title: 'h_needs', say: 'say_needs', spot: 'clock', picture: '/images/places/clock.webp', at: '50% 40%' },
  visits: { word: 'p_visits', title: 'h_visits', say: 'say_visits', spot: 'lighthouse', picture: '/images/places/lighthouse.webp', at: '68% 25%' },
  payments: { word: 'payments', title: 'h_payments', say: 'say_payments', spot: 'harbour', picture: '/images/places/harbour.webp', at: '45% 40%' },
  ask: { word: 'p_ask', title: 'h_ask', say: 'say_ask', spot: 'lab', picture: '/images/places/glasshouse.webp', at: '35% 45%' },
}
export const ALL = ['home', ...Object.keys(PLACES)] as PlaceId[]
/** What fits under a thumb. The rest is one tap away, on the first screen. */
export const THUMB: PlaceId[] = ['home', 'website', 'payments', 'ask']
export const wordOf = (p: PlaceId): Word => (p === 'home' ? 'home' : PLACES[p].word)
