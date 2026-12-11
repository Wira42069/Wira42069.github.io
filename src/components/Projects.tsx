import { config } from '../config';
import type { Repo } from '../types';
import { formatRelativeTime, langColor, liveUrlOf } from '../lib/analytics';
import { Icon } from './Icon';

interface Props {
  repos: Repo[];
  onOpenRepo: (name: string) => void;
}

export function Projects({ repos, onOpenRepo }: Props) {
  const byName = new Map(repos.map((r) => [r.name, r]));
  const items = config.featured.flatMap((f) => {
    const repo = byName.get(f.repo);
    return repo ? [{ f, repo }] : [];
  });

  return (
    <section className="section" id="projects" aria-labelledby="projects-title">
      <div className="section-head">
        <h2 id="projects-title">Projects</h2>
        <p>Who each one is for and what it does. Open one to read its README without leaving the page.</p>
      </div>
      <div className="projects">
        {items.map(({ f, repo }, i) => {
          const live = liveUrlOf(repo, f.liveUrl);
          const total = Object.values(repo.languages).reduce((a, b) => a + b, 0);
          return (
            <article key={f.repo} className={`project ${i < 2 ? 'is-lead' : ''}`} style={{ ['--c' as string]: langColor(repo.language) }}>
              <header className="project-head">
                <h3>
                  <button className="project-title" onClick={() => onOpenRepo(repo.name)}>
                    {f.title}
                  </button>
                </h3>
                <p className="project-repo">
                  {repo.name}
                  <span>Updated {formatRelativeTime(repo.pushedAt)}</span>
                </p>
              </header>
              <p className="project-summary">{f.summary}</p>
              {total > 0 && (
                <div className="langbar" role="img" aria-label={`Languages: ${Object.keys(repo.languages).join(', ')}`}>
                  {Object.entries(repo.languages).map(([l, n]) => (
                    <span key={l} style={{ flexGrow: n, background: langColor(l) }} title={`${l} ${Math.round((n / total) * 100)}%`} />
                  ))}
                </div>
              )}
              <ul className="chips" aria-label="Stack">
                {f.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <div className="project-actions">
                <button className="btn btn-small" onClick={() => onOpenRepo(repo.name)}>
                  <Icon name="book" /> Read the README
                </button>
                {live && (
                  <a className="btn btn-small btn-live" href={live} target="_blank" rel="noopener noreferrer">
                    <Icon name="external" /> Open the live app
                  </a>
                )}
                <a className="btn btn-small btn-ghost" href={repo.htmlUrl} target="_blank" rel="noopener noreferrer">
                  <Icon name="github" /> Source
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
