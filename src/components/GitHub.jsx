import { useMemo, useState } from 'react'
import { profile } from '../content'
import { useGitHub } from '../github'
import { useInView } from '../useInView'
import CountUp from './CountUp'
import Heatmap from './Heatmap'

export default function GitHub() {
  const { stats, repos, failed, at } = useGitHub()
  const [range, setRange] = useState('recent')

  const [figuresRef, figuresSeen] = useInView(0.4)
  const [mapRef, mapSeen] = useInView(0.35)

  const days = useMemo(() => {
    if (!stats) return []
    return range === 'recent' ? stats.days.slice(-365) : stats.days.filter((d) => d.date.startsWith(range))
  }, [stats, range])
  const label = range === 'recent' ? 'last 12 months' : range
  const inRange = days.reduce((sum, d) => sum + d.count, 0)

  const plural = (n) => (n === 1 ? ' day' : ' days')
  const figures = stats && [
    ['All time', stats.total],
    [`In ${stats.year}`, stats.thisYear],
    ['Longest streak', stats.longest, plural(stats.longest)],
    ['Current streak', stats.current, plural(stats.current)],
    ['Best day', stats.best.count],
    ...(repos === null ? [] : [['Public repos', repos]]),
  ]

  return (
    <section className="github" data-stage="github" id="github">
      <div className="panel">
        <div className="github-head">
          <div>
            <p className="eyebrow">GitHub</p>
            <h2>The work, day by day.</h2>
          </div>
          <a className="button solid" href={profile.github} target="_blank" rel="noreferrer">View my GitHub ↗</a>
        </div>

        {stats ? (
          <>
            <dl className={`figures ${figuresSeen ? 'seen' : ''}`} ref={figuresRef}>
              {figures.map(([k, v, unit], i) => (
                <div key={k} style={{ '--i': i }}>
                  <dt>{k}</dt>
                  <dd>
                    <CountUp value={v} run={figuresSeen} delay={i * 90} />
                    {unit}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="ranges">
              <p>
                <CountUp value={inRange} run={mapSeen} /> contributions · {label}
              </p>
              <div role="group" aria-label="Period">
                {['recent', ...stats.years].map((y) => (
                  <button key={y} aria-pressed={range === y} onClick={() => setRange(y)}>
                    {y === 'recent' ? '12 months' : y}
                  </button>
                ))}
              </div>
            </div>
            <div ref={mapRef}>
              <Heatmap days={days} label={label} seen={mapSeen} />
            </div>
            <p className="updated">
              Live from GitHub · updated {at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </>
        ) : (
          <p className="updated">
            {failed ? 'The live figures could not be loaded. They are all on my GitHub profile.' : 'Loading live figures…'}
          </p>
        )}
      </div>
      {/* the background dots draw the GitHub mark in this space */}
      <a className="github-mark" data-mark href={profile.github} target="_blank" rel="noreferrer" aria-label="My GitHub profile" />
    </section>
  )
}
