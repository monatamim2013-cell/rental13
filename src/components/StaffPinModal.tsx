import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, UserCheck, X } from 'lucide-react';
import type { AppLanguage, EmployeeAccount, SessionActor } from '../types/rental';
import { verifyPin } from '../lib/crypto';
import { saveAdminPin } from '../lib/firestoreService';
import { pickText } from '../lib/i18nViews';

interface StaffPinModalProps {
  open: boolean;
  uid: string;
  hasAdminPin: boolean;
  adminPinHash: string;
  employees: EmployeeAccount[];
  currentActor: SessionActor;
  lang?: AppLanguage;
  onUnlock: (actor: SessionActor, updatedAdminPinHash?: string) => void;
  onClose: () => void;
}

const PIN_TEXT: Record<
  AppLanguage,
  {
    adminName: string;
    errEmptyPin: string;
    errAdminPin: string;
    errEmpPin: string;
    errMinLen: string;
    errMismatch: string;
    errSave: string;
    titleSetup: string;
    titleUnlock: string;
    setupBanner: string;
    newPassLabel: string;
    newPassPh: string;
    confirmPassLabel: string;
    confirmPassPh: string;
    cancel: string;
    saving: string;
    saveEnable: string;
    currentUser: string;
    roleAdmin: string;
    roleEmp: string;
    selectAccount: string;
    pinLabel: string;
    setupFirstTimeLink: string;
    verifying: string;
    enterSwitch: string;
  }
> = {
  ar: {
    adminName: 'المدير العام',
    errEmptyPin: 'أدخل رمز PIN',
    errAdminPin: 'رمز المدير غير صحيح',
    errEmpPin: 'الرمز غير صحيح',
    errMinLen: 'الرمز 4 خانات على الأقل',
    errMismatch: 'الرمزان غير متطابقين',
    errSave: 'تعذر الحفظ',
    titleSetup: 'تعيين رمز المدير',
    titleUnlock: 'تبديل الحساب / فتح',
    setupBanner: 'عيّن رمز المدير لحماية الإعدادات والتقارير المالية.',
    newPassLabel: 'الرمز الجديد *',
    newPassPh: '4 خانات فأكثر',
    confirmPassLabel: 'تأكيد الرمز *',
    confirmPassPh: 'أعد كتابة الرمز',
    cancel: 'إلغاء',
    saving: 'جاري...',
    saveEnable: 'حفظ وتفعيل',
    currentUser: 'الحالي:',
    roleAdmin: 'مدير',
    roleEmp: 'موظف',
    selectAccount: 'الحساب',
    pinLabel: 'الرمز / PIN',
    setupFirstTimeLink: 'تعيين رمز المدير',
    verifying: 'تحقق...',
    enterSwitch: 'دخول / تبديل',
  },
  ku: {
    adminName: 'رێڤەبەرێ گشتى',
    errEmptyPin: 'كۆدێ PIN بنڤيسە',
    errAdminPin: 'كۆدێ رێڤەبەرى خەلەتە',
    errEmpPin: 'كۆد خەلەتە',
    errMinLen: 'كێمتر ژ 4 پيت/ژماران نەبيت',
    errMismatch: 'هەردو كۆد وەك ئێك نينن',
    errSave: 'نەهاتە پاراستن',
    titleSetup: 'دانانا كۆدێ رێڤەبەرى',
    titleUnlock: 'گوهۆڕينا هەژمارى',
    setupBanner: 'كۆدێ رێڤەبەرى دابنێ بۆ پاراستنا رێكخستنان.',
    newPassLabel: 'كۆدێ نوى *',
    newPassPh: '4 پيت يان زێدەتر',
    confirmPassLabel: 'دوپاتكرن *',
    confirmPassPh: 'دووبارە بنڤيسە',
    cancel: 'پاشگەزبوون',
    saving: 'تۆماردبيت...',
    saveEnable: 'پاشكەفت و چالاككرن',
    currentUser: 'نوكە:',
    roleAdmin: 'رێڤەبەر',
    roleEmp: 'كارمەند',
    selectAccount: 'هەژمار',
    pinLabel: 'كۆد / PIN',
    setupFirstTimeLink: 'دانانا كۆدێ رێڤەبەرى',
    verifying: 'پشكنين...',
    enterSwitch: 'چوونا ژوور / گوهۆڕين',
  },
  en: {
    adminName: 'General Manager',
    errEmptyPin: 'Enter password or PIN',
    errAdminPin: 'Incorrect Manager PIN',
    errEmpPin: 'Incorrect PIN',
    errMinLen: 'Minimum 4 characters',
    errMismatch: 'Passwords do not match',
    errSave: 'Save failed',
    titleSetup: 'Set Manager PIN',
    titleUnlock: 'Switch Account',
    setupBanner: 'Set a Manager PIN to protect settings and finance.',
    newPassLabel: 'New PIN *',
    newPassPh: '4+ characters',
    confirmPassLabel: 'Confirm PIN *',
    confirmPassPh: 'Re-enter PIN',
    cancel: 'Cancel',
    saving: 'Saving...',
    saveEnable: 'Save & Enable',
    currentUser: 'Current:',
    roleAdmin: 'Admin',
    roleEmp: 'Staff',
    selectAccount: 'Account',
    pinLabel: 'PIN / Password',
    setupFirstTimeLink: 'Set manager PIN',
    verifying: 'Checking...',
    enterSwitch: 'Unlock / Switch',
  },
};

