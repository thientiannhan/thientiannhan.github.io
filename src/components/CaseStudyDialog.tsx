import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { UI_COPY } from '../data/content';
import { useLanguage } from '../hooks/useLanguage';
import type { CaseStudy } from '../types/portfolio';

interface CaseStudyDialogProps {
  study: CaseStudy | null;
  onClose: () => void;
}

export function CaseStudyDialog({ study, onClose }: CaseStudyDialogProps) {
  const { lang } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (study) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [study]);

  return (
    <dialog
      ref={dialogRef}
      className="portfolio-dialog"
      aria-labelledby={study ? `case-title-${study.id}` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {study && (
        <div className="dialog-shell">
          <div className="dialog-head">
            <div>
              <span className="dialog-code mono">{study.code}</span>
              <h2 id={`case-title-${study.id}`} className="dialog-title">
                {study.title[lang]}
              </h2>
            </div>
            <button
              type="button"
              className="dialog-close"
              aria-label={UI_COPY.modal.close[lang]}
              onClick={onClose}
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          <div className="dialog-body">
            <div className="dialog-media" data-fit={study.imageFit ?? 'cover'}>
              <img
                src={study.image}
                alt={study.imageAlt[lang]}
                style={{
                  objectFit: study.imageFit ?? 'cover',
                  objectPosition: study.imagePosition ?? 'center',
                }}
              />
            </div>

            <dl className="dialog-meta">
              <div>
                <dt>{UI_COPY.modal.roleLabel[lang]}</dt>
                <dd>{study.role[lang]}</dd>
              </div>
              <div>
                <dt>{UI_COPY.modal.scopeLabel[lang]}</dt>
                <dd>{study.scope[lang]}</dd>
              </div>
              <div>
                <dt>{UI_COPY.modal.productsLabel[lang]}</dt>
                <dd>{study.products.join(', ')}</dd>
              </div>
            </dl>

            <div className="dialog-section">
              <h3>{UI_COPY.modal.contextLabel[lang]}</h3>
              <p>{study.context[lang]}</p>
            </div>

            <div className="dialog-section">
              <h3>{UI_COPY.modal.approachLabel[lang]}</h3>
              <p>{study.approach[lang]}</p>
            </div>

            <div className="dialog-section">
              <h3>{UI_COPY.modal.outcomeLabel[lang]}</h3>
              <div className="dialog-metrics">
                {study.metrics.map((m) => (
                  <div key={m.label.en} className="dialog-metric">
                    <strong className="tabular">{m.value}</strong>
                    <span>{m.label[lang]}</span>
                  </div>
                ))}
              </div>
              <ul className="dialog-highlights">
                {study.highlights.map((h) => (
                  <li key={h.en}>{h[lang]}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
