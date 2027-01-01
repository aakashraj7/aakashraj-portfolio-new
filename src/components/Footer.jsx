import { profile } from '../content'
import { openResume } from '../openResume'

const sections = ['About', 'Skills', 'Projects', 'GitHub', 'Journey', 'Contact']

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-who">
          <p className="foot-name">{profile.name}</p>
          <p>{profile.intro}</p>
        </div>
        <nav aria-label="Footer">
          <p className="eyebrow">Explore</p>
          <ul>
            {sections.map((s) => (
              <li key={s}>
                <a href={`/${s.toLowerCase()}`}>{s}</a>
              </li>
            ))}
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
      <div className="foot-end">
        <p>© {new Date().getFullYear()} {profile.name}. All rights reserved.</p>
        <a href="/top">Back to top ↑</a>
      </div>
    </footer>
  )
}
