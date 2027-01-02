// The CipherCop 2026 memory film. One story, two layouts: wide (laptop) and tall (phone).
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { loadFont as loadGrotesk } from '@remotion/google-fonts/SpaceGrotesk'
import { loadFont as loadMono } from '@remotion/google-fonts/SpaceMono'

const { fontFamily: grotesk } = loadGrotesk('normal', { weights: ['300', '700'], subsets: ['latin'] })
const { fontFamily: mono } = loadMono('normal', { weights: ['400', '700'], subsets: ['latin'] })

export const FPS = 30
const BLUE = '#59b8f0'
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&<>/'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
const ease = { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) }
const photo = (id) => staticFile(`cipher-cop/${id}.jpg`)
const useTall = () => {
  const { width, height } = useVideoConfig()
  return height > width
}

// text that settles out of random characters, left to right
const Decrypt = ({ text, at = 0, speed = 1.2, style }) => {
  const frame = useCurrentFrame() - at
  const done = Math.floor(frame * speed)
  const out = [...text].map((ch, i) => {
    if (ch === ' ' || i < done) return ch
    if (i > done + 8 || frame < 0) return ' '
    return GLYPHS[Math.floor(random(`${text}${i}${Math.floor(frame / 2)}`) * GLYPHS.length)]
  })
  return <div style={{ whiteSpace: 'pre', fontFamily: mono, ...style }}>{out.join('')}</div>
}

// a photo that fills its box and keeps drifting. `focus` is what must stay in view.
const Shot = ({ id, focus = '50% 50%', from = 1.04, to = 1.14, dur = 90, style }) => {
  const frame = useCurrentFrame()
  const scale = interpolate(frame, [0, dur], [from, to], clamp)
  return (
    <div style={{ position: 'relative', overflow: 'hidden', width: '100%', height: '100%', ...style }}>
      <Img
        src={photo(id)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, transform: `scale(${scale})`, transformOrigin: focus }}
      />
    </div>
  )
}

// the whole photo, never cut, over a dark blurred copy of itself
const Whole = ({ id, dur = 90 }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill>
      <Img src={photo(id)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(50px) brightness(0.3)', transform: 'scale(1.2)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Img src={photo(id)} style={{ maxWidth: '100%', maxHeight: '100%', transform: `scale(${interpolate(frame, [0, dur], [1, 1.07], clamp)})` }} />
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

// two wide photos, one above the other, so nobody is cut out on a phone
const Stack = ({ ids, dur = 90 }) => (
  <AbsoluteFill style={{ gap: 12, background: '#000' }}>
    {ids.map(([id, focus]) => (
      <div key={id} style={{ flex: 1, minHeight: 0 }}>
        <Shot id={id} focus={focus} from={1} to={1.06} dur={dur} />
      </div>
    ))}
  </AbsoluteFill>
)

// the caption on each chapter. `top` moves it up when the bottom of a photo is busy.
const Label = ({ no, title, top }) => {
  const frame = useCurrentFrame()
  const tall = useTall()
  const rise = interpolate(frame, [4, 20], [40, 0], ease)
  const show = interpolate(frame, [4, 14], [0, 1], clamp)
  return (
    <AbsoluteFill style={{ justifyContent: top ? 'flex-start' : 'flex-end', padding: top ? '150px 64px 0' : tall ? '0 64px 200px' : '0 96px 80px', background: `linear-gradient(${top ? '#000e, transparent 35%' : 'transparent 55%, #000d'})` }}>
      <div style={{ transform: `translateY(${rise}px)`, opacity: show }}>
        <div style={{ fontFamily: mono, fontSize: tall ? 30 : 26, color: BLUE, letterSpacing: 4 }}>{no}</div>
        <Decrypt text={title} at={6} speed={1.5} style={{ fontFamily: grotesk, fontWeight: 700, fontSize: tall ? 64 : 88, color: '#fff' }} />
      </div>
    </AbsoluteFill>
  )
}

// each new shot opens with a few frames of sliced, shifted bands
const Glitch = () => {
  const frame = useCurrentFrame()
  if (frame > 3) return null
  return (
    <AbsoluteFill>
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: `${random(`y${i}`) * 100}%`,
            left: `${(random(`x${i}${frame}`) - 0.5) * 60}%`,
            width: '100%',
            height: 6 + random(`h${i}${frame}`) * 28,
            background: i % 3 ? '#000' : BLUE,
            opacity: 0.8 - frame / 5,
          }}
        />
      ))}
    </AbsoluteFill>
  )
}

const Open = () => {
  const tall = useTall()
  const frame = useCurrentFrame()
  const size = tall ? 150 : 190
  return (
    <AbsoluteFill style={{ background: '#000', justifyContent: 'center', padding: tall ? 70 : 160, color: '#fff' }}>
      <Decrypt text="> national_finals.log" at={2} speed={1.4} style={{ fontSize: tall ? 34 : 32, color: BLUE }} />
      {tall ? (
        <>
          <Decrypt text="CIPHER" at={18} speed={0.6} style={{ fontSize: size, fontWeight: 700, lineHeight: 1.1, marginTop: 30 }} />
          <Decrypt text="COP" at={26} speed={0.5} style={{ fontSize: size, fontWeight: 700, lineHeight: 1.1 }} />
          <Decrypt text="2026" at={34} speed={0.5} style={{ fontSize: size, fontWeight: 700, lineHeight: 1.1, color: BLUE }} />
        </>
      ) : (
        <Decrypt text="CIPHERCOP 2026" at={18} speed={0.7} style={{ fontSize: size, fontWeight: 700, marginTop: 20 }} />
      )}
      <div style={{ fontFamily: grotesk, fontSize: tall ? 40 : 44, marginTop: 30, opacity: interpolate(frame, [45, 60], [0, 1], clamp) }}>
        National Finals · Hyderabad
        <div style={{ opacity: 0.6, fontSize: '0.8em' }}>30 Nov – 1 Dec 2026</div>
      </div>
    </AbsoluteFill>
  )
}

