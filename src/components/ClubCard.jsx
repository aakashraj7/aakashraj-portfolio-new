import logo from '../assets/club-logo.png'
import { club } from '../content'

// The logo itself is drawn by the background dots, in the space left by [data-logo].
// The image only shows if the dots are unavailable.
export default function ClubCard() {
  return (
    <div className="club">
      <a className="club-mark" data-logo href={club.url} target="_blank" rel="noreferrer" aria-label="Celestius website">
        <img src={logo} alt="" />
      </a>
      <p className="club-role">{club.role}</p>
      <p className="club-text">{club.text}</p>
      <ul>
        {club.sites.map((site) => (
          <li key={site.domain}>
            <a href={`https://${site.domain}`} target="_blank" rel="noreferrer">
              <span>{site.domain}</span>
              <small>{site.part}</small>
              <i aria-hidden="true">↗</i>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
