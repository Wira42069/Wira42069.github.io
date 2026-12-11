import { describe, expect, it } from 'vitest';
import type { Repo } from '../types';
import {
  computeLanguageStats,
  countSince,
  filterAndSortRepos,
  formatRelativeTime,
  positionIn,
  timelineRange,
} from './analytics';

function repo(p: Partial<Repo> & { name: string }): Repo {
  return {
    description: null,
    htmlUrl: `https://github.com/x/${p.name}`,
    homepage: null,
    language: null,
    languages: {},
    topics: [],
    stars: 0,
    forks: 0,
    fork: false,
    archived: false,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    pushedAt: '2026-01-01T00:00:00Z',
    defaultBranch: 'main',
    commits: [],
    ...p,
  };
}

const repos: Repo[] = [
  repo({ name: 'alpha', language: 'Python', languages: { Python: 300, HTML: 100 }, pushedAt: '2026-12-01T00:00:00Z' }),
  repo({ name: 'Beta', language: 'TypeScript', languages: { TypeScript: 600 }, homepage: 'https://beta.app', pushedAt: '2026-11-01T00:00:00Z', description: 'Writing workspace' }),
  repo({ name: 'scratch', language: 'HTML', languages: { HTML: 1000 }, pushedAt: '2026-12-10T00:00:00Z' }),
];

describe('computeLanguageStats', () => {
  it('sums bytes across repos and orders by size', () => {
    const stats = computeLanguageStats(repos);
    expect(stats.map((s) => s.language)).toEqual(['HTML', 'TypeScript', 'Python']);
    expect(stats[0].bytes).toBe(1100);
    expect(stats[0].repos).toBe(2);
    expect(stats.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1);
  });

  it('handles no data', () => {
    expect(computeLanguageStats([])).toEqual([]);
    expect(computeLanguageStats([repo({ name: 'empty' })])).toEqual([]);
  });
});

describe('filterAndSortRepos', () => {
  it('hides configured repos unless asked', () => {
    expect(filterAndSortRepos(repos, { hidden: ['scratch'] }).map((r) => r.name)).toEqual(['alpha', 'Beta']);
    expect(filterAndSortRepos(repos, { hidden: ['scratch'], showHidden: true })).toHaveLength(3);
  });

  it('filters by any language in the repo, not only the primary one', () => {
    expect(filterAndSortRepos(repos, { language: 'HTML' }).map((r) => r.name)).toEqual(['scratch', 'alpha']);
  });

  it('searches descriptions and aliases case-insensitively', () => {
    expect(filterAndSortRepos(repos, { query: 'WRITING' }).map((r) => r.name)).toEqual(['Beta']);
    expect(filterAndSortRepos(repos, { query: 'net ojol', aliases: { alpha: 'Net Ojol' } }).map((r) => r.name)).toEqual(['alpha']);
  });

  it('keeps only repos with a live link', () => {
    expect(filterAndSortRepos(repos, { liveOnly: true, aliases: { 'live:alpha': 'https://a.app' } }).map((r) => r.name)).toEqual(['alpha', 'Beta']);
  });

  it('sorts by name and size', () => {
    expect(filterAndSortRepos(repos, { sort: 'name' }).map((r) => r.name)).toEqual(['alpha', 'Beta', 'scratch']);
    expect(filterAndSortRepos(repos, { sort: 'size' }).map((r) => r.name)).toEqual(['scratch', 'Beta', 'alpha']);
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  it('uses short relative units for recent dates', () => {
    expect(formatRelativeTime('2026-12-11T11:59:50Z', now)).toBe('just now');
    expect(formatRelativeTime('2026-12-11T11:30:00Z', now)).toBe('30 min ago');
    expect(formatRelativeTime('2026-12-11T07:00:00Z', now)).toBe('5 h ago');
    expect(formatRelativeTime('2026-12-10T10:00:00Z', now)).toBe('yesterday');
    expect(formatRelativeTime('2026-12-01T12:00:00Z', now)).toBe('10 days ago');
  });
  it('falls back to dates for older items', () => {
    expect(formatRelativeTime('2026-06-09T00:00:00Z', now)).toBe('9 Jun');
    expect(formatRelativeTime('2024-07-04T00:00:00Z', now)).toBe('Jul 2024');
  });
});

describe('timeline', () => {
  const now = new Date('2026-12-11T00:00:00Z');
  it('spans from the first month of activity to the end of this month', () => {
    const range = timelineRange([repo({ name: 'a', createdAt: '2026-10-15T00:00:00Z' })], now);
    expect(range.months).toHaveLength(3);
    expect(positionIn(range, '2026-10-01T00:00:00Z')).toBe(0);
    expect(positionIn(range, '2027-01-01T00:00:00Z')).toBe(1);
    expect(positionIn(range, '2020-01-01T00:00:00Z')).toBe(0);
  });

  it('counts repos pushed within a window', () => {
    expect(countSince(repos, 30, now)).toBe(2);
  });
});
