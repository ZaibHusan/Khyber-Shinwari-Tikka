import { useEffect, useState } from 'react';
import { PlayCircle, ExternalLink, X, Sparkles } from 'lucide-react';
import './AdminGuideModal.css';

export const ADMIN_GUIDE_DRIVE_VIEW_URL =
  'https://drive.google.com/file/d/1TrpvVs2ahPvM08UMxx0mhOlpjqrI4rG2/view?usp=drive_link';

export const ADMIN_GUIDE_DRIVE_EMBED_URL =
  'https://drive.google.com/file/d/1TrpvVs2ahPvM08UMxx0mhOlpjqrI4rG2/preview';

export default function AdminGuideModal({ isOpen, onClose }) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="agm-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="agm-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="agm-title"
      >
        <div className="agm-head">
          <div className="agm-title-wrap">
            <span className="agm-icon-badge" aria-hidden="true">
              <PlayCircle size={20} strokeWidth={2.2} />
            </span>
            <div className="agm-title-text">
              <div className="agm-eyebrow">
                <Sparkles size={11} />
                <span>Staff Training & Walkthrough</span>
              </div>
              <h3 id="agm-title">Guidance of Admin Section</h3>
              <p>Step-by-step video guide on orders, counter POS, tables & settings</p>
            </div>
          </div>

          <button
            type="button"
            className="agm-close-btn"
            onClick={onClose}
            aria-label="Close video guide"
          >
            <X size={18} />
          </button>
        </div>

        <div className="agm-body">
          <div className="agm-video-frame">
            {!iframeLoaded && (
              <div className="agm-video-loader" aria-hidden="true">
                <div className="agm-spinner" />
                <span>Loading training video from Google Drive…</span>
              </div>
            )}
            <iframe
              key={ADMIN_GUIDE_DRIVE_EMBED_URL}
              src={ADMIN_GUIDE_DRIVE_EMBED_URL}
              title="Guidance of Admin Section — Video Walkthrough"
              className={`agm-iframe ${iframeLoaded ? 'is-loaded' : ''}`}
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              onLoad={() => setIframeLoaded(true)}
            />
          </div>
        </div>

        <div className="agm-foot">
          <span className="agm-foot-hint">
            Want full-screen controls or faster playback on mobile? Open directly in Drive.
          </span>
          <div className="agm-foot-actions">
            <button
              type="button"
              className="agm-btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <a
              href={ADMIN_GUIDE_DRIVE_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="agm-btn-primary"
            >
              <ExternalLink size={15} />
              <span>Open in Google Drive</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
