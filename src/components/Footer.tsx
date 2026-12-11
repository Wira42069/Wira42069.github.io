import { config } from '../config';
import { formatDate } from '../lib/analytics';
import { SocialLinks } from './SocialLinks';

export function Footer({ generatedAt, profileUrl, notify }: { generatedAt: string; profileUrl: string; notify: (msg: string) => void }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p className="footer-name">{config.name}</p>
        <nav className="footer-links" aria-label="Elsewhere">
          <a className="plain-link" href={profileUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <SocialLinks notify={notify} variant="plain" />
        </nav>
        <p className="fine">
          Built from public GitHub data, last rebuilt {formatDate(generatedAt)}. <a href="/privacy.html">Obsidian Sync privacy policy</a>
        </p>
      </div>
    </footer>
  );
}
