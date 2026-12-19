import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Siren,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  Contract,
  Currency,
  OfficeSettings,
  TrafficFine,
  Vehicle,
} from '../types/rental';
import { formatDayDate } from '../lib/dateUtils';
import {
  buildWhatsappDirectUrl,
  formatDateTimeDisplay,
  formatMoney,
  getVehicleDisplayTitle,
} from '../lib/rentalUtils';
import { getLangDir, LANGUAGE_OPTIONS } from '../lib/uiI18n';

export interface FineNoticeData {
  fineNo: string;
  vehicleLabel: string;
  vehicleCode: string;
  plateNumber: string;
  violationDate: string;
  violationTime: string;
  amount: number;
  currency: Currency;
  location: string;
  reason: string;
  notes: string;
  customerName: string;
  customerPhone: string;
  contractId?: string;
  contractNo?: number;
}

interface FineNoticeModalProps {
  open: boolean;
  office: OfficeSettings;
  fine: FineNoticeData | TrafficFine;
  contract: Contract | null;
  vehicle: Vehicle | null;
  defaultLang?: AppLanguage;
  onClose: () => void;
}

interface FineDocStrings {
  modalTitle: string;
  docTitle: string;
  receiptNo: string;
  fineDate: string;
  fineTime: string;
  fineAmount: string;
  location: string;
  violationType: string;
  notes: string;
  vehicle: string;
  plateCode: string;
  lesseeName: string;
  contractNo: string;
  handoverAt: string;
  agreedReturn: string;
  actualReturn: string;
  stillActive: string;
  legalNote: string;
  messageLabel: string;
  copyBtn: string;
  copiedBtn: string;
  whatsappBtn: string;
  copiedTip: string;
}

const FINE_I18N: Record<AppLanguage, FineDocStrings> = {
  ar: {
    modalTitle: 'إشعار الغرامة',
    docTitle: 'إشعار مخالفة مرورية',
    receiptNo: 'رقم الغرامة',
    fineDate: 'التاريخ',
    fineTime: 'الوقت',
    fineAmount: 'المبلغ',
    location: 'الموقع',
    violationType: 'المخالفة',
    notes: 'ملاحظات',
    vehicle: 'المركبة',
    plateCode: 'اللوحة',
    lesseeName: 'المستأجر',
    contractNo: 'العقد',
    handoverAt: 'التسليم',
    agreedReturn: 'الإرجاع المقرر',
    actualReturn: 'الإرجاع الفعلي',
    stillActive: 'العقد ساري',
    legalNote: 'تم توثيق الغرامة حسب توقيت المخالفة وسجل التسليم.',
    messageLabel: 'نص الرسالة:',
    copyBtn: 'نسخ',
    copiedBtn: 'تم النسخ',
    whatsappBtn: 'واتساب',
    copiedTip: 'تم النسخ',
  },
  ku: {
    modalTitle: 'ئاگادارناما غەرامێ',
    docTitle: 'ئاگادارناما سەرپێچییا هاتوچوویێ',
    receiptNo: 'ژمارا غەرامێ',
    fineDate: 'بەروار',
    fineTime: 'دەم',
    fineAmount: 'کوژم',
    location: 'جهـ',
    violationType: 'سەرپێچی',
    notes: 'تێبینی',
    vehicle: 'ترۆمبێل',
    plateCode: 'تابلۆ',
    lesseeName: 'کرێگر',
    contractNo: 'گرێبەست',
    handoverAt: 'ڕادەستکرن',
    agreedReturn: 'زڤڕاندنا دیارکری',
    actualReturn: 'زڤڕاندنا راستی',
    stillActive: 'گرێبەست بەردەوامە',
    legalNote: 'غەرامە ل سەر بنەمایێ دەمێ سەرپێچیێ و تۆمارا ڕادەستکرنێ هاتە پشتڕاستکرن.',
    messageLabel: 'دەقێ نامەیێ:',
    copyBtn: 'کۆپی',
    copiedBtn: 'هاتە کۆپیکرن',
    whatsappBtn: 'واتساپ',
    copiedTip: 'هاتە کۆپیکرن',
  },
  en: {
    modalTitle: 'Fine Notice',
    docTitle: 'TRAFFIC FINE NOTICE',
    receiptNo: 'Fine #',
    fineDate: 'Date',
    fineTime: 'Time',
    fineAmount: 'Amount',
    location: 'Location',
    violationType: 'Violation',
    notes: 'Notes',
    vehicle: 'Vehicle',
    plateCode: 'Plate',
    lesseeName: 'Lessee',
    contractNo: 'Contract',
    handoverAt: 'Handover',
    agreedReturn: 'Agreed Return',
    actualReturn: 'Actual Return',
    stillActive: 'Active',
    legalNote: 'Documented per violation timestamp and vehicle custody log.',
    messageLabel: 'Message:',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    whatsappBtn: 'WhatsApp',
    copiedTip: 'Copied',
  },
};

function getLocalizedOfficeTitle(office: OfficeSettings, lang: AppLanguage): string {
  if (lang === 'en' && office.officeNameEn) return office.officeNameEn;
  if (lang === 'ku' && office.officeNameKu) return office.officeNameKu;
  return office.officeNameAr || 'rTm لتأجير السيارات';
}

