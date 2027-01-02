import { useEffect, useState } from 'react'
import { profile } from '../content'
import FooterName from './FooterName'
import { openResume } from '../openResume'

const sections = ['About', 'Skills', 'Projects', 'GitHub', 'Journey', 'Contact']

const chennaiTime = () =>
  new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })

export default function Footer() {
  const [time, setTime] = useState(chennaiTime)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const clock = setInterval(() => setTime(chennaiTime()), 15000)
    return () => clearInterval(clock)
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-cta">
          <div>
            <div>
              <h2>Have an idea? Let’s build it.</h2>
              <p>Tell me what you are working on and I will get back to you.</p>
            </div>
            <div className="foot-acts">
              <a className="button solid" href="/contact">Say hello ↗</a>
              <button onClick={() => navigator.clipboard.writeText(profile.email).then(() => setCopied(true))}>
                {copied ? 'Email copied ✓' : 'Copy email'}
              </button>
            </div>
          </div>
        </div>
        <div className="foot-who">
          <p className="foot-name">{profile.name}</p>
          <p>{profile.intro}</p>
          <p className="foot-clock">
            <i aria-hidden="true" />
            Chennai · {time}
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="eyebrow">Explore</p>
          <ul>
            {sections.map((s) => (
              <li key={s}>
                <a href={`/${s.toLowerCase()}`}>{s}</a>
              </li>
            ))}
            <li>
              <a href="/memories">Memories</a>
            </li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow">Connect</p>
          <ul>
            <li><a href={`mailto:${profile.email}`}>Email</a></li>
            <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a></li>
            <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a></li>
            <li><button onClick={openResume}>Resume</button></li>
          </ul>
        </div>
      </div>
      <FooterName text={profile.shortName} />
      <div className="foot-end">
        <p>© {new Date().getFullYear()} {profile.name}. All rights reserved.</p>
        <a href="/top">Back to top ↑</a>
      </div>
    </footer>
  )
}
