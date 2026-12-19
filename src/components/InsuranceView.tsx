import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CarFront,
  CheckCircle2,
  Clock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  AuditLogCategory,
  Contract,
  Currency,
  InsuranceRecord,
  OfficeSettings,
  PaymentMethod,
  SessionActor,
  Vehicle,
} from '../types/rental';
import {
  formatDayDate,
  formatMoney,
  getInsuranceCountdownLabel,
  getTodayISO,
} from '../lib/dateUtils';
import {
  deliverInsuranceDeposit,
  formatFirestoreActionError,
  settleHeldDeposit,
} from '../lib/firestoreService';
import { getLocalizedPaymentMethod, PAYMENT_METHOD_I18N, pickText } from '../lib/i18nViews';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { ConfirmDialog, SectionBackButton } from './ShellComponents';

const INSURANCE_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'تسليم كامل مبلغ التأمين دون استقطاع',
    'تم خصم قيمة مخالفة مرورية',
    'خصم تكاليف تنظيف / أضرار',
  ],
  ku: [
    'رادەستکرنا تەماما پارێ تەئمینێ بێ بڕین',
    'بهایێ غەراما هاتوچۆ هاتە بڕین',
    'بڕینا تێچوویێن شویشتن / زیانان',
  ],
  en: [
    'Full deposit refunded without deduction',
    'Traffic fine amount deducted',
    'Cleaning / damage charges deducted',
  ],
};

const INSURANCE_TEXT: Record<
  AppLanguage,
  {
    pendingKpi: string;
    dueKpi: string;
    returnedKpi: string;
    transferredKpi: string;
    tabPending: string;
    tabReturned: string;
    tabTransferred: string;
    tabAll: string;
    searchPh: string;
    thContract: string;
    thVehicle: string;
    thLessee: string;
    thReturnDate: string;
    thReviewDate: string;
    thStatus: string;
    thDeposit: string;
    thAction: string;
    empty: string;
    deliveredPrefix: string;
    transferredTo: string;
    deliveredAmount: string;
    deliverBtn: string;
    ended: string;
    modalTitlePrefix: string;
    depositedLabel: string;
    receiverLabel: string;
    amountCurrencyLabel: string;
    deliveryDateLabel: string;
    notesLabel: string;
    managerApprovalPh: string;
    cancel: string;
    saving: string;
    confirmDeliver: string;
    errReceiver: string;
    errAmount: string;
    currencyNotePrefix: string;
    deliveredToastPrefix: string;
    deliverErr: string;
  }