export function FineNoticeModal({
  open,
  office,
  fine,
  contract,
  vehicle,
  defaultLang = 'ar',
  onClose,
}: FineNoticeModalProps) {
  const [docLang, setDocLang] = useState<AppLanguage>(defaultLang);
  const [copied, setCopied] = useState(false);

  const normalized = useMemo(() => {
    const isSaved = 'id' in fine;
    const customerName = isSaved
      ? fine.matchedCustomerName || contract?.lesseeName || '—'
      : fine.customerName || contract?.lesseeName || '—';
    const customerPhone = isSaved
      ? fine.matchedCustomerPhone || contract?.phone || ''
      : fine.customerPhone || contract?.phone || '';
    const contractNo = isSaved
      ? fine.matchedContractNo ?? contract?.contractNo
      : fine.contractNo ?? contract?.contractNo;
    const currency: Currency = 'IQD';

    return {
      fineNo: fine.fineNo || '—',
      vehicleLabel:
        fine.vehicleLabel ||
        (vehicle
          ? getVehicleDisplayTitle(vehicle)
          : contract
            ? `${contract.brand || ''} ${contract.group || ''} ${contract.modelYear || ''}`.trim()
            : '—'),
      vehicleCode: fine.vehicleCode || vehicle?.code || contract?.vehicleCode || '',
      plateNumber: fine.plateNumber || vehicle?.regNo || contract?.regNo || '—',
      violationDate: fine.violationDate || '—',
      violationTime: fine.violationTime || '—',
      amount: Number(fine.amount || 0),
      currency,
      location: (fine.location || '').trim(),
      reason: (fine.reason || '').trim(),
      notes: (fine.notes || '').trim(),
      customerName,
      customerPhone,
      contractNo,
    };
  }, [contract, fine, vehicle]);

  const d = FINE_I18N[docLang];
  const dir = getLangDir(docLang);
  const officeTitle = getLocalizedOfficeTitle(office, docLang);

  const generatedText = useMemo(() => {
    const lines: string[] = [
      `*${d.docTitle}*`,
      `${officeTitle}`,
      '────────────────────',
      `${d.receiptNo}: #${normalized.fineNo}`,
      `${d.lesseeName}: ${normalized.customerName}`,
    ];

    if (normalized.contractNo) {
      lines.push(`${d.contractNo}: #${normalized.contractNo}`);
    }

    lines.push(
      `${d.vehicle}: ${normalized.vehicleLabel}`,
      `${d.plateCode}: ${normalized.plateNumber}`,
      `${d.fineDate}: ${formatDayDate(normalized.violationDate, docLang)}`,
      `${d.fineTime}: ${normalized.violationTime}`,
      `${d.fineAmount}: ${formatMoney(normalized.amount, normalized.currency)}`
    );

    if (normalized.reason) lines.push(`${d.violationType}: ${normalized.reason}`);
    if (normalized.location) lines.push(`${d.location}: ${normalized.location}`);

    if (contract) {
      lines.push(
        '────────────────────',
        `${d.handoverAt}: ${formatDateTimeDisplay(contract.startDateTime, contract.startTime, docLang)}`,
        `${d.agreedReturn}: ${formatDateTimeDisplay(contract.endDateTime, contract.endTime, docLang)}`,
        `${d.actualReturn}: ${
          contract.actualReturnDateTime
            ? formatDateTimeDisplay(
                contract.actualReturnDateTime,
                contract.actualReturnTime,
                docLang
              )
            : d.stillActive
        }`
      );
    }

    if (normalized.notes) lines.push(`${d.notes}: ${normalized.notes}`);
    lines.push('────────────────────', d.legalNote);

    return lines.join('\n');
  }, [contract, d, docLang, normalized, officeTitle]);

  const [messageText, setMessageText] = useState(generatedText);

  useEffect(() => {
    setMessageText(generatedText);
    setCopied(false);
  }, [generatedText]);

  if (!open) return null;

  const whatsappUrl = normalized.customerPhone.trim()
    ? buildWhatsappDirectUrl(normalized.customerPhone, messageText)
    : `https://wa.me/?text=${encodeURIComponent(messageText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="card-custom max-w-2xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[var(--theme-border-soft)] flex flex-wrap items-center justify-between gap-3 bg-[var(--theme-surface-light)]">
          <div className="flex items-center gap-2">
            <Siren className="w-5 h-5 text-rose-600 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-extrabold">{d.modalTitle}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--theme-border-soft)] overflow-hidden bg-[var(--app-surface)]">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDocLang(opt.value)}
                  className={`px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    docLang === opt.value
                      ? 'bg-[var(--theme-accent-primary)] text-white'
                      : 'hover:bg-[var(--theme-surface-light)]'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-[var(--theme-border-soft)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {copied && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 text-emerald-700 dark:text-emerald-300 text-xs font-bold text-center">
              {d.copiedTip}
            </div>
          )}

          <div className="hotel-subtle-box p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[var(--theme-text-muted)]">{d.lesseeName}: </span>
              <strong className="text-[var(--theme-text-main)]">{normalized.customerName}</strong>
              {normalized.customerPhone && (
                <span className="ms-2 font-mono-num text-[var(--theme-text-muted)]" dir="ltr">
                  ({normalized.customerPhone})
                </span>
              )}
            </div>
            <div className="font-mono-num font-extrabold text-rose-600 dark:text-rose-400">
              {formatMoney(normalized.amount, normalized.currency)}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--theme-text-muted)] mb-1.5">
              {d.messageLabel}
            </label>
            <textarea
              dir={dir}
              rows={13}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="hotel-input w-full px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed font-medium resize-y"
            />
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-4 py-2.5 min-h-[40px] rounded-xl border border-[var(--theme-border-soft)] bg-[var(--app-surface)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[var(--theme-surface-tint)]"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? d.copiedBtn : d.copyBtn}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-grad-success px-4 py-2.5 min-h-[40px] text-xs inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{d.whatsappBtn}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
