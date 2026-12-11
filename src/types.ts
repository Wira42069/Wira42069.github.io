export interface Profile {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  bio: string | null;
  location: string | null;
  followers: number;
  publicRepos: number;
  createdAt: string;
}

export interface Repo {
  name: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  languages: Record<string, number>;
  topics: string[];
  stars: number;
  forks: number;
  fork: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  defaultBranch: string;
  /** ISO dates of commits on the default branch (most recent 300). */
  commits: string[];
}

export interface GhEvent {
  id: string;
  type: string;
  repo: string;
  createdAt: string;
  commits: number | null;
  ref: string | null;
  refType: string | null;
}

export interface Snapshot {
  generatedAt: string;
  profile: Profile;
  repos: Repo[];
  events: GhEvent[];
}

export type SyncSource = 'snapshot' | 'cached' | 'live';

export interface FeaturedProject {
  /** Repository name on GitHub. */
  repo: string;
  title: string;
  /** Who it is for and what it does, in one or two sentences. */
  summary: string;
  stack: string[];
  /** Leave empty to fall back to the repository's homepage field. */
  liveUrl?: string;
}

export interface Links {
  email?: string;
  linkedin?: string;
  x?: string;
  instagram?: string;
  website?: string;
  resume?: string;
}

export interface PortfolioConfig {
  githubUsername: string;
  name: string;
  headline: string;
  intro: string;
  status?: string;
  links: Links;
  featured: FeaturedProject[];
  /** Repos left out of the timeline and the default table view. */
  hiddenRepos: string[];
}