> = {
  ar: {
    pendingKpi: 'تأمينات معلقة',
    dueKpi: 'مستحقة التسليم',
    returnedKpi: 'تم تسليمها',
    transferredKpi: 'مرحّلة',
    tabPending: 'معلقة',
    tabReturned: 'مسلّمة',
    tabTransferred: 'مرحّلة',
    tabAll: 'الكل',
    searchPh: 'بحث...',
    thContract: 'العقد',
    thVehicle: 'المركبة',
    thLessee: 'المستأجر',
    thReturnDate: 'العودة',
    thReviewDate: 'المراجعة (20ي)',
    thStatus: 'الحالة',
    thDeposit: 'التأمين',
    thAction: 'إجراء',
    empty: 'لا توجد سجلات.',
    deliveredPrefix: 'سُلّم',
    transferredTo: 'رُحّل للعقد',
    deliveredAmount: 'المسلّم:',
    deliverBtn: 'تسليم',
    ended: 'منتهي',
    modalTitlePrefix: 'تسليم التأمين — عقد',
    depositedLabel: 'المودع:',
    receiverLabel: 'المستلم *',
    amountCurrencyLabel: 'المبلغ والعملة',
    deliveryDateLabel: 'التاريخ',
    notesLabel: 'ملاحظات (اختياري)',
    managerApprovalPh: 'بموافقة المدير:',
    cancel: 'إلغاء',
    saving: 'حفظ...',
    confirmDeliver: 'تأكيد التسليم',
    errReceiver: 'أدخل اسم المستلم',
    errAmount: 'أدخل مبلغاً صحيحاً',
    currencyNotePrefix: 'العملة:',
    deliveredToastPrefix: 'تم التسليم — عقد',
    deliverErr: 'تعذر التسليم',
  },
  ku: {
    pendingKpi: 'تەئمينێن هەلاویستی',
    dueKpi: 'بۆ رادەستکرنێ',
    returnedKpi: 'هاتینە دان',
    transferredKpi: 'ڤەگوهاستی',
    tabPending: 'هەلاویستی',
    tabReturned: 'هاتە دان',
    tabTransferred: 'ڤەگوهاستی',
    tabAll: 'هەمی',
    searchPh: 'لێگەڕیان...',
    thContract: 'گرێبەست',
    thVehicle: 'تورمبێل',
    thLessee: 'کرێگر',
    thReturnDate: 'زڤڕاندن',
    thReviewDate: 'پێداچوون (20ڕ)',
    thStatus: 'رەوش',
    thDeposit: 'تەئمین',
    thAction: 'كار',
    empty: 'چ تۆمار نینن.',
    deliveredPrefix: 'هاتە دان',
    transferredTo: 'بۆ گرێبەستا',
    deliveredAmount: 'رادەستکری:',
    deliverBtn: 'رادەستکرن',
    ended: 'تەمام',
    modalTitlePrefix: 'رادەستکرنا تەئمینێ —',
    depositedLabel: 'پارێ دانای:',
    receiverLabel: 'وەرگر *',
    amountCurrencyLabel: 'بڕ و دراڤ',
    deliveryDateLabel: 'رێکەوت',
    notesLabel: 'تێبینی (ئیختیاری)',
    managerApprovalPh: 'ب ڕەزامەندیا رێڤەبەرى:',
    cancel: 'پاشگەزبوون',
    saving: 'پاراستن...',
    confirmDeliver: 'پشتڕاستکرن',
    errReceiver: 'ناڤێ وەرگری بنڤیسە',
    errAmount: 'بڕەکێ دروست بنڤیسە',
    currencyNotePrefix: 'دراڤ:',
    deliveredToastPrefix: 'تەئمین هاتە دان —',
    deliverErr: 'نەهاتە تۆمارکرن',
  },
  en: {
    pendingKpi: 'Pending',
    dueKpi: 'Due Now',
    returnedKpi: 'Refunded',
    transferredKpi: 'Carried',
    tabPending: 'Pending',
    tabReturned: 'Refunded',
    tabTransferred: 'Carried',
    tabAll: 'All',
    searchPh: 'Search...',
    thContract: '#',
    thVehicle: 'Vehicle',
    thLessee: 'Lessee',
    thReturnDate: 'Returned',
    thReviewDate: 'Review (20d)',
    thStatus: 'Status',
    thDeposit: 'Deposit',
    thAction: 'Action',
    empty: 'No records.',
    deliveredPrefix: 'Refunded',
    transferredTo: 'Carried to #',
    deliveredAmount: 'Paid:',
    deliverBtn: 'Refund',
    ended: 'Done',
    modalTitlePrefix: 'Refund Deposit #',
    depositedLabel: 'Held:',
    receiverLabel: 'Received By *',
    amountCurrencyLabel: 'Amount & Currency',
    deliveryDateLabel: 'Date',
    notesLabel: 'Notes (Optional)',
    managerApprovalPh: 'Approved by:',
    cancel: 'Cancel',
    saving: 'Saving...',
    confirmDeliver: 'Confirm Refund',
    errReceiver: 'Enter receiver name',
    errAmount: 'Enter valid amount',
    currencyNotePrefix: 'Currency:',
    deliveredToastPrefix: 'Refunded deposit #',
    deliverErr: 'Refund failed',
  },
};

const SETTLE_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'تسوية وإرجاع كامل بعد انتهاء مدة المراجعة',
    'استقطاع قيمة مخالفة مرورية',
    'استقطاع تكاليف تنظيف أو أضرار',
  ],
  ku: [
    'حیسابكرن و ڤەگەڕاندنا تەمام پشتى ب دووماهي هاتنا ماوێ پێداچوونێ',
    'بڕينا بهايێ غەراما هاتوچۆيێ',
    'بڕينا تێچوونێن پاقژكرن يان زيانان',
  ],
  en: [
    'Full settlement and refund after review period',
    'Traffic fine deduction',
    'Cleaning or damage fee deduction',
  ],
};

