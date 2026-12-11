import type { SyncSource } from '../types';
import { formatRelativeTime } from '../lib/analytics';
import { Icon } from './Icon';

interface Props {
  name: string;
  source: SyncSource;
  syncing: boolean;
  error: string | null;
  generatedAt: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRefresh: () => void;
  onSearch: () => void;
}

const SOURCE_LABEL: Record<SyncSource, string> = {
  live: 'Live from GitHub',
  cached: 'Synced',
  snapshot: 'Saved copy',
};

export function TopBar({ name, source, syncing, error, generatedAt, theme, onToggleTheme, onRefresh, onSearch }: Props) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const status = syncing ? 'Checking GitHub…' : error ? 'Offline copy' : `${SOURCE_LABEL[source]} ${formatRelativeTime(generatedAt)}`;
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="wordmark" href="#top" aria-label={`${name}, back to top`}>
          <span className="wordmark-glyph" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {name}
        </a>
        <nav className="topnav" aria-label="Sections">
          <a href="#projects">Projects</a>
          <a href="#stack">Stack</a>
          <a href="#repositories">Repositories</a>
        </nav>
        <div className="topbar-actions">
          <button className="search-pill" onClick={onSearch} aria-label="Search projects and actions">
            <Icon name="search" />
            <span className="search-pill-text">Search</span>
            <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <button
            className={`sync ${syncing ? 'is-syncing' : ''} ${error ? 'is-error' : `is-${source}`}`}
            onClick={onRefresh}
            title={error ?? 'Fetch the latest from GitHub'}
            aria-label={`${status}. Refresh from GitHub`}
          >
            <span className="sync-dot" aria-hidden="true" />
            <span className="sync-text">{status}</span>
            <Icon name="refresh" />
          </button>
          <button className="icon-btn" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>
  );
}
