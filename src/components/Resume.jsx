import { useEffect, useRef, useState } from 'react'
import ResumeLoader from './ResumeLoader'

const PDF = '/api/resume' // always the latest from FlowCV, see api/resume.js
const LEAST = 1800 // long enough to watch the particles form the page

// The resume as a plain PDF in a window over the page. Nothing is copied into
// the site, so edits made on FlowCV show up without touching it.
export default function Resume() {
  const ref = useRef(null)
  const pages = useRef(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('loading') // 'loading', 'ready' or 'failed'

  useEffect(() => {
    const show = () => {
      if (!ref.current.open) ref.current.showModal()
      setStatus('loading')
      setOpen(true)
    }
    window.addEventListener('open-resume', show)
    return () => window.removeEventListener('open-resume', show)
  }, [])

  useEffect(() => {
    if (!open) return
    const stop = new AbortController()
    const host = pages.current
    const wait = new Promise((done) => setTimeout(done, LEAST))
    import('../resumePdf')
      .then(({ drawResume }) => drawResume(PDF, host, stop.signal))
      .then(() => wait)
      .then(() => stop.signal.aborted || setStatus('ready'))
      .catch((error) => {
        if (stop.signal.aborted) return
        console.warn(error)
        setStatus('failed')
      })
    return () => {
      stop.abort()
      host.replaceChildren()
    }
  }, [open])

  return (
    <dialog
      className="resume"
      aria-label="Resume"
      ref={ref}
      onClose={() => setOpen(false)}
      // a click on the dimmed backdrop closes it
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div>
        <header>
          <p>Resume</p>
          <a className="button" href={PDF} download="Aakashraj-S-Resume.pdf">Download</a>
          <button onClick={() => ref.current.close()}>Close</button>
        </header>
        <div className="paper">
          {open && status === 'loading' && <ResumeLoader />}
          {status === 'failed' && <p role="status">The resume did not load. Please close this and try again.</p>}
          <div ref={pages} hidden={status !== 'ready'} />
        </div>
      </div>
    </dialog>
  )
}
