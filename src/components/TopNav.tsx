import { useEffect, useRef } from 'react';
import { CHAPTERS, UI_COPY } from '../data/content';
import { OWNER_PROFILE } from '../data/profile';
import { useLanguage } from '../hooks/useLanguage';
import { assetUrl } from '../utils/assetUrl';
import type { ChapterId } from '../types/portfolio';

interface TopNavProps {
  activeChapter: ChapterId;
  onJump: (id: ChapterId) => void;
  onOpenContact: () => void;
  onChromeRef?: (el: HTMLElement | null) => void;
}

export function TopNav({ activeChapter, onJump, onOpenContact, onChromeRef }: TopNavProps) {
  const { lang, setLang } = useLanguage();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    onChromeRef?.(headerRef.current);
    return () => onChromeRef?.(null);
  }, [onChromeRef]);

  return (
    <header ref={headerRef} className="top-nav" data-chrome="light">
      <button type="button" className="nav-brand" onClick={() => onJump('yard')}>
        <img
          src={assetUrl("/favicon-32.png")}
          alt=""
          width={22}
          height={22}
          className="nav-brand__icon"
        />
        <span className="nav-brand__text">{OWNER_PROFILE.navBrand}</span>
      </button>

      <nav className="nav-links" aria-label="Journey chapters">
        {CHAPTERS.map((ch) => {
          const isActive = activeChapter === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              className={`nav-link${isActive ? ' is-active' : ''}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onJump(ch.id)}
            >
              {ch.label[lang]}
            </button>
          );
        })}
      </nav>

      <div className="nav-right">
        <div
          className="lang-toggle"
          role="group"
          aria-label={UI_COPY.nav.langLabel[lang]}
        >
          <button
            type="button"
            className={`lang-btn${lang === 'en' ? ' is-active' : ''}`}
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            EN
          </button>
          <button
            type="button"
            className={`lang-btn${lang === 'vi' ? ' is-active' : ''}`}
            aria-pressed={lang === 'vi'}
            onClick={() => setLang('vi')}
          >
            VI
          </button>
        </div>

        <button type="button" className="nav-contact" onClick={onOpenContact}>
          {UI_COPY.nav.contact[lang]}
        </button>
      </div>
    </header>
  );
}
