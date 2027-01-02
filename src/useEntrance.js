import { useLayoutEffect } from 'react'

const PARTS =
  '.about > div:first-child > *, .club, .skill-list > *, .panel, .github-mark, .journey-card, .contact-body > *, .foot-top > *, .foot-big, .foot-end'

// Each part of the page rises into place the first time it comes into view,
// after a reload as much as on a first visit. (The navbar and the first screen
// arrive through the styles, see the end of index.css.)
export function useEntrance() {
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const parts = [...document.querySelectorAll(PARTS)]
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach(({ target }, i) => {
          observer.unobserve(target)
          target.style.opacity = ''
          target.animate([{ opacity: 0, translate: '0 1.5rem' }, {}], {
            duration: 700,
            delay: 150 + i * 110, // one after another
            easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
            fill: 'backwards',
          })
        })
    })
    for (const el of parts) {
      el.style.opacity = '0'
      observer.observe(el)
    }
    return () => {
      observer.disconnect()
      for (const el of parts) el.style.opacity = ''
    }
  }, [])
}
