import { useEffect, useRef, useState } from 'react'

// The full screen film. It picks the tall cut for an upright screen and the wide one otherwise.
export default function Player({ event, onClose }) {
  const dialog = useRef(null)
  const video = useRef(null)
  const bar = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [failed, setFailed] = useState(false)
  // chosen once, so turning the phone half way does not restart the film
  const [cut] = useState(() => (window.matchMedia('(orientation: portrait)').matches ? 'tall' : 'wide'))

  useEffect(() => {
    dialog.current.showModal()
    // a browser may refuse to start by itself; the play button covers that
    video.current.play().catch(() => {})
    let raf = 0
    const tick = () => {
      const v = video.current
      if (v?.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const toggle = () => {
    const v = video.current
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }

  return (
    <dialog
      ref={dialog}
      className="player"
      aria-label={`${event.name} film`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <video
        ref={video}
        src={event.video[cut]}
        muted
        playsInline
        preload="auto"
        onClick={toggle}
        onPlay={() => {
          setPlaying(true)
          setEnded(false)
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setEnded(true)}
        onError={() => setFailed(true)}
      />
      {failed && <p className="player-error" role="alert">The film could not be loaded. Check your connection and try again.</p>}
      <div className="player-bar">
        <div className="player-line" aria-hidden="true">
          <b ref={bar} />
        </div>
        <button onClick={toggle} autoFocus>{ended ? 'Replay' : playing ? 'Pause' : 'Play'}</button>
        <button onClick={onClose}>Close ✕</button>
      </div>
    </dialog>
  )
}
