import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { startTransitions } from './transition'

// first, so that the screen is up before the page starts to build
const reveal = startTransitions()

// Two pages: the portfolio, and /memories. Each is loaded only when it is the one opened.
const page = window.location.pathname.startsWith('/memories') ? import('./memories/Memories.jsx') : import('./App.jsx')

page.then(({ default: Page }) => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  )
  // a moment for the page to draw and settle before it is shown
  setTimeout(reveal, 250)
})
