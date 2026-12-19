import React, { useState } from 'react';
import { ArrowRight, KeyRound, LogIn, ShieldAlert, UserCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppLanguage, EmployeeAccount, SessionActor } from '../types/rental';
import { UI_I18N } from '../lib/uiI18n';
import { verifyPin } from '../lib/crypto';
import { formatFirestoreActionError, saveAdminPin } from '../lib/firestoreService';
import { SoundFX } from '../lib/pngExport';

interface StaffLoginViewProps {
  user: User | null;
  activeOfficeId: string;
  officeName?: string;
  managerName?: string;
  employees: EmployeeAccount[];
  hasAdminPin: boolean;
  adminPinHash: string;
  loadingAuthData: boolean;
  busyGoogle: boolean;
  lang: AppLanguage;
  onGoogleSignIn: () => void;
  onSwitchGoogle: () => void;
  onGoToMyOffice: () => void;
  onBackToPublic: () => void;
  onAuthenticated: (actor: SessionActor, updatedAdminPinHash?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function StaffLoginView({
  user,
  activeOfficeId,
  officeName,
  managerName,
  employees,
  hasAdminPin,
  adminPinHash,
  loadingAuthData,
  busyGoogle,
  lang,
  onGoogleSignIn,
  onSwitchGoogle,
  onGoToMyOffice,
  onBackToPublic,
  onAuthenticated,
  onNotify,
}: StaffLoginViewProps) {
  const t = UI_I18N[lang];
  const [selectedAccount, setSelectedAccount] = useState<string>('__ADMIN__');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const isAuthorized = Boolean(
    user && user.emailVerified && activeOfficeId && user.uid === activeOfficeId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPass = password.trim();

    if (selectedAccount === '__ADMIN__' && !hasAdminPin) {
      if (cleanPass.length < 4) {
        onNotify(
          lang === 'en'
            ? 'Manager password must be at least 4 characters.'
            : lang === 'ku'
              ? 'پەيڤا نهێنى يا رێڤەبەرى نابيت ژ 4 پيت يان ژمارەيان كێمتر بيت.'
              : 'كلمة مرور المدير يجب أن لا تقل عن 4 أحرف أو أرقام.',
          'error'
        );
        return;
      }
      if (cleanPass !== confirmPassword.trim()) {
        onNotify(
          lang === 'en'
            ? 'Passwords do not match.'
            : lang === 'ku'
              ? 'هەردو پەيڤێن نهێنى وەك ئێك نينن.'
              : 'كلمتا المرور غير متطابقتين.',
          'error'
        );
        return;
      }
      setBusy(true);
      try {
        const nextHash = await saveAdminPin(activeOfficeId, cleanPass);
        SoundFX.playSuccess();
        setPassword('');
        setConfirmPassword('');
        onAuthenticated(
          { role: 'ADMIN', name: managerName || t.loginAdminOption },
          nextHash
        );
      } catch (err) {
        onNotify(
          formatFirestoreActionError(
            err,
            lang === 'en'
              ? 'Could not save manager password'
              : lang === 'ku'
                ? 'پەيڤا نهێنى نەهاتە پاشكەفتكرن'
                : 'تعذر حفظ كلمة مرور المدير'
          ),
          'error'
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!cleanPass) {
      onNotify(
        lang === 'en'
          ? 'Please enter your password.'
          : lang === 'ku'
            ? 'ژ كەرەما خۆ پەيڤا نهێنى بنڤيسە.'
            : 'يرجى إدخال كلمة المرور.',
        'error'
      );
      return;
    }

    setBusy(true);
    try {
      if (selectedAccount === '__ADMIN__') {
        const ok = adminPinHash ? await verifyPin(adminPinHash, cleanPass) : false;
        if (!ok) {
          onNotify(
            lang === 'en'
              ? 'Incorrect General Manager password.'
              : lang === 'ku'
                ? 'پەيڤا نهێنى يا رێڤەبەرى خەلەتە.'
                : 'كلمة مرور المدير العام غير صحيحة.',
            'error'
          );
          return;
        }
        SoundFX.playSuccess();
        setPassword('');
        onAuthenticated({ role: 'ADMIN', name: managerName || t.loginAdminOption });
        return;
      }

      const emp = employees.find((item) => item.id === selectedAccount);
      if (!emp || !emp.pinHash) {
        onNotify(
          lang === 'en'
            ? 'Invalid account or password.'
            : lang === 'ku'
              ? 'هەژمار يان پەيڤا نهێنى خەلەتە.'
              : 'الحساب أو كلمة المرور غير صحيحة.',
          'error'
        );
        return;
      }
      const ok = await verifyPin(emp.pinHash, cleanPass);
      if (!ok) {
        onNotify(
          lang === 'en'
            ? 'Incorrect password for this employee.'
            : lang === 'ku'
              ? 'پەيڤا نهێنى بۆ ڤى كارمەندى خەلەتە.'
              : 'كلمة المرور غير صحيحة لهذا الموظف.',
          'error'
        );
        return;
      }
      SoundFX.playSuccess();
      setPassword('');
      onAuthenticated({ role: 'EMPLOYEE', name: emp.name, employeeId: emp.id });
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8">
        <div className="card-custom p-6 space-y-4 text-sm text-center shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-extrabold text-lg">{t.loginTitle}</h3>
            <button
              type="button"
              onClick={onBackToPublic}
              className="px-3 py-1.5 rounded-xl border border-[var(--theme-border-accent)] text-xs font-bold inline-flex items-center gap-1"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{t.publicShowcaseBtn}</span>
            </button>
          </div>
          <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
            {t.loginGoogleDesc}
          </p>
          <button
            type="button"
            disabled={busyGoogle}
            onClick={onGoogleSignIn}
            className="btn-grad-primary w-full py-3 text-sm font-extrabold min-h-[46px] disabled:opacity-60"
          >
            {busyGoogle ? t.welcomeSigningIn : t.welcomeGoogleBtn}
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8">
        <div className="card-custom p-6 space-y-4 text-sm text-center shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-extrabold text-lg">{t.loginUnauthorizedTitle}</h3>
            <button
              type="button"
              onClick={onBackToPublic}
              className="px-3 py-1.5 rounded-xl border border-[var(--theme-border-accent)] text-xs font-bold inline-flex items-center gap-1"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{t.publicShowcaseBtn}</span>
            </button>
          </div>
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <p className="text-xs text-rose-600 dark:text-rose-400 font-bold font-mono-num" dir="ltr">
            {user.email}
          </p>
          <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
            {!user.emailVerified
              ? lang === 'en'
                ? 'Please verify your Google email address first.'
                : lang === 'ku'
                  ? 'ژ كەرەما خۆ بەرى هەر تشتى ئيمێلێ خۆ يێ Google پشتڕاست بكە.'
                  : 'يرجى تأكيد البريد الإلكتروني لحساب Google أولاً.'
              : t.loginUnauthorizedDesc}
          </p>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={busyGoogle}
              onClick={onSwitchGoogle}
              className="btn-grad-primary w-full py-2.5 text-sm font-bold min-h-[44px]"
            >
              {t.loginSwitchGoogle}
            </button>
            <button
              type="button"
              disabled={busyGoogle}
              onClick={onGoToMyOffice}
              className="btn-grad-secondary w-full py-2.5 text-xs font-bold min-h-[42px]"
            >
              {t.loginGoMyOffice}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-8">
      <form onSubmit={handleSubmit} className="card-custom p-6 space-y-4 text-sm shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-extrabold text-lg">{t.loginTitle}</h3>
            {officeName && (
              <p className="text-[11px] text-[var(--theme-text-muted)]">{officeName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onBackToPublic}
            className="px-3 py-1.5 rounded-xl border border-[var(--theme-border-accent)] text-xs font-bold inline-flex items-center gap-1 shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>{t.publicShowcaseBtn}</span>
          </button>
        </div>

        <div className="hotel-subtle-box px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-mono-num text-[var(--theme-text-muted)]" dir="ltr">
            {user.email}
          </span>
          <button
            type="button"
            disabled={busyGoogle}
            onClick={onSwitchGoogle}
            className="text-[var(--theme-accent-primary)] font-bold shrink-0 cursor-pointer hover:underline"
          >
            {t.loginSwitchShort}
          </button>
        </div>

        {loadingAuthData ? (
          <div className="py-6 text-center text-xs font-bold text-[var(--theme-text-muted)]">
            {lang === 'en'
              ? 'Loading accounts list...'
              : lang === 'ku'
                ? 'ليستا هەژماران دهێتە باركرن...'
                : 'جاري تحميل قائمة الحسابات...'}
          </div>
        ) : (
          <>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold mb-1">
                <UserCheck className="w-3.5 h-3.5 text-[var(--theme-accent-primary)]" />
                <span>{t.loginAccountLabel}</span>
              </label>
              <select
                value={selectedAccount}
                onChange={(e) => {
                  setSelectedAccount(e.target.value);
                  setPassword('');
                  setConfirmPassword('');
                }}
                className="hotel-select w-full px-3.5 text-sm font-bold"
              >
                <option value="__ADMIN__">
                  {managerName ? `${t.loginAdminOption} (${managerName})` : t.loginAdminOption}
                </option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedAccount === '__ADMIN__' && !hasAdminPin && (
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 text-xs font-semibold leading-relaxed">
                {t.loginSetAdminPassNote}
              </div>
            )}

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold mb-1">
                <KeyRound className="w-3.5 h-3.5 text-[var(--theme-accent-primary)]" />
                <span>{t.loginPasswordLabel}</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••"
                autoFocus
                className="hotel-input w-full px-3.5 text-center text-sm font-mono-num tracking-widest"
              />
            </div>

            {selectedAccount === '__ADMIN__' && !hasAdminPin && (
              <div>
                <label className="block text-xs font-bold mb-1">{t.loginConfirmPassLabel}</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••"
                  className="hotel-input w-full px-3.5 text-center text-sm font-mono-num tracking-widest"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-grad-primary w-full py-3 text-sm font-extrabold min-h-[46px]"
            >
              <LogIn className="w-4 h-4" />
              <span>{busy ? t.loginSubmitting : t.loginSubmitBtn}</span>
            </button>
          </>
        )}
      </form>
    </div>
  );
}
