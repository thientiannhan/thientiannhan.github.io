import { useEffect } from 'react';
import { assetUrl } from '../utils/assetUrl';
import { ArrowUpRight, Mail, RotateCcw } from 'lucide-react';
import { CASE_STUDIES, UI_COPY } from '../data/content';
import { OWNER_PROFILE } from '../data/profile';
import { useLanguage } from '../hooks/useLanguage';
import type { CaseStudyId, ChapterId } from '../types/portfolio';
import { WefyWorkflowSection } from './WefyWorkflowSection';

interface FinaleSectionProps {
  onOpenCase: (id: CaseStudyId) => void;
  onOpenContact: () => void;
  onOpenCredits: () => void;
  onJump: (id: ChapterId) => void;
}

export function FinaleSection({
  onOpenCase,
  onOpenContact,
  onOpenCredits,
  onJump,
}: FinaleSectionProps) {
  const { lang } = useLanguage();

  useEffect(() => {
    let cancelled = false;
    let sliceTimer = 0;
    const waitIdle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(cb, { timeout: 800 });
        return () => window.cancelIdleCallback(id);
      }
      sliceTimer = window.setTimeout(cb, 100);
      return () => window.clearTimeout(sliceTimer);
    };
    let cancelIdle: (() => void) | null = null;
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('#cases img'));
      const decodeNext = (idx: number) => {
        if (cancelled || idx >= imgs.length) return;
        const img = imgs[idx];
        img.loading = 'eager';
        const done = () => {
          if (!cancelled) cancelIdle = waitIdle(() => decodeNext(idx + 1));
        };
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(done);
        } else {
          done();
        }
      };
      cancelIdle = waitIdle(() => decodeNext(0));
    }, 1800);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(sliceTimer);
      cancelIdle?.();
    };
  }, []);

  return (
    <section id="cases" className="finale-section" data-theme="light">
      <div className="finale-container">
        <div className="about-band">
          <div className="about-identity">
            <div className="about-portrait">
              <img
                src={OWNER_PROFILE.avatarUrl}
                alt={OWNER_PROFILE.fullName}
                width={112}
                height={112}
              />
            </div>
            <div>
              <h2 className="editorial-chapter editorial-chapter--light">
                <strong>{UI_COPY.horizon.aboutHeadingBold[lang]}</strong>
                <br />
                <span className="editorial-serif">{UI_COPY.horizon.aboutHeadingSerif[lang]}</span>
              </h2>
              <p className="about-name">
                {OWNER_PROFILE.location[lang]} · {OWNER_PROFILE.timezone}
              </p>
            </div>
          </div>

          <div className="about-copy">
            <p className="about-lead">{UI_COPY.horizon.lead[lang]}</p>
            <p className="about-bio">{UI_COPY.horizon.bio[lang]}</p>
            <div className="about-actions">
              <button type="button" className="btn-primary" onClick={onOpenContact}>
                <Mail size={16} strokeWidth={1.5} />
                <span>{UI_COPY.horizon.contactCta[lang]}</span>
              </button>
              <button type="button" className="btn-secondary" onClick={() => onJump('yard')}>
                <RotateCcw size={16} strokeWidth={1.5} />
                <span>{UI_COPY.horizon.replayCta[lang]}</span>
              </button>
            </div>
          </div>
        </div>

        <WefyWorkflowSection />

        <div className="cases-band">
          <div className="cases-head">
            <h3 className="editorial-section-title">
              <strong>{UI_COPY.horizon.casesHeadingBold[lang]}</strong>{' '}
              <span className="editorial-serif">{UI_COPY.horizon.casesHeadingSerif[lang]}</span>
            </h3>
            <p className="cases-hint">{UI_COPY.horizon.casesHint[lang]}</p>
          </div>

          <div className="cases-grid">
            {CASE_STUDIES.map((study) => (
              <article key={study.id} className="case-card">
                <button
                  type="button"
                  className="case-card__trigger"
                  onClick={() => onOpenCase(study.id)}
                >
                  <div className="case-card__media" data-fit={study.imageFit ?? 'cover'}>
                    <img
                      src={study.image}
                      alt={study.imageAlt[lang]}
                      loading="lazy"
                      style={{
                        objectFit: study.imageFit ?? 'cover',
                        objectPosition: study.imagePosition ?? 'center',
                      }}
                    />
                  </div>
                  <div className="case-card__body">
                    <span className="case-card__code mono">{study.code}</span>
                    <h4 className="case-card__title">{study.title[lang]}</h4>
                    <p className="case-card__summary">{study.summary[lang]}</p>
                    <span className="inline-link">
                      <span>{UI_COPY.horizon.openCta[lang]}</span>
                      <ArrowUpRight size={15} strokeWidth={1.5} />
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>

        <footer className="site-footer">
          <div className="site-footer__brand">
            <img src={assetUrl('/favicon-32.png')} alt="" width={20} height={20} className="nav-brand__icon" />
            <img
              src={assetUrl('/assets/images/tian-chibi-panda.png')}
              alt=""
              width={24}
              height={24}
              className="footer-panda-badge"
              loading="lazy"
            />
            <span>
              {OWNER_PROFILE.brand} · {OWNER_PROFILE.containerCode}
            </span>
          </div>
          <div className="site-footer__meta">
            <p className="site-footer__note">{UI_COPY.horizon.footerNote[lang]}</p>
            <button type="button" className="inline-link credits-btn" onClick={onOpenCredits}>
              <span>{UI_COPY.horizon.creditsCta[lang]}</span>
              <ArrowUpRight size={14} strokeWidth={1.5} />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
