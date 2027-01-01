import { flushSync } from 'react-dom'

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Changes the screen with the browser's own transition. Where there is none, and with reduced motion, it just changes.
 *  `after` runs once the new screen is in place and before it is shown, for example to set the scroll position. */
export function smooth(change: () => void, on = true, after?: () => void) {
  const now = () => { flushSync(change); after?.() }
  if (!on || !document.startViewTransition || still()) return now()
  // A quick second tap cuts the first animation short. That is fine, not an error.
  document.startViewTransition(now).ready.catch(() => {})
}
