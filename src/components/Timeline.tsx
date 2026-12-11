import { useMemo, useState } from 'react';
import { config } from '../config';
import type { Repo } from '../types';
import { formatDate, langColor, positionIn, timelineRange } from '../lib/analytics';

interface Props {
  repos: Repo[];
  onOpenRepo: (name: string) => void;
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * Every repository as a lane: the bar runs from creation to the latest push,
 * and each tick is a commit on the default branch.
 */
export function Timeline({ repos, onOpenRepo }: Props) {
  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => timelineRange(repos, now), [repos, now]);
  const lanes = useMemo(() => [...repos].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [repos]);
  const titles = useMemo(() => new Map(config.featured.map((f) => [f.repo, f.title])), []);
  const [hover, setHover] = useState<string | null>(null);
  const today = positionIn(range, now.toISOString());

  const legend = useMemo(() => {
    const seen = new Map<string, number>();
    for (const r of repos) if (r.language) seen.set(r.language, (seen.get(r.language) ?? 0) + 1);
    return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l);
  }, [repos]);

  return (
    <figure className="timeline" aria-labelledby="timeline-caption">
      <figcaption id="timeline-caption" className="timeline-caption">
        <span>Build timeline</span>
        <span className="timeline-hint">Each bar runs from a repository’s first day to its latest push. Ticks are commits. Select one to read it.</span>
      </figcaption>

      <div
        className="timeline-scroll"
        ref={(el) => {
          // On narrow screens the chart scrolls; start at the recent end.
          if (el && !el.dataset.init) {
            el.dataset.init = '1';
            el.scrollLeft = el.scrollWidth;
          }
        }}
      >
        <div className="timeline-grid" style={{ ['--months' as string]: range.months.length }}>
          <div className="tl-axis" aria-hidden="true">
            <div />
            <div className="tl-axis-track">
              {range.months.map((m, i) => {
                const isYear = m.getUTCMonth() === 0 || i === 0;
                return (
                  <span key={m.toISOString()} className={`tl-month ${isYear ? 'is-year' : ''}`} style={{ left: pct(i / range.months.length) }}>
                    {isYear ? m.getUTCFullYear() : m.getUTCMonth() % 3 === 0 ? m.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <ol className="tl-lanes">
            {lanes.map((r) => {
              const start = positionIn(range, r.createdAt);
              const end = Math.max(positionIn(range, r.pushedAt), start);
              const color = langColor(r.language);
              const title = titles.get(r.name);
              return (
                <li key={r.name} className={`tl-lane ${hover && hover !== r.name ? 'is-dim' : ''}`}>
                  <button
                    className="tl-hit"
                    onClick={() => onOpenRepo(r.name)}
                    onMouseEnter={() => setHover(r.name)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(r.name)}
                    onBlur={() => setHover(null)}
                    aria-label={`${r.name}: started ${formatDate(r.createdAt)}, last push ${formatDate(r.pushedAt)}, ${r.commits.length} commits. Open details.`}
                  >
                    <span className="tl-label">
                      {title && <span className="tl-star" aria-hidden="true" />}
                      {r.name}
                    </span>
                    <span className="tl-track" style={{ ['--c' as string]: color }}>
                      <span className="tl-bar" style={{ left: pct(start), width: `max(6px, ${pct(end - start)})` }} />
                      {r.commits.map((c, i) => (
                        <span key={i} className="tl-tick" style={{ left: pct(positionIn(range, c)) }} />
                      ))}
                      <span className="tl-end" style={{ left: pct(end) }} />
                      <span className="tl-meta" style={end > 0.62 ? { right: pct(1 - start), textAlign: 'right' } : { left: pct(end) }}>
                        {title ?? r.language ?? 'No code yet'} <em>{formatDate(r.pushedAt)}</em>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="tl-today" style={{ left: `calc(var(--tl-label) + (100% - var(--tl-label)) * ${today})` }} aria-hidden="true">
            <span>Today</span>
          </div>
        </div>
      </div>

      <ul className="tl-legend" aria-label="Main language colours">
        {legend.map((l) => (
          <li key={l}>
            <span style={{ background: langColor(l) }} />
            {l}
          </li>
        ))}
        <li>
          <span className="tl-star" />
          Featured project
        </li>
      </ul>
    </figure>
  );
}
