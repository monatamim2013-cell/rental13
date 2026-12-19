import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Receipt, UserCheck, X } from 'lucide-react';
import type {
  AppLanguage,
  AuditLogCategory,
  Currency,
  EmployeeAccount,
  OfficeSettings,
  PaymentMethod,
  SessionActor,
  VoucherKind,
} from '../types/rental';
import { verifyPin } from '../lib/crypto';
import { createVoucherRecord, formatFirestoreActionError } from '../lib/firestoreService';
import { formatMoney, todayIsoDate } from '../lib/rentalUtils';
import { getLocalizedPaymentMethod, pickText } from '../lib/i18nViews';
import { SoundFX } from '../lib/pngExport';
import { AmountCurrencyComboInput } from './ComboSelectInput';

interface EmployeeVoucherModalProps {
  open: boolean;
  uid: string;
  office: OfficeSettings;
  employees: EmployeeAccount[];
  hasAdminPin: boolean;
  adminPinHash: string;
  actor: SessionActor;
  lang?: AppLanguage;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (
    category: AuditLogCategory,
    action: string,
    target: string,
    details: string
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
}

const VOUCHER_TEXT: Record<
  AppLanguage,
  {
    header: string;
    receiptTab: string;
    paymentTab: string;
    adminDefault: string;
    errPartyAmount: string;
    errNeedPin: string;
    errWrongPin: string;
    errSave: string;
    okCreated: (k: 'receipt' | 'payment', by: string) => string;
    createdTitle: (k: VoucherKind, no: string) => string;
    createdMeta: (party: string, money: string, by: string) => string;
    pinLabel: string;
    pinPhProtected: string;
    pinPhActor: (name: string) => string;
    voucherNoLabel: string;
    dateLabel: string;
    receiptPartyLabel: string;
    paymentPartyLabel: string;
    partyPh: string;
    amountCurLabel: string;
    methodLabel: string;
    descLabel: string;
    descPh: string;
    closeBtn: string;
    savingBtn: string;
    saveReceiptBtn: string;
    savePaymentBtn: string;
  }
> = {
  ar: {
    header: 'سند قبض / صرف',
    receiptTab: 'سند قبض',
    paymentTab: 'سند صرف',
    adminDefault: 'المدير العام',
    errPartyAmount: 'أدخل الجهة والمبلغ',
    errNeedPin: 'أدخل رمز PIN',
    errWrongPin: 'رمز PIN غير صحيح',
    errSave: 'تعذر الحفظ',
    okCreated: (k, by) => `تم إصدار ${k === 'receipt' ? 'سند قبض' : 'سند صرف'} · ${by}`,
    createdTitle: (k, no) => `تم حفظ ${k === 'receipt' ? 'القبض' : 'الصرف'} #${no}`,
    createdMeta: (party, money, by) => `${party} · ${money} · ${by}`,
    pinLabel: 'رمز الموظف (PIN) *',
    pinPhProtected: 'أدخل رمز PIN...',
    pinPhActor: (name) => `باسم: ${name}`,
    voucherNoLabel: 'رقم السند',
    dateLabel: 'التاريخ',
    receiptPartyLabel: 'استلمنا من *',
    paymentPartyLabel: 'صرفنا إلى *',
    partyPh: 'الاسم أو الجهة...',
    amountCurLabel: 'المبلغ والعملة *',
    methodLabel: 'الطريقة',
    descLabel: 'البيان',
    descPh: 'التفاصيل...',
    closeBtn: 'إغلاق',
    savingBtn: 'جاري...',
    saveReceiptBtn: 'حفظ سند القبض',
    savePaymentBtn: 'حفظ سند الصرف',
  },
  ku: {
    header: 'پسوولا وەرگرتن / دان',
    receiptTab: 'وەرگرتن',
    paymentTab: 'خەرجكرن',
    adminDefault: 'رێڤەبەرێ گشتى',
    errPartyAmount: 'لايەن و بڕى بنڤيسە',
    errNeedPin: 'كۆدێ PIN بنڤيسە',
    errWrongPin: 'كۆدێ PIN خەلەتە',
    errSave: 'نەهاتە پاراستن',
    okCreated: (k, by) => `${k === 'receipt' ? 'وەرگرتن' : 'خەرجكرن'} · ${by}`,
    createdTitle: (k, no) => `${k === 'receipt' ? 'پسوولا وەرگرتنێ' : 'پسوولا دانێ'} #${no}`,
    createdMeta: (party, money, by) => `${party} · ${money} · ${by}`,
    pinLabel: 'كۆدێ كارمەندى (PIN) *',
    pinPhProtected: 'كۆدێ PIN بنڤيسە...',
    pinPhActor: (name) => `ب ناڤێ: ${name}`,
    voucherNoLabel: 'ژمارا پسوولێ',
    dateLabel: 'بەروار',
    receiptPartyLabel: 'وەرگرتن ژ *',
    paymentPartyLabel: 'دان بۆ *',
    partyPh: 'ناڤ يان لايەن...',
    amountCurLabel: 'بڕ و دراڤ *',
    methodLabel: 'ڕێك',
    descLabel: 'ڕوونكرن',
    descPh: 'هويركارى...',
    closeBtn: 'گرتن',
    savingBtn: 'تۆماردبيت...',
    saveReceiptBtn: 'پاشكەفتكرنا وەرگرتنێ',
    savePaymentBtn: 'پاشكەفتكرنا دانێ',
  },
  en: {
    header: 'Receipt / Payment Voucher',
    receiptTab: 'Receipt',
    paymentTab: 'Payment',
    adminDefault: 'General Manager',
    errPartyAmount: 'Enter party & amount',
    errNeedPin: 'Enter your PIN',
    errWrongPin: 'Incorrect PIN',
    errSave: 'Save failed',
    okCreated: (k, by) => `${k === 'receipt' ? 'Receipt' : 'Payment'} issued · ${by}`,
    createdTitle: (k, no) => `${k === 'receipt' ? 'Receipt' : 'Payment'} #${no} saved`,
    createdMeta: (party, money, by) => `${party} · ${money} · ${by}`,
    pinLabel: 'Staff PIN *',
    pinPhProtected: 'Enter PIN...',
    pinPhActor: (name) => `By: ${name}`,
    voucherNoLabel: 'Voucher #',
    dateLabel: 'Date',
    receiptPartyLabel: 'Received From *',
    paymentPartyLabel: 'Paid To *',
    partyPh: 'Name or party...',
    amountCurLabel: 'Amount & Currency *',
    methodLabel: 'Method',
    descLabel: 'Note',
    descPh: 'Details...',
    closeBtn: 'Close',
    savingBtn: 'Saving...',
    saveReceiptBtn: 'Save Receipt',
    savePaymentBtn: 'Save Payment',
  },
};

function makeVoucherNo(): string {
  return `V-${String(Date.now()).slice(-5)}`;
}

const METHOD_KEYS: PaymentMethod[] = ['cash', 'card', 'transfer', 'wallet', 'fib', 'zaincash', 'fastpay', 'qcard'];

export function EmployeeVoucherModal({
  open,
  uid,
  office,
  employees,
  hasAdminPin,
  adminPinHash,
  actor,
  lang = 'ar',
  onRefresh,
  onRecordAudit,
  onNotify,
  onClose,
}: EmployeeVoucherModalProps) {
  const defaultCurrency: Currency = office.currency || '$';
  const pinProtectionActive = hasAdminPin || employees.some((e) => Boolean(e.pinHash));
  const tx = pickText(lang, VOUCHER_TEXT);

  const [kind, setKind] = useState<'receipt' | 'payment'>('receipt');
  const [voucherNo, setVoucherNo] = useState(makeVoucherNo);
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [voucherDate, setVoucherDate] = useState(todayIsoDate);
  const [description, setDescription] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [verifiedName, setVerifiedName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdSummary, setCreatedSummary] = useState<{
    voucherNo: string;
    kind: VoucherKind;
    partyName: string;
    amount: number;
    currency: Currency;
    recordedBy: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind('receipt');
    setVoucherNo(makeVoucherNo());
    setPartyName('');
    setAmount('');
    setCurrency(defaultCurrency);
    setMethod('cash');
    setVoucherDate(todayIsoDate());
    setDescription('');
    setPinInput('');
    setVerifiedName(null);
    setErrorMsg('');
    setCreatedSummary(null);
  }, [open, defaultCurrency]);

