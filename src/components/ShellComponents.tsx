import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, Palette, Sparkles, X } from 'lucide-react';
import type { AppLanguage, ThemeMode } from '../types/rental';
import { getLangDir, LANGUAGE_OPTIONS, UI_I18N } from '../lib/uiI18n';
import { SYSTEM_ICON_URL } from '../lib/rentalUtils';

function IraqFlagSvg({ className = 'w-5 h-3.5 rounded-[2px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="6.7" fill="#CE1126" />
      <rect y="6.7" width="30" height="6.6" fill="#FFFFFF" />
      <rect y="13.3" width="30" height="6.7" fill="#000000" />
      <text
        x="15"
        y="11.6"
        textAnchor="middle"
        fontSize="4.6"
        fontWeight="700"
        fill="#007A3D"
        fontFamily="Cairo, sans-serif"
      >
        الله أكبر
      </text>
    </svg>
  );
}

function KurdistanFlagSvg({ className = 'w-5 h-3.5 rounded-[2px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="6.7" fill="#ED2E38" />
      <rect y="6.7" width="30" height="6.6" fill="#FFFFFF" />
      <rect y="13.3" width="30" height="6.7" fill="#278E43" />
      <circle cx="15" cy="10" r="3.2" fill="#FEBD11" />
    </svg>
  );
}

function UkFlagSvg({ className = 'w-5 h-3.5 rounded-[2px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="3.6" />
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="1.8" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="5.4" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.2" />
    </svg>
  );
}

function LangFlag({ lang, className }: { lang: AppLanguage; className?: string }) {
  if (lang === 'ar') return <IraqFlagSvg className={className} />;
  if (lang === 'ku') return <KurdistanFlagSvg className={className} />;
  return <UkFlagSvg className={className} />;
}

