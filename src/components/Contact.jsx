import { useState } from 'react'
import { profile } from '../content'

// from .env; without it, Send falls back to the visitor's own email app
const KEY = import.meta.env.VITE_WEB3FORMS_KEY
const starters = ['Let’s build something together.', 'We have an opening for you.', 'Just saying hi!']

const pause = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000))

async function deliver(fields) {
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ access_key: KEY, subject: 'Hello from your portfolio', ...fields }),
    signal: AbortSignal.timeout(15000),
  })
  const reply = await res.json()
  if (!reply.success) throw new Error(reply.message)
}

// `onPlane` tells the dots how it is going, and returns how long the plane needs to finish
export default function Contact({ onPlane }) {
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('idle')
  const [note, setNote] = useState('')
  const sending = status === 'sending'

  const openEmailApp = () => {
    const query = `subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent(message)}`
    onPlane('sent')
    setTimeout(() => (window.location.href = `mailto:${profile.email}?${query}`), 900)
    setNote('Opening your email app. Nothing there? Copy the address below.')
  }

  const send = async (e) => {
    e.preventDefault()
    if (sending) return
    if (!KEY) return openEmailApp()
    const form = e.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    // a box only robots fill in
    if (fields.botcheck) return
    document.activeElement?.blur()
    // on a phone, bring the plane back into view
    if (window.matchMedia('(orientation: portrait)').matches) form.closest('section').scrollIntoView()
    setStatus('sending')
    setNote('Sending your message…')
    onPlane('sending')
    try {
      await deliver(fields)
      await pause(onPlane('sent'))
      setStatus('sent')
      setNote('Message sent. Thank you, I will reply soon.')
      setMessage('')
      form.reset()
    } catch {
      onPlane('failed')
      setStatus('failed')
      setNote(`That did not send. Please try again, or email ${profile.email}`)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setNote('Email address copied.')
    } catch {
      setNote(`Copy did not work. The address is ${profile.email}`)
    }
  }

  const edit = (text) => {
    setMessage(text)
    if (status !== 'sending') setStatus('idle')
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
              <button type="button" key={s} aria-pressed={message === s} onClick={() => edit(s)}>
                {s}
              </button>
            ))}
          </div>
          {/* only needed when the message is sent from here */}
          {KEY && (
            <div className="who">
              <label className="sr-only" htmlFor="name">Your name</label>
              <input id="name" name="name" required autoComplete="name" placeholder="Your name" />
              <label className="sr-only" htmlFor="email">Your email</label>
              <input id="email" name="email" type="email" required autoComplete="email" placeholder="Your email" />
              <input className="sr-only" type="checkbox" name="botcheck" tabIndex="-1" aria-hidden="true" />
            </div>
          )}
          <div className="composer">
            <label className="sr-only" htmlFor="message">Your message</label>
            <textarea id="message" name="message" rows="3" required placeholder="Your message…" value={message} onChange={(e) => edit(e.target.value)} />
            <button type="submit" className="button solid" aria-disabled={sending}>
              {sending ? 'Sending…' : status === 'sent' ? 'Sent ✓' : 'Send ↗'}
            </button>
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