  const resolveSignerByPin = async (rawPin: string): Promise<string | null> => {
    const clean = rawPin.trim();
    if (!clean) return null;
    for (const emp of employees) {
      if (emp.pinHash && (await verifyPin(emp.pinHash, clean))) {
        return emp.name;
      }
    }
    if (adminPinHash && (await verifyPin(adminPinHash, clean))) {
      return office.managerName?.trim() || tx.adminDefault;
    }
    return null;
  };

  useEffect(() => {
    let active = true;
    const clean = pinInput.trim();
    if (!clean) {
      setVerifiedName(null);
      return;
    }
    void resolveSignerByPin(clean).then((matched) => {
      if (active) setVerifiedName(matched);
    });
    return () => {
      active = false;
    };
  }, [pinInput, employees, adminPinHash, office.managerName, tx.adminDefault]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const amt = Number(amount || 0);
    if (!partyName.trim() || amt <= 0) {
      setErrorMsg(tx.errPartyAmount);
      return;
    }

    let signerName = verifiedName;
    if (pinProtectionActive) {
      if (!pinInput.trim()) {
        setErrorMsg(tx.errNeedPin);
        return;
      }
      if (!signerName) {
        signerName = await resolveSignerByPin(pinInput);
      }
      if (!signerName) {
        setErrorMsg(tx.errWrongPin);
        return;
      }
    } else {
      signerName = actor.name;
    }

    setBusy(true);
    try {
      const finalNo = voucherNo.trim() || makeVoucherNo();
      await createVoucherRecord(uid, {
        voucherNo: finalNo,
        kind,
        amount: amt,
        currency,
        partyName: partyName.trim(),
        description: description.trim(),
        method,
        voucherDate: voucherDate || todayIsoDate(),
        recordedBy: signerName,
      });

      await onRecordAudit?.(
        'expense',
        kind === 'receipt' ? tx.receiptTab : tx.paymentTab,
        `${finalNo} — ${partyName.trim()}`,
        `${formatMoney(amt, currency)} · ${signerName}`
      );

      await onRefresh();
      SoundFX.playSuccess();
      onNotify(tx.okCreated(kind, signerName));

      setCreatedSummary({
        voucherNo: finalNo,
        kind,
        partyName: partyName.trim(),
        amount: amt,
        currency,
        recordedBy: signerName,
      });
      setVoucherNo(makeVoucherNo());
      setPartyName('');
      setAmount('');
      setDescription('');
      setPinInput('');
      setVerifiedName(null);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, tx.errSave));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="card-custom max-w-lg w-full overflow-hidden shadow-2xl max-h-[94dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold min-w-0">
            <Receipt className="w-5 h-5 text-[var(--theme-accent-primary)] shrink-0" />
            <span className="truncate">{tx.header}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)]">
            <button
              type="button"
              onClick={() => setKind('receipt')}
              className={`py-2 text-xs font-extrabold rounded-lg transition-colors ${
                kind === 'receipt'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
              }`}
            >
              {tx.receiptTab}
            </button>
            <button
              type="button"
              onClick={() => setKind('payment')}
              className={`py-2 text-xs font-extrabold rounded-lg transition-colors ${
                kind === 'payment'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
              }`}
            >
              {tx.paymentTab}
            </button>
          </div>

          {createdSummary && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs space-y-1">
              <div className="font-extrabold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{tx.createdTitle(createdSummary.kind, createdSummary.voucherNo)}</span>
              </div>
              <div className="font-semibold opacity-90">
                {tx.createdMeta(
                  createdSummary.partyName,
                  formatMoney(createdSummary.amount, createdSummary.currency),
                  createdSummary.recordedBy
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <div className="hotel-subtle-box p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-extrabold flex items-center gap-1.5 text-[var(--theme-heading)]">
                <KeyRound className="w-3.5 h-3.5 text-[var(--theme-accent-primary)] shrink-0" />
                <span>{tx.pinLabel}</span>
              </label>
              {verifiedName && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                  <UserCheck className="w-3 h-3" />
                  {verifiedName}
                </span>
              )}
            </div>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder={pinProtectionActive ? tx.pinPhProtected : tx.pinPhActor(actor.name)}
              required={pinProtectionActive}
              className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                {tx.voucherNoLabel}
              </label>
              <input
                type="text"
                value={voucherNo}
                onChange={(e) => setVoucherNo(e.target.value)}
                className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                {tx.dateLabel}
              </label>
              <input
                type="date"
                value={voucherDate}
                onChange={(e) => setVoucherDate(e.target.value)}
                className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
              {kind === 'receipt' ? tx.receiptPartyLabel : tx.paymentPartyLabel}
            </label>
            <input
              type="text"
              required
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder={tx.partyPh}
              className="hotel-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                {tx.amountCurLabel}
              </label>
              <AmountCurrencyComboInput
                amount={amount}
                onAmountChange={setAmount}
                currency={currency}
                onCurrencyChange={setCurrency}
                min={1}
                required
                ariaLabel={tx.amountCurLabel}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                {tx.methodLabel}
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="hotel-select w-full px-3 py-2 text-sm"
              >
                {METHOD_KEYS.map((m) => (
                  <option key={m} value={m}>
                    {getLocalizedPaymentMethod(m, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
              {tx.descLabel}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tx.descPh}
              className="hotel-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--theme-border-soft)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
            >
              {tx.closeBtn}
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`${kind === 'receipt' ? 'btn-grad-success' : 'btn-grad-primary'} px-5 py-2 text-xs disabled:opacity-60`}
            >
              {busy ? tx.savingBtn : kind === 'receipt' ? tx.saveReceiptBtn : tx.savePaymentBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
