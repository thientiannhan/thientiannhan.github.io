import { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { MEDIA_CREDITS, UI_COPY } from '../data/content';
import { useLanguage } from '../hooks/useLanguage';

interface CreditsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreditsDialog({ open, onClose }: CreditsDialogProps) {
  const { lang } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="portfolio-dialog"
      aria-labelledby="credits-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-shell">
        <div className="dialog-head">
          <div>
            <span className="dialog-code mono">ATTRIBUTION</span>
            <h2 id="credits-dialog-title" className="dialog-title">
              {UI_COPY.credits.title[lang]}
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
          <p className="dialog-lead">{UI_COPY.credits.intro[lang]}</p>

          <div className="credits-list">
            {MEDIA_CREDITS.map((item) => {
              const isExternal = item.sourceUrl.startsWith('http');
              return (
                <div key={item.file} className="credits-row">
                  <div className="credits-row__main">
                    <strong className="mono credits-file">{item.file}</strong>
                    <span className="credits-usage">
                      {UI_COPY.credits.usageLabel[lang]}: {item.usage[lang]} ({item.modified[lang]})
                    </span>
                  </div>
                  <div className="credits-row__meta">
                    <span>
                      {UI_COPY.credits.photographerLabel[lang]}: {item.author}
                    </span>
                    <div className="credits-links">
                      {isExternal ? (
                        <>
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-link"
                          >
                            <span>{UI_COPY.credits.sourceLabel[lang]}</span>
                            <ExternalLink size={14} strokeWidth={1.5} />
                          </a>
                          <a
                            href={item.licenseUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-link"
                          >
                            <span>{item.license}</span>
                            <ExternalLink size={14} strokeWidth={1.5} />
                          </a>
                        </>
                      ) : (
                        <span className="credits-badge">{item.license}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </dialog>
  );
}
