import type { GhEvent } from '../types';
import type { LanguageStat } from '../lib/analytics';
import { formatBytes, formatRelativeTime } from '../lib/analytics';

interface Props {
  languages: LanguageStat[];
  events: GhEvent[];
  activeLanguage: string | null;
  onPickLanguage: (lang: string | null) => void;
  onOpenRepo: (name: string) => void;
}

function describe(e: GhEvent): string {
  switch (e.type) {
    case 'PushEvent':
      return e.commits && e.commits > 1 ? `Pushed ${e.commits} commits to` : 'Pushed to';
    case 'CreateEvent':
      return e.refType === 'repository' ? 'Created' : e.refType === 'branch' ? `Opened branch ${e.ref ?? ''} in` : 'Tagged';
    case 'DeleteEvent':
      return `Removed ${e.refType ?? 'a ref'} ${e.ref ?? ''} in`;
    case 'PullRequestEvent':
      return 'Worked on a pull request in';
    case 'IssuesEvent':
      return 'Updated an issue in';
    case 'WatchEvent':
      return 'Starred';
    case 'ForkEvent':
      return 'Forked';
    case 'PublicEvent':
      return 'Made public';
    case 'ReleaseEvent':
      return 'Released';
    default:
      return 'Updated';
  }
}

export function Stack({ languages, events, activeLanguage, onPickLanguage, onOpenRepo }: Props) {
  const top = languages.slice(0, 8);
  const rest = languages.slice(8);
  const restShare = rest.reduce((a, l) => a + l.share, 0);

  return (
    <section className="section" id="stack" aria-labelledby="stack-title">
      <div className="section-head">
        <h2 id="stack-title">Stack and recent work</h2>
        <p>Share of code by language across public repositories. Pick one to filter the list below.</p>
      </div>
      <div className="stack-grid">
        <div className="panel">
          <div className="lang-strip" role="img" aria-label="Code share by language">
            {top.map((l) => (
              <span key={l.language} style={{ flexGrow: l.share, background: l.color }} className={activeLanguage && activeLanguage !== l.language ? 'is-dim' : ''} />
            ))}
            {restShare > 0 && <span style={{ flexGrow: restShare }} className="lang-rest" />}
          </div>
          <ul className="lang-list">
            {top.map((l) => {
              const active = activeLanguage === l.language;
              return (
                <li key={l.language}>
                  <button className={`lang-row ${active ? 'is-active' : ''}`} onClick={() => onPickLanguage(active ? null : l.language)} aria-pressed={active}>
                    <span className="lang-swatch" style={{ background: l.color }} />
                    <span className="lang-name">{l.language}</span>
                    <span className="lang-meta">
                      {l.repos} {l.repos === 1 ? 'repo' : 'repos'}, {formatBytes(l.bytes)}
                    </span>
                    <span className="lang-share">{(l.share * 100).toFixed(l.share < 0.01 ? 1 : 0)}%</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {rest.length > 0 && <p className="fine">Also: {rest.map((l) => l.language).join(', ')}.</p>}
        </div>

        <div className="panel">
          <h3 className="panel-title">Latest public activity</h3>
          {events.length === 0 ? (
            <p className="fine">Nothing public in the last 90 days. Push to a public repository and it shows up here.</p>
          ) : (
            <ol className="feed">
              {events.slice(0, 9).map((e) => (
                <li key={e.id}>
                  <span className="feed-text">
                    {describe(e)}{' '}
                    <button className="inline-link" onClick={() => onOpenRepo(e.repo)}>
                      {e.repo}
                    </button>
                  </span>
                  <time dateTime={e.createdAt}>{formatRelativeTime(e.createdAt)}</time>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
