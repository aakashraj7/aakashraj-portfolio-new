import { useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import ClubCard from './components/ClubCard'
import Contact from './components/Contact'
import Footer from './components/Footer'
import GitHub from './components/GitHub'
import Journey from './components/Journey'
import Resume from './components/Resume'
import { openResume } from './openResume'
import { createDots } from './dots/engine'
import { openedAtStart, startRouter } from './router'
import { about, profile, projects, skills } from './content'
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
  const meter = useRef(null)
  const caption = useRef(null)
  const progress = useRef(null)
  const percent = useRef(null)
  const [shown, setShown] = useState(false)
  const [group, setGroup] = useState(0)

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
          onFrame({ alignment }) {
            if (meter.current) {
              const text = alignment === 100 ? 'Found it.' : `${alignment}% aligned`
              if (meter.current.textContent !== text) meter.current.textContent = text
            }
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

      <main id="top">
        <section className="hero" data-stage="hero">
          <p className="eyebrow">{profile.role}</p>
          <h1>{profile.name}</h1>
          <p className="lead">{profile.intro}</p>
          <div className="actions">
            <a className="button solid" href="/projects">Skip to projects</a>
            <button onClick={openResume}>View resume</button>
            <span className="hint">or scroll down ↓</span>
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
            <ul>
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

        <GitHub />

        <Journey />

        <Contact onPlane={(state) => dots.current?.post(state) ?? 0} />

        {/* a closing puzzle for mouse users; phones leave it out (see .name in the styles) */}
        <section className="name" data-stage="name">
          <h2 className="sr-only">{profile.name}</h2>
          <p className="eyebrow">Something is hiding in these dots</p>
          <div className="name-foot">
            <p>Move your pointer until it makes sense.</p>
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

        <Footer />
      </main>
    </>
  )
}
