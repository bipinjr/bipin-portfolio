import PlaceHero from '../components/PlaceHero'
import { useEffect } from 'react'
import { L } from '../components/bits'

export default function NotFound() {
  // a missing page still answers 200 on a single-page site, so tell search engines not to list it
  useEffect(() => {
    const tag = document.createElement('meta')
    tag.name = 'robots'
    tag.content = 'noindex'
    document.head.appendChild(tag)
    return () => tag.remove()
  }, [])
  return (
    <>
      <PlaceHero id="plaza" title={<>Lost in the <span className="serif">clouds</span></>} lead="This page isn't on the island. Jr can fly you back to the plaza." />
      <L to="/" className="btn btn-solid mt-6">
        Go back home
      </L>
    </>
  )
}
