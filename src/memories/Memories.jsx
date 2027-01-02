import { useCallback, useEffect, useState } from 'react'
import { profile } from '../content'
import { events, photo } from './events'
import Portrait from './Portrait'
import Player from './Player'
import './memories.css'

// Everything about one event sits in its own card, so the page just grows as events are added.
function Memory({ event, onPlay }) {
  const [shown, setShown] = useState(0)
  const [flipping, setFlipping] = useState(false)
  // the other photos are only downloaded once a mouse has been on the card
  const [visited, setVisited] = useState(false)

  // a mouse resting on the card flips through the photos
  useEffect(() => {
    if (!flipping) return
    const timer = setInterval(() => setShown((n) => (n + 1) % event.photos), 900)
    return () => {
      clearInterval(timer)
      setShown(0)
    }
  }, [flipping, event.photos])

  return (
    <li
      className="memory"
      id={event.id}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        setVisited(true)
        setFlipping(true)
      }}
      onPointerLeave={() => setFlipping(false)}
    >
      <div className="memory-cover">
        {Array.from({ length: visited ? event.photos : 1 }, (_, i) => (
          <img key={i} src={photo(event.id, i + 1)} alt="" className={i === shown ? 'on' : undefined} />
        ))}
        <span className="memory-result">{event.result}</span>
      </div>

      <div className="memory-body">
        <p className="memory-meta">
          {event.place} · {event.when}
        </p>
        <h2>{event.name}</h2>
        <p>{event.text}</p>
      </div>

      {/* nothing says there is a film: the whole card quietly opens it */}
      <button className="memory-open" onClick={() => onPlay(event)} aria-label={`${event.name}, play film`} />
    </li>
  )
}

export default function Memories() {
  // the event whose film is playing, if any
  const [open, setOpen] = useState(null)

  const show = useCallback((event) => {
    window.history.pushState({ film: event.id }, '')
    setOpen(event)
  }, [])
  const close = useCallback(() => window.history.back(), [])

  useEffect(() => {
    document.title = `Memories · ${profile.name}`
    // the Back button closes whatever is on top
    const back = () => setOpen(null)
    window.addEventListener('popstate', back)
    // /memories#cipher-cop arrives at that card. The page is drawn late, so scroll by hand.
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
    return () => window.removeEventListener('popstate', back)
  }, [])

  return (
    <>
      <header className="bar solid-bar memories-bar">
        <a className="brand" href="/">
          <i aria-hidden="true" />
          {profile.name}
        </a>
        <a className="button" href="/journey">← Portfolio</a>
      </header>

      <main className="memories">
        <div className="memories-head">
          <div>
            <p className="eyebrow">Memories</p>
            <h1>Beyond the code.</h1>
            <p className="lead">The events where I built, presented and learned with my team.</p>

          </div>
          <Portrait alt={profile.name} />
        </div>

        <ul className="memory-list">
          {events.map((event) => (
            <Memory key={event.id} event={event} onPlay={show} />
          ))}
        </ul>

        <div className="memories-end">
          <h2>Want to build something together?</h2>
          <div>
            <a className="button solid" href="/contact">Say hello ↗</a>
            <a className="button" href="/projects">See my projects</a>
          </div>
        </div>
      </main>

      {open && <Player event={open} onClose={close} />}
    </>
  )
}
