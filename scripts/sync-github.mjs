// Pulls public GitHub data for the portfolio and writes src/data/snapshot.json.
// Runs at build time (CI passes GITHUB_TOKEN for a higher rate limit).
// Only public endpoints are queried, and anything marked private is dropped.
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outFile = path.join(root, 'src', 'data', 'snapshot.json');
const configFile = path.join(root, 'src', 'config.ts');

const configSource = await readFile(configFile, 'utf8');
const user = /githubUsername:\s*'([^']+)'/.exec(configSource)?.[1];
if (!user) throw new Error('githubUsername not found in src/config.ts');

const token = process.env.GITHUB_TOKEN;
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-sync',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function gh(url) {
  const res = await fetch(`https://api.github.com${url}`, { headers });
  if (res.status === 409 || res.status === 404) return null; // empty repo / missing
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

const MAX_COMMIT_PAGES = 3;

async function commitDates(repo) {
  const dates = [];
  for (let page = 1; page <= MAX_COMMIT_PAGES; page++) {
    const batch = await gh(`/repos/${user}/${repo}/commits?per_page=100&page=${page}`);
    if (!batch || batch.length === 0) break;
    for (const c of batch) {
      const d = c.commit?.author?.date ?? c.commit?.committer?.date;
      if (d) dates.push(d);
    }
    if (batch.length < 100) break;
  }
  return dates.sort();
}

const profile = await gh(`/users/${user}`);
const allRepos = (await gh(`/users/${user}/repos?type=owner&sort=pushed&per_page=100`)) ?? [];
const publicRepos = allRepos.filter((r) => !r.private && r.visibility !== 'private');

const repos = [];
for (const r of publicRepos) {
  const [languages, commits] = await Promise.all([
    gh(`/repos/${user}/${r.name}/languages`),
    commitDates(r.name),
  ]);
  repos.push({
    name: r.name,
    description: r.description,
    htmlUrl: r.html_url,
    homepage: r.homepage || null,
    language: r.language,
    languages: languages ?? {},
    topics: r.topics ?? [],
    stars: r.stargazers_count,
    forks: r.forks_count,
    fork: r.fork,
    archived: r.archived,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    pushedAt: r.pushed_at,
    defaultBranch: r.default_branch,
    commits,
  });
  process.stdout.write('.');
}

const events = ((await gh(`/users/${user}/events/public?per_page=100`)) ?? []).filter((e) => e.public !== false);

const snapshot = {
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
  repos,
  events: events.slice(0, 60).map((e) => ({
    id: e.id,
    type: e.type,
    repo: e.repo.name.split('/')[1],
    createdAt: e.created_at,
    commits: e.payload?.commits?.length ?? e.payload?.size ?? null,
    ref: e.payload?.ref ?? null,
    refType: e.payload?.ref_type ?? null,
  })),
};

await writeFile(outFile, JSON.stringify(snapshot, null, 2) + '\n');
console.log(`\nWrote ${repos.length} public repos and ${snapshot.events.length} events to ${path.relative(root, outFile)}`);
