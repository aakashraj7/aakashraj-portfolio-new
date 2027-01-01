import { useEffect, useRef, useState } from 'react'
import MotionWord from './components/MotionWord'
import { createDots } from './dots/engine'
import { about, certificates, journey, profile, projects, skills } from './content'

const External = ({ href, children }) => (
  <a className="button" href={href} target="_blank" rel="noreferrer">
    {children} ↗
  </a>
)

// The intro plays on the first visit in a tab. Add ?intro to the address to see it again.
const playIntro =
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  (new URLSearchParams(window.location.search).has('intro') ||
    (!window.location.hash && !sessionStorage.getItem('intro-seen')))
if (playIntro) {
  window.history.scrollRestoration = 'manual'
  document.documentElement.classList.add('intro')
}

const finishIntro = () => {
  document.documentElement.classList.remove('intro')
  sessionStorage.setItem('intro-seen', '1')
}

export default function App() {
  const host = useRef(null)
  const dots = useRef(null)
  const labels = useRef([])
  const meter = useRef(null)
  const [shown, setShown] = useState(false)
  const [group, setGroup] = useState(0)

  useEffect(() => {
    let cancelled = false
    // shapes are drawn with the web font, so wait for it (but never for long)
    const fonts = document.fonts.load('700 100px "Space Grotesk"').catch(() => {})
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (cancelled) return
      try {
        if (playIntro) window.scrollTo(0, 0)
        dots.current = createDots(host.current, {
          intro: playIntro,
          onIntroEnd: finishIntro,
          onFrame({ alignment, labels: positions }) {
            if (meter.current) {
              const text = alignment === 100 ? 'Found it.' : `${alignment}% aligned`
              if (meter.current.textContent !== text) meter.current.textContent = text
            }
            positions.forEach((p, i) => {
              const el = labels.current[i]
              if (!el) return
              el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`
              el.style.opacity = p.front ? 1 : 0.4
            })
          },
        })
      } catch (error) {
        // No WebGL: the page still reads normally without the dots.
        console.warn('Dots disabled:', error)
        document.documentElement.classList.add('no-dots')
        finishIntro()
      }
    })
    return () => {
      cancelled = true
      dots.current?.destroy()
      dots.current = null
    }
  }, [])

  // Any attempt to scroll, tap or type skips the intro.
  useEffect(() => {
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const skip = () => dots.current?.skipIntro()
    events.forEach((e) => window.addEventListener(e, skip, { passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, skip))
  }, [])

  // Show skill labels only while the skills section is on screen.
  const skillsRef = useRef(null)
  const [skillsVisible, setSkillsVisible] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSkillsVisible(e.isIntersecting), { threshold: 0.7 })
    io.observe(skillsRef.current)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div className="stage" ref={host} aria-hidden="true" />

      <div className="intro-ui">
        <p aria-hidden="true">
          <span>It starts with one dot.</span>
          <span>Then thousands.</span>
        </p>
        <button>Skip intro</button>
      </div>

      <header className="bar">
        <a href="#top">● {profile.name}</a>
        <nav>
          <a href="#projects">Projects</a>
          <a href="#journey">Journey</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <div className={`labels ${skillsVisible ? 'on' : ''}`} aria-hidden="true">
        {skills.map((s, i) => (
          <button
            key={s.group}
            tabIndex={-1}
            ref={(el) => (labels.current[i] = el)}
            className={group === i ? 'active' : ''}
            onClick={() => setGroup(i)}
          >
            {s.group}
          </button>
        ))}
      </div>

      <main id="top">
        <section className="hero" data-stage="hero">
          <p className="eyebrow">{profile.role}</p>
          <h1>{profile.name}</h1>
          <p className="lead">{profile.intro}</p>
          <div className="actions">
            <a className="button solid" href="#projects">Skip to projects</a>
            <span className="hint">or scroll, and look again ↓</span>
          </div>
        </section>

        <section className="name" data-stage="name">
          <h2 className="sr-only">{profile.name}</h2>
          <p className="eyebrow">Something is hiding in these dots</p>
          <div className="name-foot">
            <p>Move your pointer (or drag) until it makes sense.</p>
            <p className="meter" ref={meter}>0% aligned</p>
            <button
              onClick={() => {
                dots.current?.reveal()
                setShown(!shown)
              }}
            >
              {shown ? 'Hide it again' : 'Show me'}
            </button>
          </div>
        </section>

        <section className="about" data-stage="about">
          <div>
            <p className="eyebrow">About</p>
            <h2>I like turning problems into working products.</h2>
            <p>{about.text}</p>
            <dl>
              {about.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <MotionWord word="BUILDER" />
        </section>

        <section className="skills" data-stage="skills" ref={skillsRef}>
          <div className="panel">
            <p className="eyebrow">Skills</p>
            <h2>Spin the globe.</h2>
            <p>Drag sideways, or pick a group.</p>
            <ul className="groups">
              {skills.map((s, i) => (
                <li key={s.group} className={group === i ? 'active' : ''}>
                  <button onClick={() => setGroup(i)}>{s.group}</button>
                  <span>{s.items.join(' · ')}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div id="projects">
          {projects.map((p, i) => (
            <section key={p.id} className={`project ${i % 2 ? 'flip' : ''}`} data-stage={p.shape}>
              <article className="panel">
                <p className="eyebrow">
                  Project {i + 1} of {projects.length} · {p.when}
                </p>
                <h2>{p.name}</h2>
                <p className="kind">{p.kind}</p>
                <p>{p.text}</p>
                <ul className="tags">
                  {p.tech.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="actions">
                  {p.live && <External href={p.live}>Live demo</External>}
                  {p.code && <External href={p.code}>Code</External>}
                </div>
              </article>
            </section>
          ))}
        </div>

        <section className="journey" data-stage="journey" id="journey">
          <div className="panel">
            <p className="eyebrow">Journey</p>
            <h2>So far.</h2>
            <ol>
              {journey.map(([when, what]) => (
                <li key={what}>
                  <time>{when}</time>
                  <span>{what}</span>
                </li>
              ))}
            </ol>
            <p className="certs">Certificates: {certificates.join(' · ')}</p>
          </div>
        </section>

        <section className="contact" data-stage="contact" id="contact">
          <h2>Say hello.</h2>
          <p>Thousands of dots, back to one. The next one could be yours.</p>
          <div className="actions">
            <a className="button solid" href={`mailto:${profile.email}`}>{profile.email}</a>
            <External href={profile.github}>GitHub</External>
            <External href={profile.linkedin}>LinkedIn</External>
          </div>
          <a className="replay" href="?intro">Replay intro</a>
        </section>
      </main>
    </>
  )
}
