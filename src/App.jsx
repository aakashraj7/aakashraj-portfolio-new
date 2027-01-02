import { useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import ClubCard from './components/ClubCard'
import Contact from './components/Contact'
import Footer from './components/Footer'
import GitHub from './components/GitHub'
import Journey from './components/Journey'
import Resume from './components/Resume'
import Resuming from './components/Resuming'
import { openResume } from './openResume'
import { useEntrance } from './useEntrance'
import { createDots } from './dots/engine'
import { openedAtStart, startRouter } from './router'
import { about, highlights, profile, projects, skills } from './content'
import { loadResources } from './resources'

const External = ({ href, children }) => (
  <a className="button" href={href} target="_blank" rel="noreferrer">
    {children} ↗
  </a>
)

// The intro plays on the first visit in a tab. Add ?intro to the address to see it again.
const playIntro =
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  (new URLSearchParams(window.location.search).has('intro') ||
    (openedAtStart && !sessionStorage.getItem('intro-seen')))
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
  const caption = useRef(null)
  const progress = useRef(null)
  const percent = useRef(null)
  const [group, setGroup] = useState(0)
  const skillList = useRef(null)
  const [skillsSeen, setSkillsSeen] = useState(false)
  const [held, setHeld] = useState(false) // a mouse or keyboard is on the list
  const cycling = skillsSeen && !held && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    let cancelled = false
    // the bar shows what has really loaded, and never runs ahead of the animation
    let loaded = 0
    let played = 0
    const paint = () => {
      const done = Math.min(loaded, played)
      progress.current.style.transform = `scaleX(${done})`
      percent.current.textContent = `${Math.round(done * 100)}% loaded`
    }
    const resources = loadResources((fraction) => {
      loaded = fraction
      paint()
    })
    resources.essential.then(() => {
      if (cancelled) return
      try {
        if (playIntro) window.scrollTo(0, 0)
        dots.current = createDots(host.current, {
          intro: playIntro,
          logo: resources.logo,
          ready: resources.all,
          onIntroStep(text, done) {
            caption.current.textContent = text
            played = Math.max(played, done) // the shapes may repeat while loading
            paint()
          },
          onIntroEnd() {
            percent.current.textContent = '100% loaded'
            finishIntro()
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

  useEffect(() => {
    dots.current?.setGroup(group)
  }, [group])

  useEffect(() => startRouter(), [])
  useEntrance()

  // The skills take turns by themselves, so nobody has to know about hovering.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSkillsSeen(entry.isIntersecting), { threshold: 0.6 })
    observer.observe(skillList.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!cycling) return
    const timer = setTimeout(() => setGroup((group + 1) % skills.length), 3000)
    return () => clearTimeout(timer)
  }, [cycling, group])

  // Any attempt to scroll, tap or type skips the intro.
  useEffect(() => {
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const skip = () => dots.current?.skipIntro()
    events.forEach((e) => window.addEventListener(e, skip, { passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, skip))
  }, [])

  return (
    <>
      <div className="stage" ref={host} aria-hidden="true" />

      <div className="intro-ui">
        <div className="boot" aria-hidden="true">
          <p><span ref={caption}>Waking up</span><em>...</em></p>
          <i><b ref={progress} /></i>
          <small ref={percent}>0% loaded</small>
        </div>
        <button>Skip animation</button>
      </div>

      <Header />
      <Resume />
      <Resuming skip={playIntro} />

      <main id="top">
        <section className="hero" data-stage="hero">
          <p className="eyebrow">{profile.role}</p>
          <h1>{profile.name}</h1>
          <p className="lead">
            {profile.intro} <span className="craft">{profile.craft}</span>
          </p>
          <div className="actions">
            <a className="button solid" href="/projects">Skip to projects</a>
            <button onClick={openResume}>View resume</button>
            <span className="hint">or scroll down ↓</span>
          </div>
          <ul className="highlights">
            {highlights.map(([big, small], i) => (
              <li key={small} style={{ '--i': i }}>
                <strong>{big}</strong>
                <span>{small}</span>
              </li>
            ))}
          </ul>
          {/* the list is there twice so that it can loop without a gap */}
          <div className="ticker" aria-hidden="true">
            <ul>
              {[0, 1].flatMap((copy) =>
                skills.flatMap((s) => s.items).map((item) => <li key={copy + item}>{item}</li>),
              )}
            </ul>
          </div>
        </section>

        <section className="about" data-stage="about" id="about">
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
          <ClubCard />
        </section>

        <section className="skills" data-stage="skills" id="skills">
          <div className="skill-list">
            <p className="eyebrow">Skills</p>
            <h2>What I work with.</h2>
            <ul
              ref={skillList}
              className={cycling ? 'cycling' : undefined}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setHeld(false)}
              onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
              onBlur={() => setHeld(false)}
            >
              {skills.map((s, i) => (
                <li key={s.group}>
                  <button
                    aria-pressed={group === i}
                    onClick={() => setGroup(i)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setGroup(i)}
                    onFocus={() => setGroup(i)}
                  >
                    <span className="skill-group">{s.group}</span>
                    <span className="skill-items">
                      {s.items.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div id="projects">
          {projects.map((p, i) => (
            <section key={p.id} id={p.id} className={`project ${i % 2 ? 'flip' : ''}`} data-stage={p.shape}>
              <article className="panel">
                <p className="card-top">
                  <span>
                    <span className="sr-only">Featured project </span>
                    <strong>0{i + 1}</strong> / 0{projects.length}
                  </span>
                  <span>{p.when}</span>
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
                  {p.live && (
                    <a className="button solid" href={p.live} target="_blank" rel="noreferrer">
                      Live demo ↗
                    </a>
                  )}
                  {p.code && <External href={p.code}>Code</External>}
                </div>
              </article>
            </section>
          ))}
        </div>

        <GitHub />

        <Journey />

        <Contact onPlane={(state) => dots.current?.post(state) ?? 0} />

        <Footer />
      </main>
    </>
  )
}
