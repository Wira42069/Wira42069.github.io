import { useCallback, useEffect, useMemo, useState } from 'react';
import { config } from './config';
import { useGitHubData } from './lib/github';
import { computeLanguageStats } from './lib/analytics';
import type { Repo } from './types';
import { TopBar } from './components/TopBar';
import { Hero } from './components/Hero';
import { Projects } from './components/Projects';
import { Stack } from './components/Stack';
import { RepoTable } from './components/RepoTable';
import { RepoDrawer } from './components/RepoDrawer';
import { CommandPalette } from './components/CommandPalette';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';

type Theme = 'light' | 'dark';

export default function App() {
  const gh = useGitHubData();
  const { data } = gh;
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || 'light');
  const [selected, setSelected] = useState<Repo | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* private mode */
    }
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visibleRepos = useMemo(() => data.repos.filter((r) => !config.hiddenRepos.includes(r.name)), [data.repos]);
  const languages = useMemo(() => computeLanguageStats(visibleRepos), [visibleRepos]);

  const notify = useCallback((msg: string) => setToast(msg), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const openRepo = useCallback(
    (name: string) => {
      const repo = data.repos.find((r) => r.name === name);
      if (repo) setSelected(repo);
    },
    [data.repos],
  );
  const filterByLanguage = useCallback((lang: string | null) => {
    setLanguage(lang);
    if (lang) document.getElementById('repositories')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <>
      <a className="skip" href="#projects">
        Skip to projects
      </a>
      <TopBar
        name={config.name}
        source={gh.source}
        syncing={gh.syncing}
        error={gh.error}
        generatedAt={data.generatedAt}
        theme={theme}
        onToggleTheme={toggleTheme}
        onRefresh={gh.refresh}
        onSearch={() => setPaletteOpen(true)}
      />
      <main>
        <Hero profile={data.profile} repos={visibleRepos} languages={languages} onOpenRepo={openRepo} notify={notify} />
        <Projects repos={data.repos} onOpenRepo={openRepo} />
        <Stack languages={languages} events={data.events} activeLanguage={language} onPickLanguage={filterByLanguage} onOpenRepo={openRepo} />
        <RepoTable repos={data.repos} languages={languages} language={language} onLanguageChange={setLanguage} onOpenRepo={openRepo} />
      </main>
      <Footer generatedAt={data.generatedAt} profileUrl={data.profile.htmlUrl} notify={notify} />
      <RepoDrawer repo={selected} owner={data.profile.login} onClose={() => setSelected(null)} notify={notify} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        repos={data.repos}
        languages={languages}
        profileUrl={data.profile.htmlUrl}
        onOpenRepo={openRepo}
        onPickLanguage={filterByLanguage}
        onToggleTheme={toggleTheme}
        onRefresh={gh.refresh}
        notify={notify}
      />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
