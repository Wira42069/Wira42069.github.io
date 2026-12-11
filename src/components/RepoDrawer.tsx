import { useEffect, useRef, useState } from 'react';
import { config } from '../config';
import type { Repo } from '../types';
import { fetchRepoDetails, type RepoDetails } from '../lib/github';
import { formatBytes, formatDate, langColor, liveUrlOf } from '../lib/analytics';
import { Icon } from './Icon';

interface Props {
  repo: Repo | null;
  owner: string;
  onClose: () => void;
  notify: (msg: string) => void;
}

type Load = { state: 'loading' } | { state: 'ready'; details: RepoDetails } | { state: 'error'; message: string };

export function RepoDrawer({ repo, owner, onClose, notify }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (repo && !d.open) d.showModal();
    if (!repo && d.open) d.close();
  }, [repo]);

  useEffect(() => {
    if (!repo) return;
    let alive = true;
    setLoad({ state: 'loading' });
    fetchRepoDetails(owner, repo).then(
      (details) => alive && setLoad({ state: 'ready', details }),
      (e: unknown) => alive && setLoad({ state: 'error', message: e instanceof Error ? e.message : 'Could not load from GitHub.' }),
    );
    return () => {
      alive = false;
    };
  }, [repo, owner]);

  const f = repo ? config.featured.find((x) => x.repo === repo.name) : undefined;
  const live = repo ? liveUrlOf(repo, f?.liveUrl) : null;
  const languages = load.state === 'ready' ? load.details.languages : (repo?.languages ?? {});
  const total = Object.values(languages).reduce((a, b) => a + b, 0);
  const clone = repo ? `git clone ${repo.htmlUrl}.git` : '';

  return (
    <dialog
      ref={dialog}
      className="drawer"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="drawer-title"
    >
      {repo && (
        <div className="drawer-body">
          <header className="drawer-head">
            <div>
              <p className="drawer-kicker">{f?.title ?? repo.language ?? 'Repository'}</p>
              <h2 id="drawer-title">{repo.name}</h2>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          </header>

          {(f?.summary || repo.description) && <p className="drawer-summary">{f?.summary ?? repo.description}</p>}

          <div className="drawer-actions">
            {live && (
              <a className="btn btn-primary btn-small" href={live} target="_blank" rel="noopener noreferrer">
                <Icon name="external" /> Open the live app
              </a>
            )}
            <a className="btn btn-small" href={repo.htmlUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="github" /> View on GitHub
            </a>
          </div>

          <dl className="facts">
            <div>
              <dt>Started</dt>
              <dd>{formatDate(repo.createdAt)}</dd>
            </div>
            <div>
              <dt>Latest push</dt>
              <dd>{formatDate(repo.pushedAt)}</dd>
            </div>
            <div>
              <dt>Commits</dt>
              <dd>{repo.commits.length >= 300 ? '300+' : repo.commits.length}</dd>
            </div>
            <div>
              <dt>Stars</dt>
              <dd>{repo.stars}</dd>
            </div>
          </dl>

          <div className="clone">
            <code>{clone}</code>
            <button
              className="icon-btn"
              onClick={() => void navigator.clipboard?.writeText(clone).then(() => notify('Copied clone command'))}
              aria-label="Copy clone command"
            >
              <Icon name="copy" />
            </button>
          </div>

          {total > 0 && (
            <div className="drawer-langs">
              <div className="langbar langbar-tall">
                {Object.entries(languages).map(([l, n]) => (
                  <span key={l} style={{ flexGrow: n, background: langColor(l) }} />
                ))}
              </div>
              <ul>
                {Object.entries(languages).map(([l, n]) => (
                  <li key={l}>
                    <span className="lang-swatch" style={{ background: langColor(l) }} />
                    {l} <span className="muted">{((n / total) * 100).toFixed(1)}%, {formatBytes(n)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section className="readme-wrap" aria-label="README">
            {load.state === 'loading' && <div className="skeleton" aria-label="Loading README" />}
            {load.state === 'error' && (
              <p className="notice">
                {load.message}{' '}
                <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer">
                  Read it on GitHub instead.
                </a>
              </p>
            )}
            {load.state === 'ready' &&
              (load.details.readmeHtml ? (
                <div className="readme" dangerouslySetInnerHTML={{ __html: load.details.readmeHtml }} />
              ) : (
                <p className="notice">This repository has no README yet.</p>
              ))}
          </section>
        </div>
      )}
    </dialog>
  );
}
