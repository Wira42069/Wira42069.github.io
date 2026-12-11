import { useMemo } from 'react';
import { config } from '../config';
import type { Profile, Repo } from '../types';
import type { LanguageStat } from '../lib/analytics';
import { countSince, liveUrlOf } from '../lib/analytics';
import { Timeline } from './Timeline';
import { Icon } from './Icon';
import { SocialLinks } from './SocialLinks';

interface Props {
  profile: Profile;
  repos: Repo[];
  languages: LanguageStat[];
  onOpenRepo: (name: string) => void;
  notify: (msg: string) => void;
}

export function Hero({ profile, repos, languages, onOpenRepo, notify }: Props) {
  const stats = useMemo(() => {
    const featuredLive = new Map(config.featured.map((f) => [f.repo, f.liveUrl]));
    return {
      repos: repos.length,
      languages: languages.length,
      live: repos.filter((r) => liveUrlOf(r, featuredLive.get(r.name))).length,
      recent: countSince(repos, 30),
    };
  }, [repos, languages]);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-intro">
        <div className="hero-id">
          <img className="avatar" src={profile.avatarUrl} alt="" width={44} height={44} />
          <div>
            <p className="hero-name">{config.name}</p>
            <a className="hero-handle" href={profile.htmlUrl} target="_blank" rel="noopener noreferrer">
              @{profile.login} on GitHub
            </a>
          </div>
          {config.status && (
            <p className="status-pill">
              <span aria-hidden="true" />
              {config.status}
            </p>
          )}
        </div>
        <h1 id="hero-title" className="hero-title">
          {config.headline}
        </h1>
        <div className="hero-side">
          <p className="hero-lede">{config.intro}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#projects">
              See the projects
            </a>
            <a className="btn" href={profile.htmlUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="github" /> GitHub profile
            </a>
            <SocialLinks notify={notify} variant="buttons" />
          </div>
        </div>
      </div>

      <div className="hero-board">
        <p className="stat-line">
          <b>{stats.repos}</b> public repositories in <b>{stats.languages}</b> languages. <b>{stats.live}</b> run live on the web, and{' '}
          <b>{stats.recent}</b> got new commits in the last 30 days.
        </p>
        <Timeline repos={repos} onOpenRepo={onOpenRepo} />
      </div>
    </section>
  );
}
