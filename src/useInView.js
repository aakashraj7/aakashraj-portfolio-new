import { useEffect, useState } from 'react'

// True while enough of the element is on screen. Returns a ref callback to attach.
export function useInView(threshold = 0.3) {
  const [node, setNode] = useState(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        // leave only once it is fully gone, so it does not flicker at the edge
        if (entry.intersectionRatio >= threshold) setSeen(true)
        else if (!entry.isIntersecting) setSeen(false)
      },
      { threshold: [0, threshold] },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [node, threshold])

  return [setNode, seen]
}