export function StaffPinModal({
  open,
  uid,
  hasAdminPin,
  adminPinHash,
  employees,
  currentActor,
  lang = 'ar',
  onUnlock,
  onClose,
}: StaffPinModalProps) {
  const tx = pickText(lang, PIN_TEXT);
  const [mode, setMode] = useState<'unlock' | 'setup'>(hasAdminPin ? 'unlock' : 'setup');
  const [selectedAccount, setSelectedAccount] = useState<string>(
    currentActor.role === 'EMPLOYEE' && currentActor.employeeId
      ? currentActor.employeeId
      : '__ADMIN__'
  );
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(hasAdminPin ? 'unlock' : 'setup');
    setSelectedAccount('__ADMIN__');
    setPinInput('');
    setConfirmPinInput('');
    setErr('');
  }, [open, hasAdminPin]);

  if (!open) return null;

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = pinInput.trim();
    if (!clean) {
      setErr(tx.errEmptyPin);
      return;
    }
    setBusy(true);
    setErr('');
    try {
      if (selectedAccount === '__ADMIN__') {
        if (adminPinHash && (await verifyPin(adminPinHash, clean))) {
          setPinInput('');
          onUnlock({ role: 'ADMIN', name: tx.adminName });
          return;
        }
        setErr(tx.errAdminPin);
        return;
      }

      const emp = employees.find((item) => item.id === selectedAccount);
      if (emp?.pinHash && (await verifyPin(emp.pinHash, clean))) {
        setPinInput('');
        onUnlock({ role: 'EMPLOYEE', name: emp.name, employeeId: emp.id });
        return;
      }

      setErr(tx.errEmpPin);
    } finally {
      setBusy(false);
    }
  }

  async function handleSetupAdminPin(e: React.FormEvent) {
    e.preventDefault();
    const p1 = pinInput.trim();
    const p2 = confirmPinInput.trim();
    if (p1.length < 4) {
      setErr(tx.errMinLen);
      return;
    }
    if (p1 !== p2) {
      setErr(tx.errMismatch);
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const nextHash = await saveAdminPin(uid, p1);
      setPinInput('');
      setConfirmPinInput('');
      onUnlock({ role: 'ADMIN', name: tx.adminName }, nextHash);
    } catch (error) {
      setErr(error instanceof Error ? error.message : tx.errSave);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="card-custom max-w-md w-full overflow-hidden shadow-2xl max-h-[94dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold min-w-0">
            <ShieldCheck className="w-5 h-5 text-[var(--theme-accent-primary)] shrink-0" />
            <span className="truncate">{mode === 'setup' ? tx.titleSetup : tx.titleUnlock}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'setup' ? (
          <form onSubmit={handleSetupAdminPin} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs font-semibold leading-relaxed">
              {tx.setupBanner}
            </div>
            {err && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs font-bold text-rose-700 dark:text-rose-300">
                {err}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1">{tx.newPassLabel}</label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={tx.newPassPh}
                autoFocus
                className="hotel-input w-full px-3 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{tx.confirmPassLabel}</label>
              <input
                type="password"
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value)}
                placeholder={tx.confirmPassPh}
                className="hotel-input w-full px-3 text-sm font-mono-num"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold"
              >
                {tx.cancel}
              </button>
              <button type="submit" disabled={busy} className="btn-grad-primary px-5 py-2 text-xs">
                <KeyRound className="w-4 h-4" />
                <span>{busy ? tx.saving : tx.saveEnable}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleUnlockSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            <div className="hotel-subtle-box p-3 text-xs flex items-center justify-between gap-2">
              <span className="opacity-75">{tx.currentUser}</span>
              <span className="font-bold flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[var(--theme-accent-primary)] shrink-0" />
                <span>
                  {currentActor.name} ({currentActor.role === 'ADMIN' ? tx.roleAdmin : tx.roleEmp})
                </span>
              </span>
            </div>

            {err && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs font-bold text-rose-700 dark:text-rose-300">
                {err}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold mb-1">{tx.selectAccount}</label>
              <select
                value={selectedAccount}
                onChange={(e) => {
                  setSelectedAccount(e.target.value);
                  setPinInput('');
                  setErr('');
                }}
                className="hotel-select w-full px-3 text-sm font-bold"
              >
                <option value="__ADMIN__">{tx.adminName}</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{tx.pinLabel}</label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                autoFocus
                className="hotel-input w-full px-3 text-center text-sm font-mono-num tracking-widest"
              />
            </div>

            {!hasAdminPin && selectedAccount === '__ADMIN__' && (
              <button
                type="button"
                onClick={() => {
                  setErr('');
                  setMode('setup');
                }}
                className="text-xs font-bold text-[var(--theme-accent-primary)] hover:underline"
              >
                {tx.setupFirstTimeLink}
              </button>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold"
              >
                {tx.cancel}
              </button>
              <button type="submit" disabled={busy} className="btn-grad-primary px-5 py-2 text-xs">
                <KeyRound className="w-4 h-4" />
                <span>{busy ? tx.verifying : tx.enterSwitch}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
