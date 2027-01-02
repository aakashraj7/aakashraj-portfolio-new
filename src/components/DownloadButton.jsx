import { useEffect, useState } from 'react'

const NAME = 'Aakashraj-S-Resume.pdf'
const LABEL = { idle: 'Download', busy: 'Downloading…', done: 'Downloaded ✓', failed: 'Try again' }
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

// Fetches the file itself, so it can say what is happening and ignore extra clicks.
export default function DownloadButton({ url }) {
  const [state, setState] = useState('idle')

  useEffect(() => {
    if (state !== 'done') return
    const timer = setTimeout(() => setState('idle'), 3000)
    return () => clearTimeout(timer)
  }, [state])

  const download = async () => {
    if (state === 'busy' || state === 'done') return
    setState('busy')
    try {
      // the short pause keeps a quick download from just flickering
      const [reply] = await Promise.all([fetch(url), pause(900)])
      if (!reply.ok) throw new Error(`Download failed: ${reply.status}`)
      const address = URL.createObjectURL(await reply.blob())
      const link = document.createElement('a')
      link.href = address
      link.download = NAME
      link.click()
      setTimeout(() => URL.revokeObjectURL(address), 10000)
      setState('done')
    } catch (error) {
      console.warn(error)
      setState('failed')
    }
  }

  return (
    <button className={`download ${state}`} aria-disabled={state === 'busy' || state === 'done'} onClick={download}>
      <span aria-live="polite">{LABEL[state]}</span>
    </button>
  )
}
