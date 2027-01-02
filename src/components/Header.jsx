import { useEffect, useRef, useState } from 'react'
import { profile, projects } from '../content'
import { setPath } from '../router'
import Mist from './Mist'
import MenuMark from './MenuMark'
import { openResume } from '../openResume'

const links = [
  ['about', 'About'],
  ['skills', 'Skills'],
  ['projects', 'Projects'],
  ['github', 'GitHub'],
  ['journey', 'Journey'],
]
const all = [...links, ['contact', 'Contact']]
const featured = projects.slice(0, 3)

export default function Header() {
  const [active, setActive] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const list = useRef(null)
  const pill = useRef(null)
  const toggle = useRef(null)

  // which section we are in
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setScrolled(window.scrollY > 20)
      let current = ''
      for (const [id] of all) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.5) current = id
      }
      setActive(current)
      return current
    }
    // only scrolling rewrites the address: on arrival it says where to go
    const request = () => (frame ||= requestAnimationFrame(() => setPath(update())))
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  // slide the white pill under the current link
  useEffect(() => {
    const place = () => {
      const link = list.current.querySelector('[aria-current]')?.parentElement
      pill.current.style.opacity = link ? 1 : 0
      if (!link) return
      pill.current.style.width = `${link.offsetWidth}px`
      pill.current.style.transform = `translateX(${link.offsetLeft}px)`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [active])

  // while the phone menu is open: page stays still, Escape closes it
  useEffect(() => {
    if (!open) return
    const main = document.querySelector('main')
    const button = toggle.current
    const wide = window.matchMedia('(min-width: 901px)')
    const close = () => setOpen(false)
    const key = (e) => e.key === 'Escape' && close()
    document.documentElement.classList.add('menu-open')
    main.inert = true
    window.addEventListener('keydown', key)
    wide.addEventListener('change', close)
    return () => {
      document.documentElement.classList.remove('menu-open')
      main.inert = false
      window.removeEventListener('keydown', key)
      wide.removeEventListener('change', close)
      button.focus({ preventScroll: true })
    }
  }, [open])

  const here = all.find(([id]) => id === active)?.[1]

  return (
    <>
      <a className="skip" href="/about">Skip to content</a>

      <header className={`bar ${scrolled || open ? 'solid-bar' : ''}`}>
        <a className="brand" href="/" onClick={() => setOpen(false)}>
          <i aria-hidden="true" />
          {profile.name}
        </a>

        <nav className="links" aria-label="Main">
          <ul ref={list}>
            <li className="pill" ref={pill} aria-hidden="true" />
            {links.map(([id, label]) => (
              <li
                key={id}
                className={id === 'projects' ? 'has-drop' : undefined}
                onKeyDown={(e) => e.key === 'Escape' && document.activeElement.blur()}
              >
                <a href={`/${id}`} aria-current={active === id ? 'location' : undefined}>
                  {label}
                  {id === 'projects' && <span aria-hidden="true"> ▾</span>}
                </a>
                {id === 'projects' && (
                  <div className="drop">
                    <ul className="drop-list">
                      {featured.map((p) => (
                        <li key={p.id}>
                          <a href={`/${p.id}`}>
                            <strong>{p.name}</strong>
                            <small>{p.kind}</small>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
            <li>
              <a href="/memories">Memories</a>
            </li>
            <li>
              <button onClick={openResume}>Resume</button>
            </li>
          </ul>
        </nav>

        <a className="button cta" href="/contact">Say hello</a>

        <span className="where" aria-hidden="true">{open ? 'Menu' : here}</span>
        <button
          ref={toggle}
          className="menu-button"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {[0, 1].map((row) => (
            <span key={row}>
              <b />
              <b />
              <b />
            </span>
          ))}
        </button>

        <Mist />
      </header>

      <nav id="menu" className={`menu ${open ? 'open' : ''}`} aria-label="Menu">
        <ol>
          {all.map(([id, label], i) => (
            <li key={id} style={{ '--i': i }}>
              <a href={`/${id}`} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>
                <small>0{i + 1}</small>
                {label}
              </a>
            </li>
          ))}
        </ol>
        <MenuMark open={open} />
        <p>
          <a href="/memories">Memories</a>
          <button
            onClick={() => {
              setOpen(false)
              openResume()
            }}
          >
            Resume
          </button>
          <a href={`mailto:${profile.email}`}>Email</a>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
        </p>
      </nav>
    </>
  )
}
