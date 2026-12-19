import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Ban,
  Calendar,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppLanguage, OfficeSettings, PublicOfficeState } from '../types/rental';
import {
  getIsoDateDaysFromNow,
  isSystemDeveloperEmail,
  type LicenseVerificationResult,
} from '../lib/licensing';
import {
  checkDeveloperAccess,
  formatFirestoreActionError,
  setDeveloperExpiry,
} from '../lib/firestoreService';
import { getLocalizedOfficeName, pickText } from '../lib/i18nViews';
import { SoundFX } from '../lib/pngExport';

interface DeveloperLicenseModalProps {
  open: boolean;
  user: User | null;
  targetUid: string;
  office: OfficeSettings | null;
  publicState?: PublicOfficeState | null;
  lang?: AppLanguage;
  busyAuth?: boolean;
  onGoogleSignIn: () => void;
  onSwitchDeveloperAccount: () => void;
  onUpdated: (payload: {
    targetUid: string;
    isActive: boolean;
    isExpired: boolean;
    expiryDate: string;
    expiryMessage: string;
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
}

const DEV_TEXT: Record<
  AppLanguage,
  {
    header: string;
    closeAria: string;
    targetUidLabel: string;
    targetUidPh: string;
    checkBtn: string;
    checking: string;
    targetOffice: string;
    signInPrompt: string;
    signingIn: string;
    signInGoogle: string;
    currentAccount: string;
    notAuthorized: string;
    switchDevAccount: string;
    verifiedDev: string;
    switchShort: string;
    currentStatus: string;
    activeOpen: string;
    activeUntil: (d: number, dt: string) => string;
    expiredAt: (dt: string) => string;
    revoked: string;
    enableLicense: string;
    expiryDateLabel: string;
    openNoExpiryHint: string;
    quick15: string;
    quick30: string;
    quickYear: string;
    quickOpen: string;
    suspendBtn: string;
    saving: string;
    saveBtn: string;
    errEnterUid: string;
    errCheck: string;
    errSave: string;
  }
> = {
  ar: {
    header: 'إدارة التفعيل والترخيص للمطور',
    closeAria: 'إغلاق',
    targetUidLabel: 'معرّف المكتب (UID)',
    targetUidPh: 'أدخل معرّف المكتب المستهدف...',
    checkBtn: 'فحص المكتب',
    checking: 'جاري الفحص...',
    targetOffice: 'بيانات المكتب المستهدف',
    signInPrompt: 'يرجى تسجيل الدخول بحساب Google المعتمد للمطور للتحقق من الصلاحية وإدارة التراخيص.',
    signingIn: 'جاري تسجيل الدخول...',
    signInGoogle: 'تسجيل الدخول بحساب Google',
    currentAccount: 'الحساب المسجل حالياً:',
    notAuthorized: 'هذا الحساب غير مخوّل لإدارة التراخيص. يرجى التبديل إلى حساب المطور المعتمد.',
    switchDevAccount: 'تبديل حساب المطور',
    verifiedDev: 'حساب المطور المعتمد',
    switchShort: 'تبديل الحساب',
    currentStatus: 'حالة الترخيص الحالية',
    activeOpen: 'مفعل (مفتوح / بدون تاريخ انتهاء)',
    activeUntil: (d, dt) => `مفعل (${d} يوم · ينتهي ${dt})`,
    expiredAt: (dt) => (dt ? `منتهي في ${dt}` : 'منتهي'),
    revoked: 'الترخيص موقوف',
    enableLicense: 'تفعيل الترخيص (نشط)',
    expiryDateLabel: 'تاريخ انتهاء الترخيص (اختياري)',
    openNoExpiryHint: 'اترك التاريخ فارغاً لتفعيل دائم بدون تاريخ انتهاء.',
    quick15: '+15 يوم',
    quick30: '+30 يوم',
    quickYear: '+سنة (365 يوم)',
    quickOpen: 'دائم (بلا تاريخ)',
    suspendBtn: 'إيقاف الترخيص',
    saving: 'جاري الحفظ...',
    saveBtn: 'حفظ وتطبيق التفعيل',
    errEnterUid: 'يرجى إدخال معرّف المكتب (UID) أولاً.',
    errCheck: 'تعذر جلب بيانات ترخيص المكتب',
    errSave: 'تعذر حفظ حالة الترخيص',
  },
  ku: {
    header: 'رێڤەبرنا چالاككرن و مۆڵەتێ بۆ گەشەپێدەرى',
    closeAria: 'گرتن',
    targetUidLabel: 'ناسناما نڤێسینگەهێ (UID)',
    targetUidPh: 'ناسناما نڤێسینگەها ئارمانج بنڤيسە...',
    checkBtn: 'پشكنين',
    checking: 'پشكنين...',
    targetOffice: 'زانياريێن نڤێسینگەها ئارمانج',
    signInPrompt: 'ژ كەرەما خۆ ب هەژمارا Google يا گەشەپێدەرى چوونا ژوور بكە.',
    signingIn: 'چوونا ژوور...',
    signInGoogle: 'چوونا ژوور ب هەژمارا Google',
    currentAccount: 'هەژمارا نوكە:',
    notAuthorized: 'ئەڤ هەژمارە بۆ مۆڵەتدانێ دەستيرى پێ نينە.',
    switchDevAccount: 'گوهۆڕينا هەژمارا گەشەپێدەرى',
    verifiedDev: 'هەژمارا گەشەپێدەرى پشتڕاست بوو',
    switchShort: 'گوهۆڕينا هەژمارى',
    currentStatus: 'رەوشا مۆڵەتا نوكە',
    activeOpen: 'چالاك (بێ بەروارێ دوماهيێ)',
    activeUntil: (d, dt) => `چالاك (${d} ڕۆژ · تا ${dt})`,
    expiredAt: (dt) => (dt ? `بسەرچووى ل ${dt}` : 'بسەرچووى'),
    revoked: 'مۆڵەت راگرتيە',
    enableLicense: 'چالاككرنا مۆڵەتێ',
    expiryDateLabel: 'بەروارێ ب دوماهيهاتنێ (ب دلێ خۆ)',
    openNoExpiryHint: 'بۆ مۆڵەتا هەردەمى بەروارى ڤالا بهێلە.',
    quick15: '+15 ڕۆژ',
    quick30: '+30 ڕۆژ',
    quickYear: '+سال (365 ڕۆژ)',
    quickOpen: 'هەردەمى',
    suspendBtn: 'راگرتنا مۆڵەتێ',
    saving: 'پاشكەفت دبيت...',
    saveBtn: 'پاشكەفتكرن و چالاككرن',
    errEnterUid: 'ژ كەرەما خۆ ناسناما نڤێسینگەهێ بنڤيسە.',
    errCheck: 'پشكنين سەرنەكەفت',
    errSave: 'نەهاتە پاشكەفتكرن',
  },
  en: {
    header: 'Developer License Management',
    closeAria: 'Close',
    targetUidLabel: 'Office UID',
    targetUidPh: 'Enter target office UID...',
    checkBtn: 'Check Office',
    checking: 'Checking...',
    targetOffice: 'Target Office',
    signInPrompt: 'Sign in with the authorized Developer Google account to manage office licenses.',
    signingIn: 'Signing in...',
    signInGoogle: 'Sign in with Google',
    currentAccount: 'Current Account:',
    notAuthorized: 'This account is not authorized to manage licenses. Switch to a developer account.',
    switchDevAccount: 'Switch Developer Account',
    verifiedDev: 'Verified Developer',
    switchShort: 'Switch Account',
    currentStatus: 'Current License Status',
    activeOpen: 'Active (No expiry date)',
    activeUntil: (d, dt) => `Active (${d}d · expires ${dt})`,
    expiredAt: (dt) => (dt ? `Expired on ${dt}` : 'Expired'),
    revoked: 'License Suspended',
    enableLicense: 'License Active',
    expiryDateLabel: 'Expiry Date (optional)',
    openNoExpiryHint: 'Leave date empty for an open/permanent license.',
    quick15: '+15 Days',
    quick30: '+30 Days',
    quickYear: '+1 Year',
    quickOpen: 'Open (No Expiry)',
    suspendBtn: 'Suspend License',
    saving: 'Saving...',
    saveBtn: 'Save & Apply License',
    errEnterUid: 'Please enter an Office UID first.',
    errCheck: 'Failed to load office license info',
    errSave: 'Could not update license status',
  },
};

export function DeveloperLicenseModal({
  open,
  user,
  targetUid,
  office,
  publicState,
  lang = 'ar',
  busyAuth = false,
  onGoogleSignIn,
  onSwitchDeveloperAccount,
  onUpdated,
  onNotify,
  onClose,
}: DeveloperLicenseModalProps) {
  const tx = pickText(lang, DEV_TEXT);
  const isDeveloper = Boolean(user && user.emailVerified && isSystemDeveloperEmail(user.email));

  const [lookupUid, setLookupUid] = useState(targetUid);
  const [loadedUid, setLoadedUid] = useState('');
  const [loadedName, setLoadedName] = useState('');
  const [licenseStatus, setLicenseStatus] = useState<LicenseVerificationResult | null>(null);
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [expiryDateInput, setExpiryDateInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  const fallbackName = getLocalizedOfficeName(office || publicState, lang, '');

  const runCheck = useCallback(
    async (uidToCheck: string, silentError = false) => {
      const clean = uidToCheck.trim();
      if (!clean) {
        if (!silentError) onNotify(tx.errEnterUid, 'error');
        return;
      }
      setChecking(true);
      try {
        const res = await checkDeveloperAccess(clean);
        setLoadedUid(res.officeId);
        setLoadedName(res.officeName || fallbackName);
        setIsActiveInput(res.isActive);
        setExpiryDateInput(res.expiryDate || '');
        setLicenseStatus(res.licenseStatus);
      } catch (err) {
        setLoadedUid('');
        setLicenseStatus(null);
        if (!silentError) {
          onNotify(formatFirestoreActionError(err, tx.errCheck), 'error');
        }
      } finally {
        setChecking(false);
      }
    },
    [fallbackName, onNotify, tx.errCheck, tx.errEnterUid]
  );

  useEffect(() => {
    if (!open) return;
    setLookupUid(targetUid);
    if (isDeveloper && targetUid) {
      void runCheck(targetUid, true);
    } else {
      setLoadedUid('');
      setLoadedName('');
      setLicenseStatus(null);
    }
  }, [open, targetUid, isDeveloper, runCheck]);

  if (!open) return null;

  const handleSave = async (override?: { isActive?: boolean; expiryDate?: string }) => {
    const uidToSave = (loadedUid || lookupUid).trim();
    if (!uidToSave) {
      onNotify(tx.errEnterUid, 'error');
      return;
    }
    const nextActive = override?.isActive !== undefined ? override.isActive : isActiveInput;
    const nextDate = override?.expiryDate !== undefined ? override.expiryDate : expiryDateInput;

    setSaving(true);
    try {
      const res = await setDeveloperExpiry({
        targetUid: uidToSave,
        newExpiryDate: nextDate,
        isActive: nextActive,
      });
      setLoadedUid(uidToSave);
      setIsActiveInput(res.isActive);
      setExpiryDateInput(res.expiryDate);

      const refreshed = await checkDeveloperAccess(uidToSave).catch(() => null);
      if (refreshed) {
        setLicenseStatus(refreshed.licenseStatus);
        setLoadedName(refreshed.officeName || loadedName || fallbackName);
      }

      onUpdated({
        targetUid: uidToSave,
        isActive: res.isActive,
        isExpired: res.isExpired,
        expiryDate: res.expiryDate,
        expiryMessage: res.expiryMessage,
      });

      if (res.isExpired) {
        SoundFX.playMessage();
      } else {
        SoundFX.playSuccess();
      }
      onNotify(res.message);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, tx.errSave), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      onClick={onClose}
      dir={lang === 'en' ? 'ltr' : 'rtl'}
    >
      <div
        className="card-custom max-w-xl w-full max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl border border-[var(--theme-border-accent)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 bg-[#0f172a] text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-extrabold truncate">
                {tx.header}
              </h3>
              {(loadedName || fallbackName) && (
                <p className="text-[11px] text-white/75 truncate">
                  {loadedName || fallbackName}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white shrink-0"
            aria-label={tx.closeAria}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {!user ? (
            <div className="space-y-4 text-center py-3">
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                {tx.signInPrompt}
              </p>
              <button
                type="button"
                disabled={busyAuth}
                onClick={onGoogleSignIn}
                className="btn-grad-primary w-full py-3 text-sm font-bold disabled:opacity-60"
              >
                {busyAuth ? tx.signingIn : tx.signInGoogle}
              </button>
            </div>
          ) : !isDeveloper ? (
            <div className="space-y-4 text-center py-3">
              <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
              <div className="text-xs space-y-1">
                <div className="text-[var(--theme-text-muted)]">{tx.currentAccount}</div>
                <div className="font-bold font-mono-num" dir="ltr">
                  {user.email}
                </div>
              </div>
              <p className="text-xs text-rose-600 dark:text-rose-400 font-bold leading-relaxed">
                {tx.notAuthorized}
              </p>
              <button
                type="button"
                disabled={busyAuth}
                onClick={onSwitchDeveloperAccount}
                className="btn-grad-primary w-full py-2.5 text-sm font-bold"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{tx.switchDevAccount}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {tx.verifiedDev} ({user.email})
                  </span>
                </span>
                <button
                  type="button"
                  disabled={busyAuth}
                  onClick={onSwitchDeveloperAccount}
                  className="text-[var(--theme-accent-primary)] font-bold hover:underline"
                >
                  {tx.switchShort}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold">{tx.targetUidLabel}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={lookupUid}
                    onChange={(e) => setLookupUid(e.target.value)}
                    placeholder={tx.targetUidPh}
                    className="hotel-input flex-1 px-3 py-2 text-xs font-mono-num"
                  />
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => void runCheck(lookupUid, false)}
                    className="btn-grad-secondary px-3.5 py-2 text-xs font-bold shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{checking ? tx.checking : tx.checkBtn}</span>
                  </button>
                </div>
              </div>

              {loadedUid && licenseStatus && (
                <div className="hotel-subtle-box p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold opacity-75">{tx.targetOffice}</span>
                    <span className="font-extrabold text-sm">{loadedName || '—'}</span>
                  </div>
                  <div className="font-mono-num text-[11px] opacity-75 break-all" dir="ltr">
                    {loadedUid}
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--theme-border-soft)]">
                    <span className="font-bold opacity-75">{tx.currentStatus}</span>
                    {licenseStatus.valid ? (
                      <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {!licenseStatus.expiresAt
                            ? tx.activeOpen
                            : tx.activeUntil(
                                licenseStatus.daysRemaining ?? 0,
                                licenseStatus.expiresAt
                              )}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-extrabold text-rose-600 dark:text-rose-400">
                        <Ban className="w-4 h-4" />
                        <span>
                          {licenseStatus.status === 'revoked'
                            ? tx.revoked
                            : tx.expiredAt(licenseStatus.expiresAt)}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const nextDate = getIsoDateDaysFromNow(15);
                    setIsActiveInput(true);
                    setExpiryDateInput(nextDate);
                  }}
                  className="btn-grad-info py-2 px-2.5 text-xs font-extrabold"
                >
                  {tx.quick15}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const nextDate = getIsoDateDaysFromNow(30);
                    setIsActiveInput(true);
                    setExpiryDateInput(nextDate);
                  }}
                  className="btn-grad-info py-2 px-2.5 text-xs font-extrabold"
                >
                  {tx.quick30}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const nextDate = getIsoDateDaysFromNow(365);
                    setIsActiveInput(true);
                    setExpiryDateInput(nextDate);
                  }}
                  className="btn-grad-info py-2 px-2.5 text-xs font-extrabold"
                >
                  {tx.quickYear}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setIsActiveInput(true);
                    setExpiryDateInput('');
                  }}
                  className="btn-grad-success py-2 px-2.5 text-xs font-extrabold"
                >
                  {tx.quickOpen}
                </button>
              </div>

              <div className="space-y-3 border-t border-[var(--theme-border-soft)] pt-3">
                <label className="flex items-center gap-2.5 text-xs font-extrabold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isActiveInput}
                    onChange={(e) => setIsActiveInput(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>{tx.enableLicense}</span>
                </label>

                <div>
                  <label className="block text-[11px] font-bold mb-1">{tx.expiryDateLabel}</label>
                  <input
                    type="date"
                    dir="ltr"
                    value={expiryDateInput}
                    onChange={(e) => setExpiryDateInput(e.target.value)}
                    className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                  />
                  <p className="text-[11px] text-[var(--theme-text-muted)] mt-1">
                    {tx.openNoExpiryHint}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving || checking}
                    onClick={() => void handleSave({ isActive: false })}
                    className="btn-grad-danger px-4 py-2 text-xs font-bold"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{tx.suspendBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving || checking}
                    onClick={() => void handleSave()}
                    className="btn-grad-primary px-5 py-2.5 text-xs font-extrabold ms-auto"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>{saving ? tx.saving : tx.saveBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
