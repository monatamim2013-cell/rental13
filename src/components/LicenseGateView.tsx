import {
  LogOut,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import type {
  AppLanguage,
  OfficeSettings,
  PublicOfficeState,
  ThemeMode,
} from '../types/rental';
import {
  buildDeveloperActivationWhatsappUrl,
  DEVELOPER_WHATSAPP_RAW,
  type LicenseVerificationResult,
} from '../lib/licensing';
import { SYSTEM_ICON_URL } from '../lib/rentalUtils';
import { getLocalizedOfficeName, pickText } from '../lib/i18nViews';
import { LanguageSwitcherButton, SystemFooter, ThemeSwitcherButton } from './ShellComponents';

interface LicenseGateViewProps {
  uid: string;
  userEmail?: string | null;
  isOwnerSignedIn?: boolean;
  office: OfficeSettings | null;
  publicState?: PublicOfficeState | null;
  verification: LicenseVerificationResult;
  isDeveloperMode: boolean;
  lang: AppLanguage;
  theme: ThemeMode;
  onChangeLang: (lang: AppLanguage) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onOpenDeveloperModal: () => void;
  onGoogleSignIn?: () => void;
  onActivated: (nextOffice: OfficeSettings) => void;
  onSignOut: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const GATE_TEXT: Record<
  AppLanguage,
  {
    defaultOffice: string;
    subtitle: string;
    signOut: string;
    expiredOn: (d: string) => string;
    expired: string;
    revoked: string;
    unlicensed: string;
    whatsappCta: string;
  }
> = {
  ar: {
    defaultOffice: 'تأجير سيارات',
    subtitle: 'تفعيل الترخيص',
    signOut: 'خروج',
    expiredOn: (d) => `انتهى الاشتراك في ${d}`,
    expired: 'انتهى الاشتراك',
    revoked: 'الترخيص موقوف',
    unlicensed: 'غير مفعل — يُفعّل من المطور',
    whatsappCta: 'طلب التفعيل واتساب',
  },
  ku: {
    defaultOffice: 'كرێكرنا تورمبێلان',
    subtitle: 'چالاككرنا مۆڵەتێ',
    signOut: 'دەرچوون',
    expiredOn: (d) => `ل ${d} ب دوماهى هات`,
    expired: 'ماوە ب دوماهى هات',
    revoked: 'مۆڵەت راگرتيە',
    unlicensed: 'چالاك نينە — تنێ ژ گەشەپێدەرى',
    whatsappCta: 'داخوازا چالاككرنێ واتساب',
  },
  en: {
    defaultOffice: 'Car Rental',
    subtitle: 'License Activation',
    signOut: 'Sign Out',
    expiredOn: (d) => `Expired on ${d}`,
    expired: 'Subscription expired',
    revoked: 'License suspended',
    unlicensed: 'Not activated — developer activation required',
    whatsappCta: 'Request via WhatsApp',
  },
};

export function LicenseGateView({
  uid,
  userEmail,
  isOwnerSignedIn: _isOwnerSignedIn,
  office,
  publicState,
  verification,
  isDeveloperMode: _isDeveloperMode,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onOpenDeveloperModal: _onOpenDeveloperModal,
  onGoogleSignIn: _onGoogleSignIn,
  onActivated: _onActivated,
  onSignOut,
  onNotify: _onNotify,
}: LicenseGateViewProps) {
  void _isOwnerSignedIn;
  void _isDeveloperMode;
  void _onOpenDeveloperModal;
  void _onGoogleSignIn;
  void _onActivated;
  void _onNotify;

  const tx = pickText(lang, GATE_TEXT);
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const officeName = getLocalizedOfficeName(office || publicState, lang, tx.defaultOffice);
  const logoSrc = office?.logoUrl || publicState?.logoUrl || SYSTEM_ICON_URL;
  const whatsappUrl = buildDeveloperActivationWhatsappUrl({
    uid,
    email: userEmail || publicState?.email,
    officeName,
  });

  const statusText =
    verification.status === 'expired'
      ? verification.expiresAt
        ? tx.expiredOn(verification.expiresAt)
        : tx.expired
      : tx.revoked;

  return (
    <div className="min-h-screen flex flex-col" dir={dir}>
      <header className="banner no-print">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={logoSrc}
              alt={officeName}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl shrink-0 ${
                office?.logoUrl || publicState?.logoUrl
                  ? 'object-contain p-0.5 bg-white border border-white/25'
                  : 'object-cover'
              }`}
            />
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-sm sm:text-lg truncate">
                {officeName}
              </h1>
              <p className="text-[11px] text-white/80 truncate">{tx.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcherButton lang={lang} onChange={onChangeLang} />
            <ThemeSwitcherButton theme={theme} lang={lang} onChange={onChangeTheme} />
            <button
              type="button"
              onClick={onSignOut}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/80 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tx.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-3 sm:p-6">
        <div className="card-custom max-w-lg w-full p-5 sm:p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl mx-auto bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <ShieldAlert className="w-7 h-7 text-amber-500" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold">{tx.subtitle}</h2>
            <p className="text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400">
              {statusText}
            </p>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-grad-success w-full py-3 px-4 text-xs sm:text-sm font-extrabold shadow-lg text-center"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>
              {tx.whatsappCta} ({DEVELOPER_WHATSAPP_RAW})
            </span>
          </a>
        </div>
      </main>

      <SystemFooter officeName={officeName} />
    </div>
  );
}
