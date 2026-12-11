import { useCallback, useEffect, useState } from 'react';
import snapshotJson from '../data/snapshot.json';
import type { GhEvent, Repo, Snapshot, SyncSource } from '../types';

const snapshot = snapshotJson as unknown as Snapshot;
const CACHE_KEY = 'gh-cache-v1';
const TTL_MS = 15 * 60 * 1000;
const API = 'https://api.github.com';

interface CacheEntry {
  savedAt: number;
  data: Snapshot;
}

function readCache(): CacheEntry | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    return entry.data.profile.login === snapshot.profile.login ? entry : null;
  } catch {
    return null;
  }
}

async function getJson<T>(path: string, accept = 'application/vnd.github+json'): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Accept: accept } });
  if (!res.ok) {
    const limited = res.status === 403 || res.status === 429;
    throw new Error(limited ? 'GitHub rate limit reached. Showing saved data; try again in an hour.' : `GitHub returned ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function fetchLive(base: Snapshot): Promise<Snapshot> {
  const user = base.profile.login;
  const [profile, repos, events] = await Promise.all([
    getJson<any>(`/users/${user}`),
    getJson<any[]>(`/users/${user}/repos?type=owner&sort=pushed&per_page=100`),
    getJson<any[]>(`/users/${user}/events/public?per_page=100`),
  ]);
  const known = new Map(base.repos.map((r) => [r.name, r]));
  const merged: Repo[] = repos
    .filter((r) => !r.private)
    .map((r) => {
      const prev = known.get(r.name);
      return {
        name: r.name,
        description: r.description,
        htmlUrl: r.html_url,
        homepage: r.homepage || null,
        language: r.language,
        // Byte counts and commit history come from the build; live data only adds what changed.
        languages: prev?.languages ?? (r.language ? { [r.language]: 1 } : {}),
        topics: r.topics ?? [],
        stars: r.stargazers_count,
        forks: r.forks_count,
        fork: r.fork,
        archived: r.archived,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        pushedAt: r.pushed_at,
        defaultBranch: r.default_branch,
        commits: prev?.commits ?? [],
      };
    });
  const liveEvents: GhEvent[] = events.slice(0, 60).map((e) => ({
    id: e.id,
    type: e.type,
    repo: String(e.repo?.name ?? '').split('/')[1] ?? '',
    createdAt: e.created_at,
    commits: e.payload?.commits?.length ?? e.payload?.size ?? null,
    ref: e.payload?.ref ?? null,
    refType: e.payload?.ref_type ?? null,
  }));
  return {
    generatedAt: new Date().toISOString(),
    profile: {
      login: profile.login,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      htmlUrl: profile.html_url,
      bio: profile.bio,
      location: profile.location,
      followers: profile.followers,
      publicRepos: profile.public_repos,
      createdAt: profile.created_at,
    },
    repos: merged,
    events: liveEvents,
  };
}

export interface GitHubData {
  data: Snapshot;
  source: SyncSource;
  syncing: boolean;
  error: string | null;
  refresh: () => void;
}

/** Renders the build-time snapshot at once, then quietly swaps in live data (cached for 15 minutes). */
export function useGitHubData(): GitHubData {
  const [state, setState] = useState<{ data: Snapshot; source: SyncSource }>(() => {
    const cached = readCache();
    return cached ? { data: cached.data, source: 'cached' } : { data: snapshot, source: 'snapshot' };
  });
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sync = useCallback(async (force: boolean) => {
    const cached = readCache();
    if (!force && cached && Date.now() - cached.savedAt < TTL_MS) return;
    setSyncing(true);
    setError(null);
    try {
      const data = await fetchLive(snapshot);
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data } satisfies CacheEntry));
      setState({ data, source: 'live' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach GitHub.');
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    void sync(false);
  }, [sync]);

  return { ...state, syncing, error, refresh: () => void sync(true) };
}

export interface RepoDetails {
  readmeHtml: string | null;
  languages: Record<string, number>;
}

const detailsCache = new Map<string, Promise<RepoDetails>>();

export function fetchRepoDetails(owner: string, repo: Repo): Promise<RepoDetails> {
  const key = `${owner}/${repo.name}`;
  let p = detailsCache.get(key);
  if (!p) {
    p = (async () => {
      const [readme, languages] = await Promise.all([
        fetch(`${API}/repos/${key}/readme`, { headers: { Accept: 'application/vnd.github.html+json' } }).then((r) =>
          r.status === 404 ? null : r.ok ? r.text() : Promise.reject(new Error(`GitHub returned ${r.status}`)),
        ),
        getJson<Record<string, number>>(`/repos/${key}/languages`).catch(() => repo.languages),
      ]);
      return { readmeHtml: readme ? cleanReadme(readme, owner, repo) : null, languages };
    })();
    p.catch(() => detailsCache.delete(key));
    detailsCache.set(key, p);
  }
  return p;
}

const DROP_TAGS = 'script, style, iframe, object, embed, form, input, button, link, meta';

/**
 * GitHub already sanitises rendered READMEs; this strips anything active again
 * and points relative links and images back at the repository.
 */
export function cleanReadme(html: string, owner: string, repo: Repo): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll(DROP_TAGS).forEach((el) => el.remove());
  const blobBase = `https://github.com/${owner}/${repo.name}/blob/${repo.defaultBranch}/`;
  const rawBase = `https://raw.githubusercontent.com/${owner}/${repo.name}/${repo.defaultBranch}/`;
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style') el.removeAttribute(attr.name);
      if ((name === 'href' || name === 'src') && /^\s*(javascript|data|vbscript):/i.test(attr.value) && !(el.tagName === 'IMG' && /^\s*data:image\//i.test(attr.value))) {
        el.removeAttribute(attr.name);
      }
    }
  });
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href')!;
    if (href.startsWith('#')) {
      a.removeAttribute('href');
      return;
    }
    if (!/^[a-z]+:/i.test(href)) a.setAttribute('href', new URL(href.replace(/^\.?\//, ''), blobBase).href);
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  });
  doc.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src')!;
    if (!/^[a-z]+:/i.test(src)) img.setAttribute('src', new URL(src.replace(/^\.?\//, ''), rawBase).href);
    img.setAttribute('loading', 'lazy');
  });
  const article = doc.querySelector('article') ?? doc.body;
  return article.innerHTML;
}
