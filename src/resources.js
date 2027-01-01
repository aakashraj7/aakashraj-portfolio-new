// Everything the page needs before it can run smoothly. The intro waits for all of it.
import clubLogo from './assets/club-logo.png'
import { requestGitHub } from './github'

const LIMIT = 10000 // never hold a visitor longer than this for one thing

const fonts = [
  '300 1em "Space Grotesk"',
  '500 1em "Space Grotesk"',
  '700 1em "Space Grotesk"',
  '400 1em "Space Mono"',
  '900 1em "Doto"',
]

// resolves when the task does, fails or takes too long: a missing extra must not trap anyone
const settle = (task) =>
  new Promise((done) => {
    const timer = setTimeout(done, LIMIT)
    task.catch(() => {}).then(() => {
      clearTimeout(timer)
      done()
    })
  })

export function loadResources(onProgress) {
  const logo = new Image()
  logo.src = clubLogo

  // the dots draw their shapes from these, so they come first
  const essential = [...fonts.map((f) => document.fonts.load(f)), logo.decode()]
  const page = new Promise((done) =>
    document.readyState === 'complete' ? done() : window.addEventListener('load', done, { once: true }),
  )
  const tasks = [...essential, page, requestGitHub()].map(settle)

  let loaded = 0
  tasks.forEach((task) => task.then(() => onProgress(++loaded / tasks.length)))

  return {
    logo,
    essential: Promise.all(tasks.slice(0, essential.length)),
    all: Promise.all(tasks),
  }
}
