# Wira42069.github.io

Portfolio dashboard for [Wira](https://github.com/Wira42069), live at **https://wira42069.github.io/**.

It shows every public repository on a build timeline, the featured projects, code share by language,
recent public activity, a searchable repository table, and each README in a side panel. Press
<kbd>Ctrl</kbd> <kbd>K</kbd> to search.

## Change what it says

Everything personal is in [`src/config.ts`](src/config.ts):

- `links`: email, LinkedIn, X, Instagram, website, résumé. Empty ones are hidden.
- `headline`, `intro`, `status`: the text at the top.
- `featured`: the project cards (title, summary, stack, optional `liveUrl`).
- `hiddenRepos`: repositories kept out of the timeline and the default table.

Commit and push to `main`; GitHub Actions rebuilds and deploys in about a minute.

## Run it locally

```sh
npm install
npm run dev          # http://localhost:5173
npm run sync-github  # refresh src/data/snapshot.json (set GITHUB_TOKEN for a higher rate limit)
npm test
npm run build
```

## How the data stays current

- At build time, `scripts/sync-github.mjs` pulls public repos, language bytes, commit dates and events
  into `src/data/snapshot.json`. Only public data is fetched; anything private is dropped.
- The workflow also runs daily, so the timeline moves without a push.
- In the browser the snapshot renders at once, then the page checks GitHub live (cached for 15 minutes).

`public/privacy.html` and the Google verification file are served unchanged at the site root.
