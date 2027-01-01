import { flushSync } from 'react-dom'

/** Fades from one screen to the next where the browser can. Everywhere else, and with reduced motion, it just changes. */
export function smooth(change: () => void, on = true) {
  if (!on || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  document.startViewTransition(() => flushSync(change))
}