export function LanguageSwitcherButton({
  lang,
  onChange,
  variant = 'banner',
}: {
  lang: AppLanguage;
  onChange: (next: AppLanguage) => void;
  variant?: 'banner' | 'surface';
}) {
  const [open, setOpen] = useState(false);
  const t = UI_I18N[lang];
  const btnCls =
    variant === 'surface'
      ? 'bg-[var(--theme-surface-light)] hover:bg-[var(--theme-surface-tint)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)]'
      : 'bg-white/15 hover:bg-white/25 text-white border border-white/25';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center p-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${btnCls}`}
        title={t.languageModalTitle}
        aria-label={t.languageModalTitle}
      >
        <Globe className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div className="hotel-theme-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3.5 border-b border-[var(--theme-border-soft)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm">
                <Globe className="w-4 h-4 text-[var(--theme-accent-primary)]" />
                <span>{t.languageModalTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 space-y-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.value === lang;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                      active
                        ? 'border-[var(--theme-accent-primary)] bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)]'
                        : 'border-[var(--theme-border-soft)] hover:border-[var(--theme-border-accent)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <LangFlag lang={opt.value} className="w-6 h-4 rounded-[3px] shadow-xs" />
                      <span>{opt.label}</span>
                    </span>
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SeaWaveIconSvg({ className = 'w-6 h-6 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M2 14.5C4.5 11.8 7 11.8 9.5 14.5C12 17.2 14.5 17.2 17 14.5C18.8 12.6 20.5 12.2 22 13.2"
        stroke="#0284C7"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 19C4.5 16.5 7 16.5 9.5 19C12 21.5 14.5 21.5 17 19C18.8 17.2 20.5 16.8 22 17.8"
        stroke="#0EA5E9"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 10C5.8 6.4 9.5 5.2 13.2 6.8C15.5 7.8 17.2 9.4 17 11.2C16.8 12.4 15.6 13 14.4 12.6C13.4 12.2 13 11.1 13.6 10.2"
        stroke="#38BDF8"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIconSvg({ className = 'w-6 h-6 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4.8" fill="#F59E0B" stroke="#EA580C" strokeWidth="1.4" />
      <circle cx="10.8" cy="10.8" r="1.6" fill="#FDE047" opacity="0.8" />
      <path
        d="M12 2.2V4.5M12 19.5V21.8M4.5 12H2.2M21.8 12H19.5M5.1 5.1L6.7 6.7M17.3 17.3L18.9 18.9M18.9 5.1L17.3 6.7M6.7 17.3L5.1 18.9"
        stroke="#F97316"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CrescentMoonIconSvg({ className = 'w-6 h-6 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.2 14.8A8.5 8.5 0 0 1 9.2 3.8a8.5 8.5 0 1 0 11 11Z"
        fill="#FBBF24"
        stroke="#D97706"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 4.2L18.1 5.8L19.7 6.4L18.1 7L17.5 8.6L16.9 7L15.3 6.4L16.9 5.8L17.5 4.2Z"
        fill="#818CF8"
      />
      <circle cx="20.4" cy="10.2" r="1.1" fill="#38BDF8" />
    </svg>
  );
}

export function ThemeSwitcherButton({
  theme,
  lang,
  onChange,
  variant = 'banner',
}: {
  theme: ThemeMode;
  lang: AppLanguage;
  onChange: (next: ThemeMode) => void;
  variant?: 'banner' | 'surface';
}) {
  const [open, setOpen] = useState(false);
  const t = UI_I18N[lang];
  const btnCls =
    variant === 'surface'
      ? 'bg-[var(--theme-surface-light)] hover:bg-[var(--theme-surface-tint)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)]'
      : 'bg-white/15 hover:bg-white/25 text-white border border-white/25';

  const themes: { id: ThemeMode; label: string; IconSvg: typeof SeaWaveIconSvg }[] = [
    { id: 'navy', label: t.themeNavy, IconSvg: SeaWaveIconSvg },
    { id: 'warm', label: t.themeWarm, IconSvg: SunIconSvg },
    { id: 'dark', label: t.themeDark, IconSvg: CrescentMoonIconSvg },
  ];
  const activeTheme = themes.find((item) => item.id === theme) || themes[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center p-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${btnCls}`}
        title={`${t.themeModalTitle}: ${activeTheme.label}`}
        aria-label={`${t.themeModalTitle}: ${activeTheme.label}`}
      >
        <Palette className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div className="hotel-theme-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3.5 border-b border-[var(--theme-border-soft)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm">
                <Sparkles className="w-4 h-4 text-[var(--theme-accent-primary)]" />
                <span>{t.themeModalTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 space-y-2">
              {themes.map((item) => {
                const active = theme === item.id;
                const ThemeIconSvg = item.IconSvg;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                      active
                        ? 'border-[var(--theme-accent-primary)] bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)]'
                        : 'border-[var(--theme-border-soft)] hover:border-[var(--theme-border-accent)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <ThemeIconSvg className="w-6 h-6 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  lang = 'ar',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  lang?: AppLanguage;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  const resolvedConfirm =
    confirmLabel ?? (lang === 'en' ? 'Confirm' : lang === 'ku' ? 'پشتڕاستكرن' : 'تأكيد');
  const resolvedCancel =
    cancelLabel ?? (lang === 'en' ? 'Cancel' : lang === 'ku' ? 'پاشگەزبوون' : 'إلغاء');
  const busyText =
    lang === 'en' ? 'Processing...' : lang === 'ku' ? 'تێ جێبەجێكرن...' : 'جاري التنفيذ...';

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
      onClick={onCancel}
    >
      <div
        className="card-custom max-w-md w-full p-4 sm:p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-base font-extrabold">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm opacity-85 leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold hover:bg-[var(--theme-surface-light)]"
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white disabled:opacity-50 ${
              tone === 'danger' ? 'btn-grad-danger' : 'btn-grad-primary'
            }`}
          >
            {busy ? busyText : resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SectionBackButton({
  lang,
  onClick,
}: {
  lang: AppLanguage;
  onClick?: () => void;
}) {
  if (!onClick) return null;
  const label = lang === 'en' ? 'Back' : lang === 'ku' ? 'ڤەگەڕيان' : 'رجوع';
  const dir = getLangDir(lang);
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-grad-primary h-[40px] px-4 text-xs font-extrabold whitespace-nowrap shrink-0 justify-center"
    >
      {dir === 'ltr' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
      <span>{label}</span>
    </button>
  );
}

export function SystemFooter(_props: { officeName?: string }) {
  return (
    <footer className="no-print mt-10 border-t border-[var(--theme-border-soft)] bg-[var(--app-surface)]/80 py-4 text-center text-xs text-[var(--theme-text-muted)]">
      <div className="max-w-7xl mx-auto px-4 flex flex-col items-center justify-center gap-1.5">
        <img src={SYSTEM_ICON_URL} alt="RTM" className="program-footer-icon" />
        <a
          href="tel:009647701608277"
          dir="ltr"
          className="font-mono-num font-bold tracking-wide hover:text-[var(--theme-accent-primary)] transition-colors"
        >
          009647701608277
        </a>
      </div>
    </footer>
  );
}
