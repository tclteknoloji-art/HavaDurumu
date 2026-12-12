import { useState } from 'react';
import { X } from 'lucide-react';
import { isA2hsDismissedRecently, markA2hsDismissed } from '../services/storage';

function shouldShowIosInstallHint(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    navWithStandalone.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;

  return isIos && !isStandalone && !isA2hsDismissedRecently();
}

export function PwaInstallBanner() {
  const [visible, setVisible] = useState<boolean>(() => shouldShowIosInstallHint());

  if (!visible) return null;

  const dismiss = () => {
    markA2hsDismissed();
    setVisible(false);
  };

  return (
    <aside className="a2hs-banner" aria-label="iPhone Ana Ekrana Ekle rehberi">
      <div className="a2hs-text">
        <strong>iPhone’da uygulama gibi kullanın:</strong> Alt menüden{' '}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            verticalAlign: 'middle',
            padding: '1px 5px',
            borderRadius: 6,
            background: 'rgba(255,255,255,0.12)',
          }}
        >
          Paylaş
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ marginLeft: 3 }}
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="m8 7 4-4 4 4" />
            <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
        </span>{' '}
        → <strong>“Ana Ekrana Ekle”</strong> seçeneğine dokunun.
      </div>
      <button
        type="button"
        className="icon-btn"
        onClick={dismiss}
        aria-label="Ana ekrana ekleme önerisini kapat"
        style={{ flexShrink: 0 }}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </aside>
  );
}
