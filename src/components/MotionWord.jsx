import { useEffect, useRef, useState } from 'react'

// A word made of the same noise as its background. It can only be seen while it moves.
export default function MotionWord({ word }) {
  const ref = useRef(null)
  const [moving, setMoving] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const movingRef = useRef(moving)
  useEffect(() => {
    movingRef.current = moving
  }, [moving])

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const W = 480
    const H = 200
    canvas.width = W
    canvas.height = H

    const noise = () => {
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const x = c.getContext('2d')
      x.fillStyle = '#000'
      x.fillRect(0, 0, W, H)
      x.fillStyle = '#fff'
      for (let i = 0; i < 9000; i++) x.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 2, 2)
      return c
    }
    const back = noise()
    const front = noise()

    // the moving noise, cut out in the shape of the word
    const layer = document.createElement('canvas')
    layer.width = W
    layer.height = H
    const l = layer.getContext('2d')

    let raf
    let shift = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (movingRef.current) shift = (shift + 1) % H
      l.globalCompositeOperation = 'source-over'
      l.drawImage(front, 0, shift)
      l.drawImage(front, 0, shift - H)
      l.globalCompositeOperation = 'destination-in'
      l.font = '700 120px "Space Grotesk", sans-serif'
      l.textAlign = 'center'
      l.textBaseline = 'middle'
      l.fillText(word, W / 2, H / 2, W * 0.92)
      g.drawImage(back, 0, 0)
      g.drawImage(layer, 0, 0)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [word])

  return (
    <figure className="illusion">
      <canvas ref={ref} role="img" aria-label={`Moving dots that spell the word ${word}`} />
      <figcaption>
        <span>{moving ? 'Read it? Now freeze it.' : 'Gone. It was only ever movement.'}</span>
        <button onClick={() => setMoving(!moving)}>{moving ? 'Freeze' : 'Move'}</button>
      </figcaption>
    </figure>
  )
}
