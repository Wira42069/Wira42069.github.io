import type { Repo } from '../types';

/** Muted language colours tuned to sit on both the light and dark themes. */
const LANG_COLORS: Record<string, string> = {
  JavaScript: '#D9A520',
  TypeScript: '#3F6FD8',
  Python: '#3B8C6E',
  'Jupyter Notebook': '#D9732B',
  HTML: '#C9503A',
  CSS: '#7B5EC7',
  'C#': '#2E8B57',
  PowerShell: '#4A6A8A',
  VBScript: '#8A7A6A',
  Batchfile: '#7A8A6A',
  Shell: '#6A8A4A',
};
const FALLBACK = '#8C958F';

export function langColor(lang: string | null | undefined): string {
  return (lang && LANG_COLORS[lang]) || FALLBACK;
}

export interface LanguageStat {
  language: string;
  bytes: number;
  share: number;
  repos: number;
  color: string;
}

/** Bytes of code per language across repos, largest first. */
export function computeLanguageStats(repos: Repo[]): LanguageStat[] {
  const bytes = new Map<string, number>();
  const repoCount = new Map<string, number>();
  for (const r of repos) {
    for (const [lang, n] of Object.entries(r.languages)) {
      bytes.set(lang, (bytes.get(lang) ?? 0) + n);
      repoCount.set(lang, (repoCount.get(lang) ?? 0) + 1);
    }
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  return [...bytes.entries()]
    .map(([language, b]) => ({
      language,
      bytes: b,
      share: total ? b / total : 0,
      repos: repoCount.get(language) ?? 0,
      color: langColor(language),
    }))
    .sort((a, b) => b.bytes - a.bytes);
}

export type SortKey = 'pushed' | 'name' | 'created' | 'size';

export interface FilterOptions {
  query?: string;
  language?: string | null;
  liveOnly?: boolean;
  showHidden?: boolean;
  hidden?: string[];
  sort?: SortKey;
  /** Extra searchable text per repo, e.g. featured titles from the config. */
  aliases?: Record<string, string>;
}

export function liveUrlOf(repo: Repo, override?: string): string | null {
  return override || repo.homepage || null;
}

export function repoSize(repo: Repo): number {
  return Object.values(repo.languages).reduce((a, b) => a + b, 0);
}

export function filterAndSortRepos(repos: Repo[], opts: FilterOptions = {}): Repo[] {
  const q = opts.query?.trim().toLowerCase() ?? '';
  const hidden = new Set(opts.hidden ?? []);
  const out = repos.filter((r) => {
    if (!opts.showHidden && hidden.has(r.name)) return false;
    if (opts.language && !(opts.language in r.languages) && r.language !== opts.language) return false;
    if (opts.liveOnly && !r.homepage && !opts.aliases?.[`live:${r.name}`]) return false;
    if (q) {
      const hay = [r.name, r.description ?? '', r.language ?? '', ...Object.keys(r.languages), ...r.topics, opts.aliases?.[r.name] ?? '']
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = opts.sort ?? 'pushed';
  return out.sort((a, b) => {
    switch (sort) {
      case 'name':
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      case 'created':
        return b.createdAt.localeCompare(a.createdAt);
      case 'size':
        return repoSize(b) - repoSize(a);
      default:
        return b.pushedAt.localeCompare(a.pushedAt);
    }
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatMonth(d: Date): string {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const diff = now.getTime() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return days === 1 ? 'yesterday' : `${days} days ago`;
  const d = new Date(iso);
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  return sameYear ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : formatMonth(d);
}

export function formatBytes(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} MB`;
  if (n >= 1000) return `${Math.round(n / 1000)} kB`;
  return `${n} B`;
}

export interface TimelineRange {
  start: number;
  end: number;
  months: Date[];
}

/** Month-aligned range covering every repo, from first creation to now. */
export function timelineRange(repos: Repo[], now: Date = new Date()): TimelineRange {
  const firstCreated = Math.min(...repos.map((r) => new Date(r.createdAt).getTime()), now.getTime());
  const s = new Date(firstCreated);
  const start = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), 1);
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  const months: Date[] = [];
  for (let d = new Date(start); d.getTime() < end; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) {
    months.push(d);
  }
  return { start, end, months };
}

export function positionIn(range: TimelineRange, iso: string): number {
  const t = new Date(iso).getTime();
  return Math.min(1, Math.max(0, (t - range.start) / (range.end - range.start)));
}

export function countSince(repos: Repo[], days: number, now: Date = new Date()): number {
  const cutoff = now.getTime() - days * 86_400_000;
  return repos.filter((r) => new Date(r.pushedAt).getTime() >= cutoff).length;
}
