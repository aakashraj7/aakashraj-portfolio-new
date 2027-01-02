import { useEffect, useState } from 'react'
import ResumingDots from './ResumingDots'

// Where the visitor was when they left the page, if this load is a reload.
const reloaded = performance.getEntriesByType('navigation')[0]?.type === 'reload'
const place = reloaded ? Number(sessionStorage.getItem('place')) || 0 : 0
const names = { about: 'About', skills: 'Skills', projects: 'Projects', github: 'GitHub', journey: 'Journey', contact: 'Contact' }
const where = names[window.location.pathname.slice(1)]

// A short "welcome back" while the page settles, then straight to the same spot.
export default function Resuming({ skip }) {
  // 'show', then 'leaving' as it fades, then 'gone'
  const [stage, setStage] = useState(!skip && place > window.innerHeight / 3 ? 'show' : 'gone')

  useEffect(() => {
    const save = () => sessionStorage.setItem('place', String(Math.round(window.scrollY)))
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [])

  useEffect(() => {
    if (stage === 'gone') return
    if (stage === 'leaving') {
      const timer = setTimeout(() => setStage('gone'), 500)
      return () => clearTimeout(timer)
    }
    // after the router has made its own jump to the section
    const jump = setTimeout(() => window.scrollTo({ top: place, behavior: 'instant' }), 1200)
    const leave = setTimeout(() => setStage('leaving'), 2200)
    return () => {
      clearTimeout(jump)
      clearTimeout(leave)
    }
  }, [stage])

  if (stage === 'gone') return null
  return (
    <div className={`resuming ${stage}`} role="status">
      <ResumingDots />
      <p>Resuming your session</p>
      <small>{where ? `Taking you back to ${where}` : 'Taking you back'}</small>
      <b aria-hidden="true" />
    </div>
  )
}
