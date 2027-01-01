// Hands the latest resume PDF from FlowCV to the site. A browser is not allowed to
// read it from FlowCV directly, so this runs on the server (and in `yarn dev`).
const TOKEN = '2rfusm3ln2sd' // the end of the FlowCV share link
const SOURCE = `https://app.flowcv.com/api/public/download_resume?token=${TOKEN}`
// The last PDF FlowCV gave us, for when it says no (it allows only a few downloads
// in a few minutes). It lives in memory, so a restarted server starts without one.
let saved = null

export default async function handler(req, res) {
  // always ask for the newest one first
  try {
    const reply = await fetch(SOURCE, { signal: AbortSignal.timeout(8000) })
    if (!reply.ok || !reply.headers.get('content-type')?.includes('pdf')) throw new Error(`FlowCV said ${reply.status}`)
    saved = Buffer.from(await reply.arrayBuffer())
  } catch (error) {
    console.warn('Serving the last saved resume:', error.message)
  }
  if (!saved) {
    res.statusCode = 502
    return res.end('The resume could not be fetched.')
  }
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'inline; filename="Aakashraj-S-Resume.pdf"')
  // nothing in between may keep a copy, or updates would show up late
  res.setHeader('Cache-Control', 'no-store')
  res.end(saved)
}
