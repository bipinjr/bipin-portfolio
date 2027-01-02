import { useEffect, useState } from 'react'

type Review = { person: string; business: string; body: string }

// What clients said, once they have allowed it and Bipin has approved it. With none, the page shows nothing here.
export default function Reviews() {
  const [list, setList] = useState<Review[]>([]), [example, setExample] = useState(false)
  useEffect(() => {
    fetch('/api/portal?do=reviews').then((r) => (r.ok ? r.json() : null)).then((d) => { if (Array.isArray(d?.reviews)) { setList(d.reviews); setExample(!!d.example) } }).catch(() => {})
  }, [])
  if (!list.length) return null
  return (
    <section className="mx-auto max-w-[78rem] px-5 py-16 sm:px-10" aria-labelledby="rev-h">
      <h2 id="rev-h" className="display text-3xl sm:text-4xl">What clients say</h2>
      {example && <p className="mt-2 text-muted">Examples only, with made-up names. No real client wrote these.</p>}
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {list.map((r) => (
          <li key={`${r.business}${r.body}`} className="rounded-3xl border border-rule bg-card p-6">
            <blockquote>{r.body}</blockquote>
            <p className="mt-3 text-sm text-muted">{example && 'Example. '}{r.person}, {r.business}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
