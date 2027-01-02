import { useEffect, useRef, useState } from 'react'
import { certificates, journey } from '../content'

// entries without a year are shown under a giant "Also"
const parse = (when) => {
  const year = when.match(/\d{4}/)?.[0]
  return { year: year || 'Also', month: year ? when.replace(year, '').trim() : '' }
}

const steps = [
  ...journey.map(([when, title, detail, memory]) => ({ ...parse(when), title, details: [detail], memory })),
  { ...parse('Also'), title: 'Certificates', details: certificates },
]

// The screen holds still inside the tunnel while scrolling walks through the steps.
export default function Journey() {
  const section = useRef(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const box = section.current.getBoundingClientRect()
      const progress = -box.top / Math.max(1, box.height - window.innerHeight)
      setStep(Math.min(steps.length - 1, Math.max(0, Math.floor(progress * steps.length))))
    }
    const request = () => (frame ||= requestAnimationFrame(update))
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  const goTo = (i) => {
    const box = section.current.getBoundingClientRect()
    const travel = box.height - window.innerHeight
    window.scrollTo({ top: window.scrollY + box.top + ((i + 0.5) / steps.length) * travel })
  }

  return (
    <section className="journey" data-stage="journey" id="journey" ref={section} style={{ '--steps': steps.length }}>
      <div className="journey-view">
        <div className="journey-card">
          <header>
            <h2>Journey so far</h2>
            <p aria-hidden="true">
              {String(step + 1).padStart(2, '0')} <span>/ {String(steps.length).padStart(2, '0')}</span>
            </p>
          </header>

          <div className="journey-body">
            {/* a new key replays the entrance whenever the year changes */}
            <p className="year" key={steps[step].year} aria-hidden="true">{steps[step].year}</p>

            <ol>
              {steps.map((s, i) => (
                <li key={s.title} className={i === step ? 'now' : i < step ? 'past' : ''}>
                  <time>{[s.month, s.year === 'Also' ? '' : s.year].filter(Boolean).join(' ')}</time>
                  <h3>{s.title}</h3>
                  {s.details.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  {s.memory && (
                    <a className="button solid journey-watch" href={`/memories#${s.memory}`} tabIndex={i === step ? undefined : -1}>
                      Open memory →
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </div>

          <a className="journey-all" href="/memories">See all memories →</a>

          <div className="journey-steps">
            {steps.map((s, i) => (
              <button
                key={s.title}
                className={i <= step ? 'done' : ''}
                aria-label={`Step ${i + 1} of ${steps.length}: ${s.title}`}
                aria-current={i === step ? 'step' : undefined}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
