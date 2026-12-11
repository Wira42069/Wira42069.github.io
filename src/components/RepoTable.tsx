import { useMemo, useState } from 'react';
import { config } from '../config';
import type { Repo } from '../types';
import type { LanguageStat, SortKey } from '../lib/analytics';
import { filterAndSortRepos, formatBytes, formatDate, formatRelativeTime, langColor, liveUrlOf, repoSize } from '../lib/analytics';
import { Icon } from './Icon';

interface Props {
  repos: Repo[];
  languages: LanguageStat[];
  language: string | null;
  onLanguageChange: (lang: string | null) => void;
  onOpenRepo: (name: string) => void;
}

export function RepoTable({ repos, languages, language, onLanguageChange, onOpenRepo }: Props) {
  const [query, setQuery] = useState('');
  const [liveOnly, setLiveOnly] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [sort, setSort] = useState<SortKey>('pushed');

  const featured = useMemo(() => new Map(config.featured.map((f) => [f.repo, f])), []);
  const aliases = useMemo(() => {
    const a: Record<string, string> = {};
    for (const f of config.featured) {
      a[f.repo] = `${f.title} ${f.summary} ${f.stack.join(' ')}`;
      if (f.liveUrl) a[`live:${f.repo}`] = f.liveUrl;
    }
    return a;
  }, []);

  const rows = useMemo(
    () => filterAndSortRepos(repos, { query, language, liveOnly, showHidden, hidden: config.hiddenRepos, sort, aliases }),
    [repos, query, language, liveOnly, showHidden, sort, aliases],
  );
  const hiddenCount = repos.filter((r) => config.hiddenRepos.includes(r.name)).length;
  const filtered = query || language || liveOnly;

  return (
    <section className="section" id="repositories" aria-labelledby="repos-title">
      <div className="section-head">
        <h2 id="repos-title">All repositories</h2>
        <p>
          Showing {rows.length} of {repos.length}.{' '}
          {filtered && (
            <button
              className="inline-link"
              onClick={() => {
                setQuery('');
                onLanguageChange(null);
                setLiveOnly(false);
              }}
            >
              Clear filters
            </button>
          )}
        </p>
      </div>

      <div className="controls" role="search">
        <label className="field field-search">
          <Icon name="search" />
          <span className="sr-only">Search repositories</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, language or topic" />
        </label>
        <label className="field">
          <span className="field-label">Language</span>
          <select value={language ?? ''} onChange={(e) => onLanguageChange(e.target.value || null)}>
            <option value="">Any</option>
            {languages.map((l) => (
              <option key={l.language} value={l.language}>
                {l.language}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="pushed">Latest push</option>
            <option value="created">Newest</option>
            <option value="size">Most code</option>
            <option value="name">Name</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={liveOnly} onChange={(e) => setLiveOnly(e.target.checked)} />
          Live apps only
        </label>
        {hiddenCount > 0 && (
          <label className="check">
            <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
            Include {hiddenCount} test repos
          </label>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <p>No repository matches “{query || language}”.</p>
          <button
            className="btn btn-small"
            onClick={() => {
              setQuery('');
              onLanguageChange(null);
              setLiveOnly(false);
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="repo-table">
            <thead>
              <tr>
                <th scope="col">Repository</th>
                <th scope="col">Language</th>
                <th scope="col">Latest push</th>
                <th scope="col">Started</th>
                <th scope="col" className="num">
                  Code
                </th>
                <th scope="col">
                  <span className="sr-only">Links</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const f = featured.get(r.name);
                const live = liveUrlOf(r, f?.liveUrl);
                return (
                  <tr key={r.name}>
                    <th scope="row">
                      <button className="row-title" onClick={() => onOpenRepo(r.name)}>
                        {r.name}
                      </button>
                      <span className="row-desc">{f?.title ? `${f.title}. ` : ''}{r.description ?? (f ? '' : 'No description yet.')}</span>
                    </th>
                    <td data-label="Language">
                      {r.language ? (
                        <span className="lang-tag">
                          <span style={{ background: langColor(r.language) }} />
                          {r.language}
                        </span>
                      ) : (
                        <span className="muted">None yet</span>
                      )}
                    </td>
                    <td data-label="Latest push" title={formatDate(r.pushedAt)}>
                      {formatRelativeTime(r.pushedAt)}
                    </td>
                    <td data-label="Started">{formatDate(r.createdAt)}</td>
                    <td data-label="Code" className="num">
                      {repoSize(r) ? formatBytes(repoSize(r)) : '–'}
                    </td>
                    <td className="row-links">
                      {live && (
                        <a href={live} target="_blank" rel="noopener noreferrer" aria-label={`Open ${r.name} live`} title="Open the live app">
                          <Icon name="external" />
                        </a>
                      )}
                      <a href={r.htmlUrl} target="_blank" rel="noopener noreferrer" aria-label={`${r.name} on GitHub`} title="Source on GitHub">
                        <Icon name="github" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
