import { useEffect, useMemo, useRef, useState } from 'react';
import { config } from '../config';
import type { Repo } from '../types';
import type { LanguageStat } from '../lib/analytics';
import { Icon } from './Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  repos: Repo[];
  languages: LanguageStat[];
  profileUrl: string;
  onOpenRepo: (name: string) => void;
  onPickLanguage: (lang: string) => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
  notify: (msg: string) => void;
}

interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: string;
  keywords: string;
  run: () => void;
}

function goTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

export function CommandPalette(props: Props) {
  const { open, onClose } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setQuery('');
      setActive(0);
      d.showModal();
      requestAnimationFrame(() => input.current?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const { repos, languages, profileUrl, onOpenRepo, onPickLanguage, onToggleTheme, onRefresh, notify } = props;
    const titles = new Map(config.featured.map((f) => [f.repo, f.title]));
    const list: Command[] = [
      ...repos.map((r) => ({
        id: `repo:${r.name}`,
        group: 'Repositories',
        label: titles.get(r.name) ? `${titles.get(r.name)} (${r.name})` : r.name,
        hint: r.language ?? undefined,
        icon: 'book',
        keywords: `${r.name} ${titles.get(r.name) ?? ''} ${r.description ?? ''} ${r.language ?? ''}`,
        run: () => onOpenRepo(r.name),
      })),
      { id: 'go:projects', group: 'Go to', label: 'Projects', icon: 'arrow', keywords: 'featured work', run: () => goTo('projects') },
      { id: 'go:stack', group: 'Go to', label: 'Stack and recent work', icon: 'arrow', keywords: 'languages activity', run: () => goTo('stack') },
      { id: 'go:repos', group: 'Go to', label: 'All repositories', icon: 'arrow', keywords: 'table list', run: () => goTo('repositories') },
      ...languages.map((l) => ({
        id: `lang:${l.language}`,
        group: 'Filter by language',
        label: l.language,
        hint: `${l.repos} repos`,
        icon: 'filter',
        keywords: `language ${l.language}`,
        run: () => onPickLanguage(l.language),
      })),
      { id: 'act:theme', group: 'Actions', label: 'Switch light or dark theme', icon: 'moon', keywords: 'theme dark light mode', run: onToggleTheme },
      { id: 'act:refresh', group: 'Actions', label: 'Refresh from GitHub', icon: 'refresh', keywords: 'sync reload update', run: onRefresh },
      { id: 'act:github', group: 'Actions', label: 'Open GitHub profile', icon: 'github', keywords: 'github profile', run: () => window.open(profileUrl, '_blank', 'noopener') },
    ];
    const email = config.links.email?.trim();
    if (email) {
      list.push({
        id: 'act:email',
        group: 'Actions',
        label: 'Copy email address',
        icon: 'mail',
        keywords: 'email contact mail',
        run: () => void navigator.clipboard?.writeText(email).then(() => notify(`Copied ${email}`)),
      });
    }
    return list;
  }, [props.repos, props.languages, props.profileUrl]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.filter((c) => c.group !== 'Filter by language');
    const terms = q.split(/\s+/);
    return commands.filter((c) => {
      const hay = `${c.label} ${c.keywords} ${c.group}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    document.getElementById(`cmd-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    c.run();
  };

  let lastGroup = '';
  return (
    <dialog
      ref={dialog}
      className="palette"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-label="Search"
    >
      <div className="palette-box">
        <label className="palette-input">
          <Icon name="search" size={18} />
          <span className="sr-only">Search projects, languages and actions</span>
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, languages and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `cmd-${active}` : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                run(results[active]);
              }
            }}
          />
          <kbd>Esc</kbd>
        </label>
        <ul id="palette-list" className="palette-list" role="listbox">
          {results.length === 0 && <li className="palette-empty">Nothing matches “{query}”. Try a repository name or a language.</li>}
          {results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id} role="presentation">
                {header && <p className="palette-group">{header}</p>}
                <div
                  id={`cmd-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`palette-item ${i === active ? 'is-active' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(c)}
                >
                  <Icon name={c.icon} />
                  <span className="palette-label">{c.label}</span>
                  {c.hint && <span className="palette-hint">{c.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
