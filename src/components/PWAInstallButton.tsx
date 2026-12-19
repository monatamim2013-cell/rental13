import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import type { AppLanguage } from '../types/rental';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: AppLanguage;
  variant?: 'banner' | 'surface';
}

const PWA_COPY: Record<
  AppLanguage,
  {
    installBtn: string;
    iosBtn: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    close: string;
  }
> = {
  ar: {
    installBtn: 'تثبيت',
    iosBtn: 'تثبيت',
    iosTitle: 'تثبيت على iOS',
    iosStep1: '1. اضغط مشاركة (Share) في Safari.',
    iosStep2: '2. اختر «إضافة إلى الشاشة الرئيسية».',
    iosStep3: '3. اضغط «إضافة».',
    close: 'حسناً',
  },
  ku: {
    installBtn: 'دابەزاندن',
    iosBtn: 'دابەزاندن',
    iosTitle: 'دابەزاندن ل سەر iOS',
    iosStep1: '1. ل سەر Share د Safari دا کلیک بكە.',
    iosStep2: '2. «Add to Home Screen» هەلبژێرە.',
    iosStep3: '3. «Add» کلیک بكە.',
    close: 'باشە',
  },
  en: {
    installBtn: 'Install',
    iosBtn: 'Install',
    iosTitle: 'Install on iOS',
    iosStep1: '1. Tap Share in Safari.',
    iosStep2: '2. Tap "Add to Home Screen".',
    iosStep3: '3. Tap "Add".',
    close: 'Done',
  },
};

export function PWAInstallButton({ lang, variant = 'banner' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const copy = PWA_COPY[lang];

  if (isInstalled) return null;

  const baseClass =
    variant === 'surface'
      ? 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-[var(--theme-border-accent)] bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)] hover:opacity-90 text-xs font-extrabold whitespace-nowrap transition-opacity'
      : 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold whitespace-nowrap transition-colors';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={baseClass}
        title={copy.installBtn}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden xs:inline sm:inline">{copy.installBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={baseClass}
          title={copy.iosBtn}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{copy.iosBtn}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[140] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="card-custom max-w-sm w-full p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--theme-border-soft)]">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold">
                  <Share className="w-4 h-4 text-[var(--theme-accent-primary)] shrink-0" />
                  <span>{copy.iosTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg opacity-70 hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs leading-relaxed text-[var(--theme-text-muted)]">
                <p>{copy.iosStep1}</p>
                <p>{copy.iosStep2}</p>
                <p>{copy.iosStep3}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-grad-primary w-full py-2.5 text-xs font-extrabold"
              >
                {copy.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
