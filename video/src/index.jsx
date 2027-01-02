import { Composition, registerRoot } from 'remotion'
import { CipherCop, DURATION, FPS } from './CipherCop'

const Root = () => (
  <>
    <Composition id="cipher-cop-wide" component={CipherCop} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="cipher-cop-tall" component={CipherCop} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
)

registerRoot(Root)
