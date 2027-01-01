import { useEffect, useState } from 'react'
import { profile } from './content'

// Public data, no token needed. The contribution service is a free third party
// that reads the GitHub profile page and may lag behind it by a little.
const user = profile.github.split('/').pop()
const CONTRIBUTIONS = `https://github-contributions-api.jogruber.de/v4/${user}`
const PROFILE = `https://api.github.com/users/${user}`
const EVERY = 10 * 60 * 1000

// GitHub allows each visitor only a few requests an hour, so keep the last count
const REPOS = 'github-repos'
const savedRepos = () => Number(localStorage.getItem(REPOS)) || null

const get = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} from ${url}`)
  return res.json()
}

// one request at a time, shared by the loader and the GitHub section
let pending = null
export const requestGitHub = () =>
  (pending ||= Promise.allSettled([get(CONTRIBUTIONS), get(PROFILE)]).finally(() => (pending = null)))

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function summarise(data, today = iso(new Date())) {
  const days = data.contributions.filter((d) => d.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  let longest = 0
  let run = 0
  let best = { count: 0 }
  for (const d of days) {
    run = d.count ? run + 1 : 0
    longest = Math.max(longest, run)
    if (d.count > best.count) best = d
  }
  // a day that is not over yet does not break the streak
  let current = 0
  let i = days.length - 1
  if (i >= 0 && !days[i].count) i--
  while (i >= 0 && days[i].count) [current, i] = [current + 1, i - 1]
  const year = today.slice(0, 4)
  return {
    days,
    longest,
    current,
    best,
    year,
    thisYear: data.total[year] || 0,
    total: Object.values(data.total).reduce((a, b) => a + b, 0),
    years: Object.keys(data.total).filter((y) => data.total[y]).sort().reverse(),
  }
}

// Loads on arrival, then again every ten minutes and whenever the tab is reopened.
export function useGitHub() {
  const [state, setState] = useState(() => ({ stats: null, repos: savedRepos(), failed: false, at: null }))

  useEffect(() => {
    let live = true
    let last = 0
    async function load() {
      if (document.hidden || Date.now() - last < 60000) return
      last = Date.now()
      const [contributions, account] = await requestGitHub()
      if (account.status === 'fulfilled') localStorage.setItem(REPOS, account.value.public_repos)
      if (!live) return
      setState((old) => ({
        stats: contributions.status === 'fulfilled' ? summarise(contributions.value) : old.stats,
        repos: account.status === 'fulfilled' ? account.value.public_repos : old.repos,
        failed: contributions.status === 'rejected',
        at: contributions.status === 'fulfilled' ? new Date() : old.at,
      }))
    }
    load()
    const timer = setInterval(load, EVERY)
    document.addEventListener('visibilitychange', load)
    return () => {
      live = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  return state
}
