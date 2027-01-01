// Draws the resume PDF as plain pages. Loaded only when the resume is opened.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = worker

export async function drawResume(url, host, signal) {
  const reply = await fetch(url, { signal })
  if (!reply.ok) throw new Error(`Resume request failed: ${reply.status}`)
  const task = getDocument({ data: await reply.arrayBuffer() })
  signal.addEventListener('abort', () => task.destroy())
  const pdf = await task.promise
  // sharp when zoomed in, without huge canvases on phones
  const width = Math.min(2200, Math.max(1400, host.clientWidth * window.devicePixelRatio))
  const sheets = []

  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const size = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: width / size.width })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, viewport }).promise

    const sheet = document.createElement('div')
    sheet.className = 'sheet'
    sheet.append(canvas)
    // keep the resume's links clickable
    for (const note of await page.getAnnotations()) {
      if (!note.url) continue
      const [x1, y1] = size.convertToViewportPoint(note.rect[0], note.rect[1])
      const [x2, y2] = size.convertToViewportPoint(note.rect[2], note.rect[3])
      const link = document.createElement('a')
      link.href = note.url
      link.target = '_blank'
      link.rel = 'noreferrer'
      link.setAttribute('aria-label', note.url)
      Object.assign(link.style, {
        left: `${(Math.min(x1, x2) / size.width) * 100}%`,
        top: `${(Math.min(y1, y2) / size.height) * 100}%`,
        width: `${(Math.abs(x2 - x1) / size.width) * 100}%`,
        height: `${(Math.abs(y2 - y1) / size.height) * 100}%`,
      })
      sheet.append(link)
    }
    sheets.push(sheet)
  }
  signal.throwIfAborted()
  host.replaceChildren(...sheets)
}