interface InsuranceViewProps {
  uid: string;
  settings: OfficeSettings;
  vehicles?: Vehicle[];
  records: InsuranceRecord[];
  contracts?: Contract[];
  actor?: SessionActor;
  lang?: AppLanguage;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (category: AuditLogCategory, action: string, target: string, details: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

export const InsuranceView: React.FC<InsuranceViewProps> = ({
  uid,
  settings,
  vehicles = [],
  records,
  contracts = [],
  actor,
  lang = 'ar',
  onRefresh,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}) => {
  const t = pickText(lang, INSURANCE_TEXT);
  const notePresets = pickText(lang, INSURANCE_NOTE_PRESETS_I18N);
  const settleNotePresets = pickText(lang, SETTLE_NOTE_PRESETS_I18N);
  const defaultCurrency: Currency = settings.currency || '$';

  const [sectionTab, setSectionTab] = useState<'traffic' | 'deposits'>('traffic');
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'returned' | 'transferred' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<InsuranceRecord | null>(null);

  const [receiverName, setReceiverName] = useState('');
  const [returnedAmount, setReturnedAmount] = useState('');
  const [returnedCurrency, setReturnedCurrency] = useState<Currency>(settings.currency || '$');
  const [deductionNotes, setDeductionNotes] = useState('');
  const [deliveredAt, setDeliveredAt] = useState(getTodayISO());
  const [saving, setSaving] = useState(false);

  // Contract Held Deposits settlement state (moved from FinanceView into InsuranceView)
  const [settleTarget, setSettleTarget] = useState<Contract | null>(null);
  const [deduction, setDeduction] = useState(0);
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('cash');
  const [settleNote, setSettleNote] = useState('');
  const [confirmSettleOpen, setConfirmSettleOpen] = useState(false);

  const contractVehicleIdById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of contracts) {
      if (c.id && c.vehicleId) map.set(c.id, c.vehicleId);
    }
    return map;
  }, [contracts]);

  const vehicleFilterOptions = useMemo(() => {
    const byKey = new Map<string, { value: string; label: string; regNoNorm: string; vehicleId?: string }>();
    const addEntry = (id: string | undefined, regNo: string, brand?: string, group?: string) => {
      const cleanReg = String(regNo || '').trim();
      const normReg = cleanReg.toLowerCase();
      const key = id ? `id:${id}` : `reg:${normReg}`;
      if (!key || (key === 'reg:' && !id)) return;
      if (byKey.has(key)) return;
      const titleParts = [cleanReg, [brand, group].filter(Boolean).join(' ')].filter(Boolean);
      byKey.set(key, {
        value: key,
        label: titleParts.join(' — ') || id || '—',
        regNoNorm: normReg,
        vehicleId: id,
      });
    };

    for (const v of vehicles) {
      addEntry(v.id, v.regNo, v.brand, v.group);
    }
    const existingRegNorms = new Set(Array.from(byKey.values()).map((x) => x.regNoNorm).filter(Boolean));
    for (const r of records) {
      const linkedVehId = r.contractId ? contractVehicleIdById.get(r.contractId) : undefined;
      const normReg = String(r.regNo || '').trim().toLowerCase();
      if (linkedVehId && byKey.has(`id:${linkedVehId}`)) continue;
      if (normReg && existingRegNorms.has(normReg)) continue;
      addEntry(linkedVehId, r.regNo, r.brand, r.group);
      if (normReg) existingRegNorms.add(normReg);
    }
    for (const c of contracts) {
      if (!(Number(c.insuranceAmount || 0) > 0 && c.depositStatus !== 'none' && c.status !== 'cancelled')) continue;
      const normReg = String(c.regNo || '').trim().toLowerCase();
      if (c.vehicleId && byKey.has(`id:${c.vehicleId}`)) continue;
      if (normReg && existingRegNorms.has(normReg)) continue;
      addEntry(c.vehicleId, c.regNo, c.brand, c.group);
      if (normReg) existingRegNorms.add(normReg);
    }

    return Array.from(byKey.values());
  }, [vehicles, records, contracts, contractVehicleIdById]);

  const activeVehicleOption = useMemo(
    () =>
      selectedVehicleFilter && selectedVehicleFilter !== '__all__'
        ? vehicleFilterOptions.find((opt) => opt.value === selectedVehicleFilter) || null
        : null,
    [selectedVehicleFilter, vehicleFilterOptions]
  );

  const matchesVehicle = (item: { vehicleId?: string; regNo?: string }) => {
    if (!selectedVehicleFilter) return false;
    if (selectedVehicleFilter === '__all__') return true;
    if (activeVehicleOption) {
      if (activeVehicleOption.vehicleId && item.vehicleId === activeVehicleOption.vehicleId) {
        return true;
      }
      const itemReg = String(item.regNo || '').trim().toLowerCase();
      if (activeVehicleOption.regNoNorm && itemReg === activeVehicleOption.regNoNorm) {
        return true;
      }
    }
    return false;
  };

  const vehicleScopedRecords = useMemo(
    () =>
      selectedVehicleFilter
        ? records.filter((r) =>
            matchesVehicle({
              vehicleId: r.contractId ? contractVehicleIdById.get(r.contractId) : undefined,
              regNo: r.regNo,
            })
          )
        : [],
    [records, selectedVehicleFilter, activeVehicleOption, contractVehicleIdById]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let dueOrOverdue = 0;
    let returned = 0;
    let transferred = 0;
    for (const r of vehicleScopedRecords) {
      if (r.status === 'pending') {
        pending += 1;
        const c = getInsuranceCountdownLabel(r.reviewDate, lang);
        if (c.tone === 'due' || c.tone === 'overdue') {
          dueOrOverdue += 1;
        }
      } else if (r.status === 'returned') {
        returned += 1;
      } else if (r.status === 'transferred') {
        transferred += 1;
      }
    }
    return { pending, dueOrOverdue, returned, transferred };
  }, [vehicleScopedRecords, lang]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicleScopedRecords.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.contractNo).includes(q) ||
        r.regNo.toLowerCase().includes(q) ||
        r.lesseeName.toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q)
      );
    });
  }, [vehicleScopedRecords, statusFilter, search]);

  const allDepositContracts = useMemo(
    () =>
      contracts.filter(
        (c) => Number(c.insuranceAmount || 0) > 0 && c.depositStatus !== 'none' && c.status !== 'cancelled'
      ),
    [contracts]
  );

  const depositContracts = useMemo(
    () => (selectedVehicleFilter ? allDepositContracts.filter((c) => matchesVehicle(c)) : []),
    [allDepositContracts, selectedVehicleFilter, activeVehicleOption]
  );

  const heldDepositsByCurrency = useMemo(() => {
    const map = new Map<Currency, number>();
    for (const c of depositContracts) {
      if (c.depositStatus === 'held' || (!c.depositStatus && c.status === 'active')) {
        const cur = (c.insuranceCurrency || c.currency || defaultCurrency) as Currency;
        const net = Math.max(0, Number(c.insuranceAmount || 0) - Number(c.depositDeduction || 0));
        if (net > 0) map.set(cur, (map.get(cur) || 0) + net);
      }
    }
    return Array.from(map.entries());
  }, [depositContracts, defaultCurrency]);

  const executeSettle = async () => {
    if (!settleTarget) return;
    setSaving(true);
    try {
      const nextReceiptNo = settings.nextPaymentNo || 3001;
      await settleHeldDeposit(
        uid,
        settleTarget,
        deduction,
        refundMethod,
        settleNote,
        nextReceiptNo,
        actor?.name || settings.managerName || 'Staff'
      );
      if (onRecordAudit) {
        await onRecordAudit(
          'contract',
          `تسوية تأمين عقد #${settleTarget.contractNo}`,
          settleTarget.lesseeName,
          `استقطاع: ${deduction}`
        );
      }
      await onRefresh();
      setSettleTarget(null);
      setConfirmSettleOpen(false);
      onNotify(
        pickText(lang, {
          ar: 'تمت تسوية التأمين بنجاح',
          ku: 'تەئمين ب سەركەفتيانە هاتە حیسابكرن',
          en: 'Deposit settled successfully',
        })
      );
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.deliverErr), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDeliverModal = (r: InsuranceRecord) => {
    setSelectedRecord(r);
    setReceiverName(r.lesseeName || '');
    setReturnedAmount(String(r.depositAmount));
    setReturnedCurrency(r.depositCurrency || settings.currency || '$');
    setDeductionNotes('');
    setDeliveredAt(getTodayISO());
  };

  const handleDeliverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    if (!receiverName.trim()) {
      onNotify(t.errReceiver, 'error');
      return;
    }
    const amt = Number(returnedAmount || 0);
    if (amt < 0) {
      onNotify(t.errAmount, 'error');
      return;
    }
    const currencyNote =
      returnedCurrency !== selectedRecord.depositCurrency
        ? `[${t.currencyNotePrefix} ${amt} ${returnedCurrency}]`
        : '';
    const finalNotes = [deductionNotes.trim(), currencyNote].filter(Boolean).join(' · ');
    setSaving(true);
    try {
      await deliverInsuranceDeposit(uid, selectedRecord.id, {
        receiverName: receiverName.trim(),
        deductionNotes: finalNotes,
        returnedAmount: amt,
        deliveredAt,
        returnedCurrency,
        actorName: actor?.name || settings.managerName || undefined,
      });
      onNotify(`${t.deliveredToastPrefix} #${selectedRecord.contractNo}`);
      setSelectedRecord(null);
      await onRefresh();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.deliverErr), 'error');
    } finally {
      setSaving(false);
    }
  };

  const depositLabels = pickText(lang, {
    ar: {
      trafficTab: 'تأمينات المرور (20 يوم)',
      contractDepositsTab: 'تسوية تأمينات العقود',
      heldTotal: 'إجمالي التأمينات المحتجزة',
      noDeposits: 'لا توجد تأمينات عقود مسجلة.',
      thDeduction: 'الاستقطاع',
      settleBtn: 'تسوية',
      statusHeld: 'محتجز',
      statusRefunded: 'مُرجَع',
      statusSettled: 'مسوّى',
      settleTitle: 'تسوية تأمين عقد',
      deductionLbl: 'الاستقطاع',
      outOfLbl: 'من أصل',
      refundToCustomerLbl: 'المبلغ المُرجَع للعميل:',
      refundMethodLbl: 'طريقة الإرجاع',
      noteLbl: 'ملاحظة',
      notePlaceholder: 'ملاحظة التسوية...',
      settleSubmitBtn: 'تسوية التأمين',
      confirmSettleTitle: 'تأكيد تسوية التأمين',
      confirmSettleBtn: 'تأكيد التسوية',
    },
    ku: {
      trafficTab: 'تەئمينێن هاتوچۆ (20 ڕۆژ)',
      contractDepositsTab: 'حیسابكرنا تەئمينێن گرێبەستان',
      heldTotal: 'كۆما تەئمينێن گرتى',
      noDeposits: 'چ تەئمينێن گرێبەستان نينن.',
      thDeduction: 'بڕين',
      settleBtn: 'حیسابكرن',
      statusHeld: 'گرتى',
      statusRefunded: 'ڤەگەڕاندى',
      statusSettled: 'حیسابكرى',
      settleTitle: 'حیسابا تەئمينا گرێبەستێ',
      deductionLbl: 'بڕين',
      outOfLbl: 'ژ كۆمێ',
      refundToCustomerLbl: 'بڕێ زڤڕاندنێ بۆ كرێگرى:',
      refundMethodLbl: 'ڕێكا زڤڕاندنێ',
      noteLbl: 'تێبينى',
      notePlaceholder: 'تێبينييا حیسابێ...',
      settleSubmitBtn: 'حیسابكرن',
      confirmSettleTitle: 'پشتڕاستكرنا حیسابێ',
      confirmSettleBtn: 'پشتڕاستكرن',
    },
    en: {
      trafficTab: 'Traffic Deposits (20d)',
      contractDepositsTab: 'Contract Deposit Settlement',
      heldTotal: 'Total Held Deposits',
      noDeposits: 'No contract deposits found.',
      thDeduction: 'Deduction',
      settleBtn: 'Settle',
      statusHeld: 'Held',
      statusRefunded: 'Refunded',
      statusSettled: 'Settled',
      settleTitle: 'Settle Contract Deposit',
      deductionLbl: 'Deduction',
      outOfLbl: 'of',
      refundToCustomerLbl: 'Refund to Customer:',
      refundMethodLbl: 'Refund Method',
      noteLbl: 'Note',
      notePlaceholder: 'Settlement note...',
      settleSubmitBtn: 'Settle Deposit',
      confirmSettleTitle: 'Confirm Deposit Settlement',
      confirmSettleBtn: 'Confirm',
    },
  });

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--theme-heading)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--theme-accent-primary)]" />
            <span>
              {lang === 'en' ? 'Insurance & Deposits' : lang === 'ku' ? 'تەئمين و سەپارتە' : 'التأمينات'}
            </span>
          </h2>
          {onBackToDashboard && <SectionBackButton lang={lang} onClick={onBackToDashboard} />}
        </div>

      {
        /* Vehicle selector bar */
      }
      <div className="card-custom p-3.5 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-bold text-[var(--theme-heading)] mb-1.5 flex items-center gap-1.5">
              <CarFront className="w-4 h-4 text-[var(--theme-accent-primary)]" />
              <span>
                {pickText(lang, {
                  ar: 'اختر المركبة لعرض التأمينات',
                  ku: 'تورمبێلێ هەلبژێرە بۆ پیشاندانا تەئمينان',
                  en: 'Select a vehicle to view deposits',
                })}
              </span>
            </label>
            <select
              value={selectedVehicleFilter}
              onChange={(e) => setSelectedVehicleFilter(e.target.value)}
              className="hotel-select w-full px-3 text-xs font-semibold"
            >
              <option value="">
                {pickText(lang, {
                  ar: '— اختر سيارة أو عرض الكل —',
                  ku: '— تورمبێلێ هەلبژێرە يان هەمى —',
                  en: '— Select vehicle or show all —',
                })}
              </option>
              <option value="__all__">
                {pickText(lang, {
                  ar: 'عرض جميع السيارات (الكل)',
                  ku: 'پیشاندانا هەمى تورمبێلان (هەمى)',
                  en: 'Show All Vehicles (All)',
                })}
              </option>
              {vehicleFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setSelectedVehicleFilter('__all__')}
              className={`h-[40px] px-4 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center transition-colors ${
                selectedVehicleFilter === '__all__'
                  ? 'btn-grad-primary'
                  : 'bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] text-[var(--theme-heading)] hover:border-[var(--theme-accent-primary)]'
              }`}
            >
              {t.tabAll}
            </button>
            <button
              type="button"
              disabled={!selectedVehicleFilter}
              onClick={() => setSelectedVehicleFilter('')}
              className="h-[40px] px-4 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] text-[var(--theme-text-muted)] hover:text-[var(--theme-heading)] disabled:opacity-40"
            >
              {pickText(lang, { ar: 'مسح', ku: 'پاقژکرن', en: 'Clear' })}
            </button>
          </div>
        </div>
      </div>
      </div>

      {!selectedVehicleFilter ? (
        <div className="card-custom p-10 sm:p-14 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)] flex items-center justify-center mx-auto">
            <CarFront className="w-6 h-6" />
          </div>
          <div className="font-display text-base font-extrabold text-[var(--theme-heading)]">
            {pickText(lang, {
              ar: 'يرجى اختيار سيارة لعرض التأمينات',
              ku: 'تکایە تورمبێلەکێ هەلبژێرە بۆ پیشاندانا تەئمينان',
              en: 'Please select a vehicle to view deposits',
            })}
          </div>
          <p className="text-xs text-[var(--theme-text-muted)] max-w-md mx-auto">
            {pickText(lang, {
              ar: 'يمكنك اختيار سيارة محددة من القائمة أعلاه للوصول السريع لتأميناتها، أو الضغط على زر "عرض الكل".',
              ku: 'دشێى تورمبێلەکا دیارکری ژ لیستا سەرڤە هەلبژێرى، یان کلیک ل سەر "هەمی" بکەى بۆ دیتنا هەمیان.',
              en: 'Pick a specific vehicle above for quick access to its deposits, or click "All" to view everything.',
            })}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setSelectedVehicleFilter('__all__')}
              className="btn-grad-primary px-5 py-2.5 text-xs"
            >
              {pickText(lang, {
                ar: 'عرض جميع التأمينات',
                ku: 'پیشاندانا هەمى تەئمينان',
                en: 'Show All Deposits',
              })}
            </button>
          </div>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--app-surface-muted)] rounded-xl border border-[var(--theme-border-soft)] w-full sm:w-fit max-w-full">
          <button
            type="button"
            onClick={() => setSectionTab('traffic')}
            className={`px-3 sm:px-3.5 min-h-[38px] text-xs font-bold rounded-lg whitespace-nowrap inline-flex items-center justify-center transition-colors ${
              sectionTab === 'traffic'
                ? 'bg-[var(--app-surface)] shadow-sm text-[var(--theme-heading)]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {depositLabels.trafficTab} ({vehicleScopedRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('deposits')}
            className={`px-3 sm:px-3.5 min-h-[38px] text-xs font-bold rounded-lg whitespace-nowrap inline-flex items-center justify-center transition-colors ${
              sectionTab === 'deposits'
                ? 'bg-[var(--app-surface)] shadow-sm text-[var(--theme-heading)]'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            {depositLabels.contractDepositsTab} ({depositContracts.length})
          </button>
        </div>

      {sectionTab === 'traffic' && (
        <>
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="card-custom p-3.5 sm:p-4">
          <div className="text-xs font-medium text-[var(--theme-text-muted)]">{t.pendingKpi}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num">{counts.pending}</div>
        </div>
        <div className="card-custom p-3.5 sm:p-4">
          <div className="text-xs font-medium text-[var(--theme-text-muted)]">{t.dueKpi}</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono-num">{counts.dueOrOverdue}</div>
        </div>
        <div className="card-custom p-3.5 sm:p-4">
          <div className="text-xs font-medium text-[var(--theme-text-muted)]">{t.returnedKpi}</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-num">{counts.returned}</div>
        </div>
        <div className="card-custom p-3.5 sm:p-4">
          <div className="text-xs font-medium text-[var(--theme-text-muted)]">{t.transferredKpi}</div>
          <div className="mt-1.5 text-2xl font-bold text-[var(--theme-text-main)] font-mono-num">{counts.transferred}</div>
        </div>
      </div>

      {/* Records Table */}
      <div className="card-custom overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[var(--theme-border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl w-full sm:w-auto">
            {(
              [
                { id: 'pending', label: `${t.tabPending} (${counts.pending})` },
                { id: 'returned', label: `${t.tabReturned} (${counts.returned})` },
                { id: 'transferred', label: `${t.tabTransferred} (${counts.transferred})` },
                { id: 'all', label: `${t.tabAll} (${vehicleScopedRecords.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 min-h-[36px] text-xs font-bold rounded-lg transition-colors inline-flex items-center justify-center whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                    : 'text-[var(--theme-text-muted)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 opacity-50 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPh}
              className="hotel-input w-full ps-9 pe-3 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[var(--theme-surface-light)] text-[var(--theme-text-muted)] border-b border-[var(--theme-border-soft)]">
              <tr>
                <th className="px-4 py-3 font-semibold">{t.thContract}</th>
                <th className="px-4 py-3 font-semibold">{t.thVehicle}</th>
                <th className="px-4 py-3 font-semibold">{t.thLessee}</th>
                <th className="px-4 py-3 font-semibold">{t.thReturnDate}</th>
                <th className="px-4 py-3 font-semibold">{t.thReviewDate}</th>
                <th className="px-4 py-3 font-semibold">{t.thStatus}</th>
                <th className="px-4 py-3 font-semibold">{t.thDeposit}</th>
                <th className="px-4 py-3 font-semibold">{t.thAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-border-soft)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[var(--theme-text-muted)]">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const countdown = getInsuranceCountdownLabel(r.reviewDate, lang);
                  return (
                    <tr key={r.id} className="hover:bg-[var(--theme-surface-light)]">
                      <td className="px-4 py-3 font-mono-num font-bold">#{r.contractNo}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{r.regNo}</div>
                        <div className="text-[var(--theme-text-muted)]">
                          {r.brand} {r.group || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{r.lesseeName}</div>
                        {r.phone && <div className="text-[var(--theme-text-muted)] font-mono-num">{r.phone}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono-num">{formatDayDate(r.returnDate, lang)}</td>
                      <td className="px-4 py-3 font-mono-num">{formatDayDate(r.reviewDate, lang)}</td>
                      <td className="px-4 py-3">
                        {r.status === 'pending' && (
                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold ${
                              countdown.tone === 'overdue'
                                ? 'text-rose-600 dark:text-rose-400'
                                : countdown.tone === 'due'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-teal-600 dark:text-teal-400'
                            }`}
                          >
                            {countdown.tone === 'overdue' ? (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {countdown.label}
                          </span>
                        )}
                        {r.status === 'returned' && (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t.deliveredPrefix} ({r.receiverName})
                            </span>
                            {r.deductionNotes && (
                              <div className="text-[11px] text-[var(--theme-text-muted)]">{r.deductionNotes}</div>
                            )}
                          </div>
                        )}
                        {r.status === 'transferred' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text-muted)]">
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            {t.transferredTo} #{r.transferredToContractNo}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-num">
                        <div className="font-bold">
                          {formatMoney(r.depositAmount, r.depositCurrency)}
                        </div>
                        {r.status === 'returned' && r.returnedAmount !== undefined && (
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                            {t.deliveredAmount} {formatMoney(r.returnedAmount, r.depositCurrency)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {r.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() => openDeliverModal(r)}
                            className="btn-grad-teal px-3 py-1.5 text-[11px] whitespace-nowrap"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {t.deliverBtn}
                          </button>
                        ) : (
                          <span className="text-[var(--theme-text-muted)] font-mono-num">
                            {r.deliveredAt ? formatDayDate(r.deliveredAt, lang) : t.ended}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      </>
      )}

      {sectionTab === 'deposits' && (
        <div className="space-y-4">
          <div className="card-custom p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm opacity-75 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[var(--theme-accent-primary)]" />
              <span>{depositLabels.heldTotal}</span>
            </div>
            <div className="font-mono-num text-lg sm:text-xl font-extrabold">
              {heldDepositsByCurrency.length > 0
                ? heldDepositsByCurrency.map(([cur, val]) => formatMoney(val, cur)).join(' · ')
                : formatMoney(0, defaultCurrency)}
            </div>
          </div>

          {depositContracts.length === 0 ? (
            <div className="card-custom p-12 text-center space-y-2">
              <ShieldCheck className="w-10 h-10 opacity-40 mx-auto" />
              <div className="font-semibold">{depositLabels.noDeposits}</div>
            </div>
          ) : (
            <div className="card-custom overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs opacity-75">
                    <tr>
                      <th className="py-3.5 px-4">{t.thContract}</th>
                      <th className="py-3.5 px-4">{t.thLessee}</th>
                      <th className="py-3.5 px-4">{t.thDeposit}</th>
                      <th className="py-3.5 px-4">{depositLabels.thDeduction}</th>
                      <th className="py-3.5 px-4">{t.thStatus}</th>
                      <th className="py-3.5 px-4">{t.thAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {depositContracts.map((c) => {
                      const depCurrency = (c.insuranceCurrency || c.currency || defaultCurrency) as Currency;
                      const depAmt = Number(c.insuranceAmount || 0);
                      const depDed = Number(c.depositDeduction || 0);
                      const isHeld = c.depositStatus === 'held' || (!c.depositStatus && c.status === 'active');
                      return (
                        <tr key={c.id} className="hover:bg-[var(--theme-surface-light)]/60">
                          <td className="py-3.5 px-4 font-mono-num font-semibold">
                            #{c.contractNo} ({c.regNo})
                          </td>
                          <td className="py-3.5 px-4">{c.lesseeName}</td>
                          <td className="py-3.5 px-4 font-mono-num font-bold">
                            {formatMoney(depAmt, depCurrency)}
                          </td>
                          <td className="py-3.5 px-4 font-mono-num">
                            {depDed > 0 ? formatMoney(depDed, depCurrency) : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-bold">
                            {isHeld
                              ? depositLabels.statusHeld
                              : c.depositStatus === 'refunded'
                                ? depositLabels.statusRefunded
                                : depositLabels.statusSettled}
                          </td>
                          <td className="py-3.5 px-4">
                            {isHeld ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSettleTarget(c);
                                  setDeduction(depDed);
                                  setSettleNote('');
                                }}
                                className="btn-grad-primary px-3 py-1.5 text-xs"
                              >
                                {depositLabels.settleBtn}
                              </button>
                            ) : (
                              <span className="text-xs opacity-60">
                                {c.depositRefundedAt ? formatDayDate(c.depositRefundedAt, lang) : t.ended}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* Settle Contract Deposit Modal */}
      {settleTarget && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          onClick={() => setSettleTarget(null)}
        >
          <div
            className="card-custom max-w-md w-full p-4 sm:p-6 space-y-4 shadow-2xl max-h-[94dvh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-3">
              <h3 className="font-display text-lg font-extrabold">
                {depositLabels.settleTitle} #{settleTarget.contractNo}
              </h3>
              <button type="button" onClick={() => setSettleTarget(null)} className="p-1 opacity-70 hover:opacity-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConfirmSettleOpen(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold mb-1">
                  {depositLabels.deductionLbl} ({depositLabels.outOfLbl}{' '}
                  {formatMoney(
                    Number(settleTarget.insuranceAmount || 0),
                    settleTarget.insuranceCurrency || settleTarget.currency || defaultCurrency
                  )}
                  )
                </label>
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={deduction || ''}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => setDeduction(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className="hotel-input flex-1 min-w-0 px-3 py-2 text-sm font-mono-num font-semibold"
                  />
                  <span className="px-3 py-2 rounded-[11px] bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] text-xs font-extrabold shrink-0">
                    {settleTarget.insuranceCurrency || settleTarget.currency || defaultCurrency}
                  </span>
                </div>
              </div>
              <div className="hotel-subtle-box p-3 text-xs flex justify-between">
                <span>{depositLabels.refundToCustomerLbl}</span>
                <strong className="font-mono-num text-emerald-600">
                  {formatMoney(
                    Math.max(0, Number(settleTarget.insuranceAmount || 0) - deduction),
                    settleTarget.insuranceCurrency || settleTarget.currency || defaultCurrency
                  )}
                </strong>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{depositLabels.refundMethodLbl}</label>
                <select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)}
                  className="hotel-select w-full px-3.5 py-2 text-sm"
                >
                  {(Object.keys(PAYMENT_METHOD_I18N.ar) as PaymentMethod[]).map((k) => (
                    <option key={k} value={k}>
                      {getLocalizedPaymentMethod(k, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{depositLabels.noteLbl}</label>
                <ComboSelectInput
                  value={settleNote}
                  onChange={setSettleNote}
                  options={settleNotePresets}
                  placeholder={depositLabels.notePlaceholder}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSettleTarget(null)} className="btn-grad-cancel px-4 py-2 text-xs">
                  {t.cancel}
                </button>
                <button type="submit" className="btn-grad-success px-5 py-2 text-xs">
                  {depositLabels.settleSubmitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSettleOpen}
        lang={lang}
        title={depositLabels.confirmSettleTitle}
        description={
          settleTarget
            ? lang === 'en'
              ? `Deposit for contract #${settleTarget.contractNo} will be settled with deduction ${deduction} and the remaining amount refunded.`
              : lang === 'ku'
                ? `تەئمينا گرێبەستا #${settleTarget.contractNo} دێ ب بڕينا ${deduction} هێتە حیسابكرن و پارێ مايى دێ هێتە ڤەگەڕاندن.`
                : `سيتم تسوية تأمين عقد #${settleTarget.contractNo} مع استقطاع ${deduction} وإصدار سند إرجاع بالمبلغ المتبقي.`
            : ''
        }
        confirmLabel={depositLabels.confirmSettleBtn}
        tone="primary"
        busy={saving}
        onConfirm={() => void executeSettle()}
        onCancel={() => setConfirmSettleOpen(false)}
      />

      {/* Deliver Insurance Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleDeliverSubmit}
            className="card-custom max-w-md w-full p-4 sm:p-5 space-y-4 shadow-xl max-h-[94dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--theme-border-soft)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--theme-heading)]">
                  {t.modalTitlePrefix} #{selectedRecord.contractNo}
                </h3>
                <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                  {selectedRecord.lesseeName} · {selectedRecord.regNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="hotel-subtle-box p-3 flex items-center justify-between text-xs">
              <span className="text-[var(--theme-text-muted)]">{t.depositedLabel}</span>
              <span className="font-bold text-sm font-mono-num">
                {formatMoney(selectedRecord.depositAmount, selectedRecord.depositCurrency)}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.receiverLabel}</label>
                <input
                  required
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="hotel-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                    {t.amountCurrencyLabel}
                  </label>
                  <AmountCurrencyComboInput
                    amount={returnedAmount}
                    onAmountChange={setReturnedAmount}
                    currency={returnedCurrency}
                    onCurrencyChange={setReturnedCurrency}
                    ariaLabel={t.amountCurrencyLabel}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.deliveryDateLabel}</label>
                  <input
                    type="date"
                    value={deliveredAt}
                    onChange={(e) => setDeliveredAt(e.target.value)}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.notesLabel}
                </label>
                <ComboSelectInput
                  value={deductionNotes}
                  onChange={setDeductionNotes}
                  options={notePresets}
                  placeholder={`${t.managerApprovalPh} ${settings.managerName || '—'}`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 text-xs font-semibold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-grad-success px-5 py-2 text-xs disabled:opacity-60"
              >
                {saving ? t.saving : t.confirmDeliver}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
