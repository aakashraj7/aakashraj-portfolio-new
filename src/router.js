// Clean addresses (/about rather than a "#" link). Links stay ordinary <a href="/about">,
// and a click scrolls to the section with that id instead of loading a new page.
const opened = window.location.hash ? `/${window.location.hash.slice(1)}` : window.location.pathname

export const openedAtStart = opened === '/' || opened === '/top'

function show(path, behavior) {
  const id = path.slice(1)
  if (!id || id === 'top') return window.scrollTo({ top: 0, behavior })
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior })
  // keyboard users carry on from the section they jumped to
  target.tabIndex = -1
  target.focus({ preventScroll: true })
}

// keeps the address in step with the section being read, without adding history entries
export function setPath(id) {
  const path = `/${id}`
  if (window.location.pathname !== path) window.history.replaceState(null, '', path)
}

export function startRouter() {
  window.history.scrollRestoration = 'manual'

  const click = (e) => {
    const link = e.target.closest('a[href^="/"]')
    if (!link || link.target || link.hasAttribute('download') || link.search || link.pathname.startsWith('/memories') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const path = link.pathname
    if (window.location.pathname !== path) window.history.pushState(null, '', path)
    // a frame later, so the phone menu has let go of the page
    requestAnimationFrame(() => show(path, 'auto'))
  }
  const back = () => show(window.location.pathname, 'auto')
  document.addEventListener('click', click)
  window.addEventListener('popstate', back)

  // opened straight on a section: jump there, and again once late content has settled
  let timer = 0
  if (!openedAtStart) {
    window.history.replaceState(null, '', opened)
    show(opened, 'instant')
    let moved = false
    const touched = () => (moved = true)
    for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(name, touched, { once: true, passive: true })
    }
    timer = setTimeout(() => !moved && show(opened, 'instant'), 900)
  }

  return () => {
    clearTimeout(timer)
    document.removeEventListener('click', click)
    window.removeEventListener('popstate', back)
  }
}
