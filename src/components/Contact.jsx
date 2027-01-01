import { useState } from 'react'
import { profile } from '../content'

const starters = ['Let’s build something together.', 'We have an opening for you.', 'Just saying hi!']

// A message box that hands over to the visitor's own email app, so no server is needed.
export default function Contact({ onSend }) {
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')

  const send = (e) => {
    e.preventDefault()
    onSend()
    const query = `subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent(message)}`
    // give the plane a moment to take off
    setTimeout(() => (window.location.href = `mailto:${profile.email}?${query}`), 900)
    setNote('Opening your email app. Nothing there? Copy the address below.')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setNote('Email address copied.')
    } catch {
      setNote(`Copy did not work. The address is ${profile.email}`)
    }
  }

  return (
    <section className="contact" data-stage="contact" id="contact">
      {/* on tall screens the dots draw the plane in this space */}
      <div className="plane-space" data-plane aria-hidden="true" />
      <div className="contact-body">
        <h2>Say hello.</h2>
        <p className="lead">Write a line, press send, and watch it fly.</p>

        <form onSubmit={send}>
          <div className="starters">
            {starters.map((s) => (
              <button type="button" key={s} aria-pressed={message === s} onClick={() => setMessage(s)}>
                {s}
              </button>
            ))}
          </div>
          <div className="composer">
            <label className="sr-only" htmlFor="message">Your message</label>
            <textarea id="message" rows="3" required placeholder="Your message…" value={message} onChange={(e) => setMessage(e.target.value)} />
            <button type="submit" className="button solid">Send ↗</button>
          </div>
        </form>
        <p className="note" aria-live="polite">{note}</p>

        <ul className="reach">
          <li>
            <span>{profile.email}</span>
            <button type="button" onClick={copy}>Copy</button>
          </li>
          <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a></li>
          <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a></li>
        </ul>
        <a className="replay" href="/?intro">Replay intro</a>
      </div>
    </section>
  )
}
