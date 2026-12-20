import { useId, type CSSProperties } from 'react'

/** The b. monogram: a heavy b (Onest) with a chamfered top and a square terracotta full stop. Also the favicon. */
export default function BMark({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const cut = useId()
  return (
    <svg viewBox="-0.9 3.2 87.4 83.6" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={cut}>
          <path d="M-50 -50H600V600H-50V21.6L4.6 21.6L17 8.7V-50Z" />
        </clipPath>
      </defs>
      <path fill="currentColor" clipPath={`url(#${cut})`} d="M36.80 80.8Q34.6 80.8 31.8 80.4Q29.0 80.0 26.15 78.6Q23.3 77.2 20.70 74.3L20.6 80.0H5.10V9.20H21.0V33.0Q24.1 29.5 28.40 27.9Q32.7 26.29 37.4 26.29Q45.1 26.29 50.05 29.84Q55.0 33.4 57.45 39.55Q59.90 45.69 59.90 53.59Q59.90 61.4 57.45 67.55Q55.0 73.7 49.90 77.25Q44.80 80.8 36.80 80.8ZM32.9 66.6Q37.4 66.6 39.85 64.55Q42.30 62.5 43.30 59.4Q44.30 56.3 44.30 53.09Q44.30 50.0 43.2 47.15Q42.1 44.3 39.6 42.55Q37.1 40.8 32.9 40.8Q29.0 40.8 26.3 42.55Q23.6 44.3 22.25 47.25Q20.90 50.2 20.90 53.59Q20.90 57.0 22.15 60.0Q23.40 63.0 26.05 64.8Q28.70 66.6 32.9 66.6Z" />
      <rect x="65" y="64.5" width="15.5" height="15.5" fill="var(--terra)" />
    </svg>
  )
}