const Venue = () => {
  const tall = useTall()
  return (
    <>
      <Sequence durationInFrames={45}>
        <Shot id="7276" focus={tall ? '50% 50%' : '50% 45%'} from={1.2} to={1.05} dur={45} />
      </Sequence>
      <Sequence from={45}>
        {tall ? <Whole id="7153" dur={45} /> : <Shot id="7153" focus="50% 40%" dur={45} />}
      </Sequence>
      <Label no="01 / THE EVENT" title="National Finals, Hyderabad" />
    </>
  )
}

const Team = () => {
  const tall = useTall()
  return (
    <>
      {tall ? (
        <Stack ids={[['7256', '50% 60%'], ['7470', '50% 60%']]} dur={75} />
      ) : (
        // one at a time, each across the whole screen, so nobody is cut off
        <>
          <Sequence durationInFrames={40}>
            <Shot id="7256" focus="50% 55%" from={1} to={1.05} dur={40} />
          </Sequence>
          <Sequence from={40}>
            <Shot id="7470" focus="50% 65%" from={1} to={1.05} dur={35} />
            <Glitch />
          </Sequence>
        </>
      )}
      <Label no="02 / THE TEAM" title="Our team" />
    </>
  )
}

const Present = () => {
  const tall = useTall()
  return (
    <>
      {tall ? <Shot id="7418" focus="50% 40%" from={1} to={1.08} dur={105} /> : <Whole id="7418" dur={105} />}
      <Label no="03 / THE PITCH" title="Presenting our work" top={tall} />
    </>
  )
}

const Hall = () => {
  const tall = useTall()
  return (
    <>
      {tall ? <Whole id="7433" dur={45} /> : <Shot id="7433" focus="60% 60%" dur={45} />}
      <Label no="04 / THE HALL" title="Results day" />
    </>
  )
}

const Result = () => {
  const tall = useTall()
  const frame = useCurrentFrame()
  const pop = interpolate(frame, [48, 66], [1.6, 1], ease)
  return (
    <>
      <Sequence durationInFrames={45}>
        <Whole id="7462" dur={45} />
      </Sequence>
      <Sequence from={45}>
        <Whole id="7467" dur={75} />
      </Sequence>
      <AbsoluteFill style={{ justifyContent: tall ? 'flex-start' : 'flex-end', alignItems: 'center', padding: tall ? '230px 0' : '0 0 70px' }}>
        <div
          style={{
            opacity: interpolate(frame, [48, 56], [0, 1], clamp),
            transform: `scale(${pop})`,
            background: '#000',
            border: `3px solid ${BLUE}`,
            color: '#fff',
            fontFamily: mono,
            fontWeight: 700,
            fontSize: tall ? 84 : 76,
            letterSpacing: 10,
            padding: '12px 44px',
          }}
        >
          FINALIST
        </div>
      </AbsoluteFill>
    </>
  )
}

const ALL = ['7256', '7153', '7418', '7431', '7467', '7470', '7276', '7433', '7259', '7462']

// the photos as a wall, which dims to leave the title
const End = () => {
  const tall = useTall()
  const frame = useCurrentFrame()
  const cols = tall ? 2 : 5
  const dim = interpolate(frame, [25, 45], [1, 0.16], clamp)
  const words = interpolate(frame, [30, 45], [0, 1], clamp)
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${ALL.length / cols}, 1fr)`, gap: 8, height: '100%', opacity: dim }}>
        {ALL.map((id, i) => (
          <div key={id} style={{ overflow: 'hidden', minHeight: 0, opacity: interpolate(frame, [i * 2, i * 2 + 8], [0, 1], clamp) }}>
            <Img src={photo(id)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
      </div>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', color: '#fff', opacity: words, textAlign: 'center' }}>
        <Decrypt text="CIPHERCOP 2026" at={30} speed={0.9} style={{ fontSize: tall ? 92 : 130, fontWeight: 700 }} />
        <div style={{ fontFamily: grotesk, fontSize: tall ? 46 : 52, marginTop: 20 }}>Finalist · National Finals</div>
        <div style={{ fontFamily: mono, fontSize: tall ? 28 : 26, marginTop: 40, color: BLUE }}>AI FOR PUBLIC SAFETY AND RESILIENCE</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

const CHAPTERS = [
  [Open, 75],
  [Venue, 90],
  [Team, 75],
  [Present, 105],
  [Hall, 45],
  [Result, 135],
  [End, 90],
]

export const DURATION = CHAPTERS.reduce((sum, [, length]) => sum + length, 0)

export const CipherCop = () => {
  let start = 0
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {CHAPTERS.map(([Chapter, length], i) => {
        const from = start
        start += length
        return (
          <Sequence key={i} from={from} durationInFrames={length}>
            <Chapter />
            {i > 0 && <Glitch />}
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
