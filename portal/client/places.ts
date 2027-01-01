import type { Word } from './words'

// Each part of the dashboard is a place on the island, with its own picture and colour (see .desk in portal.css).
export type PlaceId = 'home' | 'website' | 'progress' | 'needs' | 'visits' | 'payments' | 'ask'
export const PLACES: Record<Exclude<PlaceId, 'home'>, { word: Word; picture: string; at: string }> = {
  website: { word: 'website', picture: '/images/places/foundry.webp', at: '38% 55%' },
  progress: { word: 'progress', picture: '/images/places/summit.webp', at: '60% 45%' },
  needs: { word: 'p_needs', picture: '/images/places/clock.webp', at: '50% 40%' },
  visits: { word: 'p_visits', picture: '/images/places/lighthouse.webp', at: '68% 25%' },
  payments: { word: 'payments', picture: '/images/places/harbour.webp', at: '45% 40%' },
  ask: { word: 'p_ask', picture: '/images/places/glasshouse.webp', at: '35% 45%' },
}
export const ALL = ['home', ...Object.keys(PLACES)] as PlaceId[]
/** What fits under a thumb. The rest is one tap away, on the first screen. */
export const THUMB: PlaceId[] = ['home', 'website', 'payments', 'ask']
export const wordOf = (p: PlaceId): Word => (p === 'home' ? 'home' : PLACES[p].word)
