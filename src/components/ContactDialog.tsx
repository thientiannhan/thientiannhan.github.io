import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Mail, Phone, X } from 'lucide-react';
import { UI_COPY } from '../data/content';
import { OWNER_PROFILE } from '../data/profile';
import { useLanguage } from '../hooks/useLanguage';

interface ContactDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ContactDialog({ open, onClose }: ContactDialogProps) {
  const { lang } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
      setCopiedField(null);
    }
  }, [open]);

  const hasLinks = Boolean(OWNER_PROFILE.linkedinUrl || OWNER_PROFILE.githubUrl);

  async function handleCopy(field: 'email' | 'phone', value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="portfolio-dialog portfolio-dialog--compact"
      aria-labelledby="contact-dialog-title"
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
            <span className="dialog-code mono">{OWNER_PROFILE.containerCode}</span>
            <h2 id="contact-dialog-title" className="dialog-title">
              {UI_COPY.contact.title[lang]}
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
          <p className="dialog-lead">{UI_COPY.contact.intro[lang]}</p>

          <div className="contact-rows">
            <div className="contact-row">
              <div>
                <span className="contact-label">{UI_COPY.contact.emailLabel[lang]}</span>
                <a href={`mailto:${OWNER_PROFILE.email}`} className="contact-value contact-value--link">
                  <Mail size={15} strokeWidth={1.5} />
                  <span>{OWNER_PROFILE.email}</span>
                </a>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleCopy('email', OWNER_PROFILE.email)}
              >
                {copiedField === 'email' ? (
                  <Check size={16} strokeWidth={1.5} />
                ) : (
                  <Copy size={16} strokeWidth={1.5} />
                )}
                <span>
                  {copiedField === 'email' ? UI_COPY.contact.copied[lang] : UI_COPY.contact.copy[lang]}
                </span>
              </button>
            </div>

            {OWNER_PROFILE.phone && (
              <div className="contact-row">
                <div>
                  <span className="contact-label">{UI_COPY.contact.phoneLabel[lang]}</span>
                  <a href={`tel:${OWNER_PROFILE.phoneHref}`} className="contact-value contact-value--link tabular">
                    <Phone size={15} strokeWidth={1.5} />
                    <span>{OWNER_PROFILE.phone}</span>
                  </a>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleCopy('phone', OWNER_PROFILE.phone)}
                >
                  {copiedField === 'phone' ? (
                    <Check size={16} strokeWidth={1.5} />
                  ) : (
                    <Copy size={16} strokeWidth={1.5} />
                  )}
                  <span>
                    {copiedField === 'phone' ? UI_COPY.contact.copied[lang] : UI_COPY.contact.copy[lang]}
                  </span>
                </button>
              </div>
            )}

            {hasLinks && (
              <div className="contact-links">
                {OWNER_PROFILE.linkedinUrl && (
                  <a
                    href={OWNER_PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink size={16} strokeWidth={1.5} />
                  </a>
                )}
                {OWNER_PROFILE.githubUrl && (
                  <a
                    href={OWNER_PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <span>GitHub</span>
                    <ExternalLink size={16} strokeWidth={1.5} />
                  </a>
                )}
              </div>
            )}

            {OWNER_PROFILE.cvUrl && (
              <a href={OWNER_PROFILE.cvUrl} download className="btn-primary">
                <Download size={16} strokeWidth={1.5} />
                <span>{UI_COPY.contact.downloadCv[lang]}</span>
              </a>
            )}
          </div>

          <div className="contact-notes">
            <p>{UI_COPY.contact.timezoneNote[lang]}</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
