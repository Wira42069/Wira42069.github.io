import { config } from '../config';
import type { Links } from '../types';
import { Icon } from './Icon';

const LABELS: Record<keyof Links, string> = {
  email: 'Email',
  linkedin: 'LinkedIn',
  x: 'X',
  instagram: 'Instagram',
  website: 'Website',
  resume: 'Résumé',
};

const ICONS: Record<keyof Links, string> = {
  email: 'mail',
  linkedin: 'link',
  x: 'link',
  instagram: 'link',
  website: 'external',
  resume: 'file',
};

/** Renders only the links filled in under `links` in src/config.ts. */
export function SocialLinks({ notify, variant }: { notify: (msg: string) => void; variant: 'buttons' | 'plain' }) {
  const entries = (Object.keys(LABELS) as (keyof Links)[]).filter((k) => config.links[k]?.trim());
  if (entries.length === 0) return null;
  const cls = variant === 'buttons' ? 'btn' : 'plain-link';
  return (
    <>
      {entries.map((key) => {
        const value = config.links[key]!.trim();
        if (key === 'email') {
          return (
            <button
              key={key}
              className={cls}
              onClick={() => {
                void navigator.clipboard?.writeText(value).then(
                  () => notify(`Copied ${value}`),
                  () => (window.location.href = `mailto:${value}`),
                );
              }}
              title={`Copy ${value}`}
            >
              {variant === 'buttons' && <Icon name={ICONS[key]} />} Copy email
            </button>
          );
        }
        return (
          <a key={key} className={cls} href={value} target="_blank" rel="noopener noreferrer">
            {variant === 'buttons' && <Icon name={ICONS[key]} />} {LABELS[key]}
          </a>
        );
      })}
    </>
  );
}
