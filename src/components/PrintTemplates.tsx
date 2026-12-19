import React from 'react';
import { Booking, Contract, OfficeSettings, PrintLanguage } from '../types/rental';
import { formatDateOnly, formatDayDate, formatMoney, getTodayISO } from '../lib/dateUtils';
import { extractTimePart, formatDateTimeDisplay } from '../lib/rentalUtils';
import { getLocalizedPaymentMethod } from '../lib/i18nViews';
import {
  BOOKING_RECEIPT_TRANSLATIONS,
  CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS,
  CONTRACT_TRANSLATIONS,
  RETURN_RECEIPT_TRANSLATIONS,
  TRILINGUAL_TERMS_HEADERS,
  translateKnownClause,
} from '../lib/printTranslations';

interface OfficeHeaderProps {
  settings: OfficeSettings;
  language?: PrintLanguage;
}

const PrintOfficeHeader: React.FC<OfficeHeaderProps> = ({
  settings,
  language = 'ar',
}) => {
  return (
    <div className="border-2 border-black grid grid-cols-12 text-center items-stretch h-full" dir="rtl">
      <div
        className={`col-span-4 border-l-2 border-black p-2 flex flex-col justify-center text-[11px] leading-snug ${
          language === 'ku' ? 'bg-slate-50/80' : ''
        }`}
      >
        <div className="font-bold text-sm">{settings.officeNameKu || settings.officeNameAr}</div>
        {settings.officeSubtitleKu && <div>{settings.officeSubtitleKu}</div>}
        {settings.officeAddressKu && <div>{settings.officeAddressKu}</div>}
        {settings.phones && <div className="font-mono-num mt-0.5" dir="ltr">{settings.phones}</div>}
      </div>
      <div
        className={`col-span-4 border-l-2 border-black p-2 flex flex-col justify-center items-center ${
          language === 'en' ? 'bg-slate-50/80' : ''
        }`}
        dir="ltr"
      >
        <div className="text-red-700 font-bold text-xl tracking-tight leading-none">
          {settings.officeNameEn || 'rTm Rent A Car'}
        </div>
        {settings.officeSubtitleEn && (
          <div className="text-red-700 font-semibold text-xs mt-1">{settings.officeSubtitleEn}</div>
        )}
        {settings.officeAddressEn && <div className="text-[11px] mt-1">{settings.officeAddressEn}</div>}
        {language === 'en' && settings.phones && (
          <div className="font-mono-num text-[11px] mt-0.5">{settings.phones}</div>
        )}
      </div>
      <div
        className={`col-span-4 p-2 flex flex-col justify-center text-[11px] leading-snug ${
          language === 'ar' ? 'bg-slate-50/80' : ''
        }`}
      >
        <div className="font-bold text-sm">{settings.officeNameAr}</div>
        {settings.officeSubtitleAr && <div>{settings.officeSubtitleAr}</div>}
        {settings.officeAddressAr && <div>{settings.officeAddressAr}</div>}
        {settings.phones && <div className="font-mono-num mt-0.5" dir="ltr">{settings.phones}</div>}
      </div>
    </div>
  );
};

const PrintHeaderWithClientPhoto: React.FC<{
  settings: OfficeSettings;
  clientPhotoUrl?: string;
  language?: PrintLanguage;
}> = ({ settings, clientPhotoUrl, language = 'ar' }) => {
  const dict = CONTRACT_TRANSLATIONS[language];
  return (
    <div className="flex items-stretch gap-2" dir="rtl">
      <div className="flex-1 min-w-0">
        <PrintOfficeHeader settings={settings} language={language} />
      </div>
      <div
        className={`w-[88px] shrink-0 border-2 border-black bg-white flex items-stretch justify-center overflow-hidden ${
          clientPhotoUrl ? 'p-0' : 'p-1'
        }`}
      >
        <div
          className={`w-full min-h-[82px] overflow-hidden flex items-center justify-center ${
            clientPhotoUrl ? 'bg-white' : 'border border-slate-700 bg-slate-50'
          }`}
        >
          {clientPhotoUrl ? (
            <img
              src={clientPhotoUrl}
              alt={dict.photoAlt}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center px-1 leading-tight">
              <div className="text-[10px] font-bold text-slate-600">{dict.photoLabel}</div>
              <div className="text-[8.5px] font-semibold text-slate-400 mt-0.5" dir="ltr">
                Photo
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrintableBookingReceipt: React.FC<{
  booking: Booking;
  settings: OfficeSettings;
  photoUrl?: string;
  language?: PrintLanguage;
}> = ({ booking, settings, photoUrl, language = 'ar' }) => {
  const t = BOOKING_RECEIPT_TRANSLATIONS[language];
  const isLtr = language === 'en';

  const rows: { label: string; val: string }[] = [
    { label: t.brand, val: booking.brand || '—' },
    { label: t.group, val: booking.group || '—' },
    { label: t.color, val: booking.color || '—' },
    { label: t.model, val: booking.modelYear || '—' },
    { label: t.regNo, val: booking.regNo || '—' },
    { label: t.days, val: String(booking.days) },
    { label: t.startDate, val: formatDayDate(booking.startDate, language) },
    { label: t.endDate, val: formatDayDate(booking.endDate, language) },
    {
      label: t.expiryDate,
      val: booking.expiryDate ? formatDayDate(booking.expiryDate, language) : '—',
    },
    { label: t.dailyRate, val: formatMoney(booking.dailyRate, booking.currency) },
    { label: t.totalAmount, val: formatMoney(booking.totalAmount, booking.currency) },
  ];

  return (
    <A4SinglePageFrame>
      <div
        className="bg-white text-black p-3 flex-1 flex flex-col justify-between text-[12px] leading-normal"
        dir={isLtr ? 'ltr' : 'rtl'}
      >
        <div>
          <PrintOfficeHeader settings={settings} language={language} />

          <div className="border-2 border-black mt-3 p-4">
            <div className="text-center mb-4">
              <div className="text-red-700 font-bold text-base">{t.title}</div>
            </div>

            <div className="flex items-center justify-between mb-6 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.receiptNo}:</span>
                <span className="border-b border-black px-8 font-mono-num font-bold">
                  {booking.bookingNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.bookingDate}:</span>
                <span className="border-b border-black px-6 font-mono-num">
                  {formatDayDate(booking.startDate, language)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-12 items-center gap-2">
                  <div className={`col-span-4 font-medium ${isLtr ? 'text-left' : 'text-right'}`}>
                    {r.label}
                  </div>
                  <div className="col-span-8 border-b border-black text-center font-semibold pb-0.5 tabular-nums">
                    {r.val}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center text-red-700 font-bold mt-4 text-xs">{t.depositTitle}</div>
            <div className="grid grid-cols-12 items-center gap-2 mt-1 text-[11px]">
              <div className={`col-span-6 font-medium ${isLtr ? 'text-left' : 'text-right'}`}>
                {t.depositReceived}
              </div>
              <div className="col-span-6 border-b border-black text-center font-bold pb-0.5">
                {booking.depositAmount || '—'}
              </div>
            </div>

            {photoUrl && (
              <div className="mt-4 flex justify-center">
                <div className="w-40 h-36 border border-slate-500 overflow-hidden">
                  <img
                    src={photoUrl}
                    alt={t.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            <div className="text-center text-red-700 font-semibold text-[11px] mt-8 leading-relaxed">
              <div>{t.note}</div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center mt-12 pt-4 text-xs">
              <div>
                <div className="font-bold">{t.lessorTitle}</div>
                <div className="mt-1">{settings.managerName}</div>
              </div>
              <div>
                <div className="font-bold">{t.applicantTitle}</div>
                <div className="mt-1">{booking.applicantName || booking.lesseeName}</div>
                {booking.phone && <div className="font-mono-num">{booking.phone}</div>}
              </div>
              <div>
                <div className="font-bold">{t.lesseeTitle}</div>
                <div className="mt-1">{booking.lesseeName}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </A4SinglePageFrame>
  );
};

const A4_SAFE_HEIGHT_PX = 1096; // ~290mm at 96dpi inside 297mm A4 with 3.5mm top+bottom margins

const A4SinglePageFrame: React.FC<{
  className?: string;
  style?: React.CSSProperties;
  fullWidthOnly?: boolean;
  children: React.ReactNode;
}> = ({ className = '', style, fullWidthOnly = false, children }) => {
  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = React.useState(1);

  React.useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;

    const recalc = () => {
      const naturalHeight = el.scrollHeight;
      if (naturalHeight > A4_SAFE_HEIGHT_PX) {
        const nextScale = Math.max(0.45, Math.min(1, (A4_SAFE_HEIGHT_PX - 4) / naturalHeight));
        setFitScale((prev) => (Math.abs(prev - nextScale) > 0.005 ? nextScale : prev));
      } else {
        setFitScale((prev) => (prev !== 1 ? 1 : prev));
      }
    };

    recalc();
    const raf = requestAnimationFrame(recalc);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(recalc);
      ro.observe(el);
    }
    window.addEventListener('beforeprint', recalc);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('beforeprint', recalc);
    };
  }, [children]);

  return (
    <div
      className={`w-[210mm] print:w-full h-[289mm] print:h-[289mm] max-h-[289mm] print:max-h-[289mm] overflow-hidden relative bg-white ${className}`}
      style={style}
    >
      <div
        ref={innerRef}
        className={`w-full flex flex-col justify-between ${fitScale < 0.995 ? '' : 'min-h-[289mm]'}`}
        style={
          fitScale < 0.995
            ? {
                transform: fullWidthOnly ? `scaleY(${fitScale})` : `scale(${fitScale})`,
                transformOrigin: 'top center',
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
};

export const PrintableRentalContract: React.FC<{
  contract: Contract;
  settings: OfficeSettings;
  clientPhotoUrl?: string;
  frontRegUrl?: string;
  backRegUrl?: string;
  includeTermsPage?: boolean;
  trilingualTerms?: boolean;
  language?: PrintLanguage;
}> = ({
  contract,
  settings,
  clientPhotoUrl,
  frontRegUrl,
  backRegUrl,
  includeTermsPage,
  trilingualTerms: _trilingualTerms,
  language = 'ar',
}) => {
  void _trilingualTerms;
  const t = CONTRACT_TRANSLATIONS[language];
  const enT = CONTRACT_TRANSLATIONS.en;
  const localT = language === 'ku' ? CONTRACT_TRANSLATIONS.ku : CONTRACT_TRANSLATIONS.ar;
  const isLtr = language === 'en';

  const renderSectionTitle = (localTitle: string, enTitle: string) => (
    <div className="px-2 py-0.5 bg-slate-100 border-b border-black text-red-700 font-bold text-[10.5px] flex items-center justify-between gap-2">
      <span>{isLtr ? enTitle : localTitle}</span>
      {!isLtr && (
        <span dir="ltr" className="text-[9.5px] font-bold text-red-700/90 text-left">
          {enTitle}
        </span>
      )}
    </div>
  );

  const renderRowCells = (
    localLabel: string,
    enLabel: string,
    val: string | number | undefined,
    forceLtrValue = false
  ) => (
    <div className="grid grid-cols-12 text-[10px] leading-tight h-full">
      {isLtr ? (
        <>
          <div
            dir="ltr"
            className="col-span-5 px-2 py-1 font-semibold bg-slate-50/80 border-r border-slate-500 text-left flex items-center"
          >
            {enLabel}
          </div>
          <div className="col-span-7 px-2 py-1 text-center font-bold tabular-nums break-words flex items-center justify-center">
            <bdi dir={forceLtrValue ? 'ltr' : 'auto'}>
              {val !== undefined && val !== '' ? String(val) : '/'}
            </bdi>
          </div>
        </>
      ) : (
        <>
          <div className="col-span-4 px-1.5 py-1 font-semibold bg-slate-50/80 border-l border-slate-500 text-right text-[9.5px] flex items-center">
            {localLabel}
          </div>
          <div className="col-span-5 px-1.5 py-1 text-center font-bold tabular-nums break-words border-l border-slate-400 flex items-center justify-center">
            <bdi dir={forceLtrValue ? 'ltr' : 'auto'}>
              {val !== undefined && val !== '' ? String(val) : '/'}
            </bdi>
          </div>
          <div
            dir="ltr"
            className="col-span-3 px-1.5 py-1 font-semibold bg-slate-50/80 text-left text-slate-700 text-[9px] flex items-center"
          >
            {enLabel}
          </div>
        </>
      )}
    </div>
  );

  const renderPairedSectionHeader = (
    leftLocal: string,
    leftEn: string,
    rightLocal: string,
    rightEn: string,
    isFirst = false
  ) => (
    <div className={`grid grid-cols-2 items-stretch ${isFirst ? '' : 'border-t border-black'}`}>
      <div className={isLtr ? 'border-r-2 border-black' : 'border-l-2 border-black'}>
        {renderSectionTitle(leftLocal, leftEn)}
      </div>
      <div>{renderSectionTitle(rightLocal, rightEn)}</div>
    </div>
  );

  const renderPairedRow = (
    left: { local: string; en: string; val: string | number | undefined; ltr?: boolean },
    right: { local: string; en: string; val: string | number | undefined; ltr?: boolean },
    isLast = false
  ) => (
    <div className={`grid grid-cols-2 items-stretch ${isLast ? '' : 'border-b border-slate-700'}`}>
      <div className={isLtr ? 'border-r-2 border-black' : 'border-l-2 border-black'}>
        {renderRowCells(left.local, left.en, left.val, left.ltr)}
      </div>
      <div>{renderRowCells(right.local, right.en, right.val, right.ltr)}</div>
    </div>
  );

  const splitTermsLines = (raw?: string) =>
    String(raw || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

  const arRawLines = React.useMemo(
    () => splitTermsLines(settings.contractTerms),
    [settings.contractTerms]
  );
  const kuRawLines = React.useMemo(
    () => splitTermsLines(settings.contractTermsKu),
    [settings.contractTermsKu]
  );
  const enRawLines = React.useMemo(
    () => splitTermsLines(settings.contractTermsEn),
    [settings.contractTermsEn]
  );

  const allTermsEmpty =
    arRawLines.length === 0 && kuRawLines.length === 0 && enRawLines.length === 0;

  const arTermLines = allTermsEmpty ? [...CONTRACT_TRANSLATIONS.ar.termsClauses] : arRawLines;
  const kuTermLines = allTermsEmpty ? [...CONTRACT_TRANSLATIONS.ku.termsClauses] : kuRawLines;
  const enTermLines = allTermsEmpty ? [...CONTRACT_TRANSLATIONS.en.termsClauses] : enRawLines;

  const termsRowCount = Math.max(arTermLines.length, kuTermLines.length, enTermLines.length);

  const termsDensityLevels = [
    { tableText: 'text-[11.5px] leading-relaxed', cellPad: 'px-2.5 py-2.5', signGap: 'mt-6 pt-4 pb-2', signHeight: 'h-16' },
    { tableText: 'text-[10.5px] leading-snug', cellPad: 'px-2 py-1.5', signGap: 'mt-5 pt-3 pb-2', signHeight: 'h-16' },
    { tableText: 'text-[9.5px] leading-tight', cellPad: 'px-1.5 py-1', signGap: 'mt-4 pt-3 pb-2', signHeight: 'h-14' },
    { tableText: 'text-[9px] leading-tight', cellPad: 'px-1.5 py-0.5', signGap: 'mt-3 pt-2.5 pb-1.5', signHeight: 'h-14' },
    { tableText: 'text-[8.5px] leading-[1.22]', cellPad: 'px-1 py-0.5', signGap: 'mt-3 pt-2 pb-1', signHeight: 'h-12' },
    { tableText: 'text-[8px] leading-[1.18]', cellPad: 'px-1 py-[2px]', signGap: 'mt-2.5 pt-2 pb-1', signHeight: 'h-11' },
    { tableText: 'text-[7.5px] leading-[1.14]', cellPad: 'px-1 py-[2px]', signGap: 'mt-2 pt-1.5 pb-1', signHeight: 'h-10' },
    { tableText: 'text-[7px] leading-[1.1]', cellPad: 'px-1 py-[1px]', signGap: 'mt-1.5 pt-1 pb-0.5', signHeight: 'h-9' },
  ] as const;

  const baseTermsDensityIdx =
    termsRowCount > 22 ? 4 : termsRowCount > 16 ? 3 : termsRowCount >= 10 ? 2 : termsRowCount > 7 ? 1 : 0;

  const [termsDensityIdx, setTermsDensityIdx] = React.useState(baseTermsDensityIdx);
  const termsHeaderRef = React.useRef<HTMLDivElement | null>(null);
  const termsTitleBarRef = React.useRef<HTMLDivElement | null>(null);
  const termsTableRef = React.useRef<HTMLTableElement | null>(null);
  const termsPledgeRef = React.useRef<HTMLDivElement | null>(null);
  const termsSignRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setTermsDensityIdx(baseTermsDensityIdx);
  }, [baseTermsDensityIdx, termsRowCount, settings.contractTerms, settings.contractTermsKu, settings.contractTermsEn]);

  React.useLayoutEffect(() => {
    if (!includeTermsPage) return;
    const naturalHeight =
      (termsHeaderRef.current?.offsetHeight || 0) +
      (termsTitleBarRef.current?.offsetHeight || 0) +
      (termsTableRef.current?.offsetHeight || 0) +
      (termsPledgeRef.current?.offsetHeight || 0) +
      (termsSignRef.current?.offsetHeight || 0) +
      48;
    if (naturalHeight > A4_SAFE_HEIGHT_PX - 12 && termsDensityIdx < termsDensityLevels.length - 1) {
      setTermsDensityIdx((idx) => Math.min(termsDensityLevels.length - 1, idx + 1));
    }
  }, [includeTermsPage, termsDensityIdx, termsDensityLevels.length, termsRowCount, language]);

  const termsDensity = termsDensityLevels[termsDensityIdx];

  const formatClauseText = (clause: string, idx: number) => {
    const alreadyNumbered = /^[\d\u0660-\u0669\u06F0-\u06F9]+[\.\-\)\:\s]/.test(clause);
    return alreadyNumbered ? clause : `${idx + 1}. ${clause}`;
  };

  const termsColOrder: PrintLanguage[] = language === 'ku' ? ['ku', 'ar', 'en'] : ['ar', 'ku', 'en'];
  const termsLinesByLang: Record<PrintLanguage, string[]> = {
    ar: arTermLines,
    ku: kuTermLines,
    en: enTermLines,
  };
  const termsTitleByLang: Record<PrintLanguage, string> = {
    ar: 'الشروط والأحكام الإضافية',
    ku: 'مەرج و ڕێکارێن زێدە',
    en: 'Additional Terms & Conditions',
  };
  const termsIntroByLang: Record<PrintLanguage, string> = {
    ar: 'اتفق المؤجر والمستأجر على جميع بنود الالتزام أدناه.',
    ku: 'کرێدەر و کرێگر ل سەر هەمی خاڵێن پابەندبوونێ یێن ل خوارێ ڕازی بوون.',
    en: 'The Lessor and the Lessee have agreed to all of the commitment terms below.',
  };
  const termsPledgeByLang: Record<PrintLanguage, string> = {
    ar: 'أنا الموقع أدناه، أقر بأنني قرأت جميع شروط الالتزام واطلعت عليها، ووقعت عليها في التاريخ المحدد.',
    ku: 'ئەز یێ ژێر واژۆکەر، پشتڕاست دکەم کو من هەمی مەرجێن پابەندبوونێ خواندینە و ئاگەهدارم پێ، و ل ڕۆژا دیاریکری واژۆیا خۆ ل سەر کرینە.',
    en: 'I, the undersigned, confirm that I have read and am aware of all the terms of commitment, and have signed them on the specified date.',
  };

  const organizerLabel =
    language === 'ku' ? 'ڕێکخەر' : language === 'en' ? 'Prepared By' : 'منظم العقد';

  const recordedOnTime = extractTimePart(contract.startDateTime, contract.startTime, '00:00:00');
  const recordedOnValue = `${formatDayDate(contract.startDateTime, language)} · ${recordedOnTime}`;
  const endDueTime = extractTimePart(contract.endDateTime, contract.endTime, '00:00:00');
  const endDueValue = `${formatDayDate(contract.endDateTime, language)} · ${endDueTime}`;

  const sortedSwaps = [...(contract.swapHistory || [])].sort((a, b) =>
    `${a.swappedAtDate} ${a.swappedAtTime}`.localeCompare(`${b.swappedAtDate} ${b.swappedAtTime}`)
  );
  const hasSwaps = sortedSwaps.length > 0;
  const custodyRows: Array<{
    key: string;
    role: string;
    vehicleLabel: string;
    plateNo: string;
    from: string;
    to: string;
    meta: string;
  }> = [];

  if (hasSwaps) {
    let cursor = recordedOnValue;
    sortedSwaps.forEach((sw, idx) => {
      const swapStamp = `${formatDayDate(sw.swappedAtDate, language)} · ${sw.swappedAtTime}`;
      const fromMetaParts: string[] = [];
      if (idx === 0 && contract.kmOut) fromMetaParts.push(`${contract.kmOut} km`);
      if (sw.odometerIn) fromMetaParts.push(`IN: ${sw.odometerIn} km`);
      custodyRows.push({
        key: `${sw.id}-from`,
        role: idx === 0 ? t.swapInitialRole : `${t.swapReplacementRole} ${idx}`,
        vehicleLabel: sw.fromVehicleLabel || sw.fromVehicleCode || '—',
        plateNo: sw.fromPlateNumber || '—',
        from: cursor,
        to: swapStamp,
        meta: fromMetaParts.join(' · ') || '—',
      });
      cursor = swapStamp;
    });
    const lastSwap = sortedSwaps[sortedSwaps.length - 1];
    const toMetaParts: string[] = [];
    if (lastSwap.odometerOut) toMetaParts.push(`OUT: ${lastSwap.odometerOut} km`);
    if (lastSwap.reason) toMetaParts.push(lastSwap.reason);
    custodyRows.push({
      key: `${lastSwap.id}-to`,
      role: `${t.swapReplacementRole} ${sortedSwaps.length}`,
      vehicleLabel:
        lastSwap.toVehicleLabel ||
        [contract.brand, contract.group, contract.modelYear].filter(Boolean).join(' ') ||
        '—',
      plateNo: lastSwap.toPlateNumber || contract.regNo || '—',
      from: cursor,
      to: endDueValue,
      meta: toMetaParts.join(' · ') || '—',
    });
  }

  const renderContractCopy = (
    localCopyLabel: string,
    enCopyLabel: string,
    isOfficeCopy: boolean
  ) => (
    <div className="p-2.5 flex-1 flex flex-col justify-between">
      <div>
        <PrintHeaderWithClientPhoto
          settings={settings}
          clientPhotoUrl={clientPhotoUrl}
          language={language}
        />

        <div className="flex items-center justify-between mt-1.5 mb-1 px-1 gap-2">
          <span className="w-28" />
          <span className="inline-block text-red-700 font-bold text-sm border-b-2 border-red-700 px-3 pb-0.5 text-center">
            {isLtr ? (
              <span dir="ltr">{enT.contractTitle}</span>
            ) : (
              <>
                <span>{localT.contractTitle}</span>
                <span className="mx-1.5 text-red-700/60">/</span>
                <span dir="ltr" className="text-xs">{enT.contractTitle}</span>
              </>
            )}
          </span>
          <div className="flex flex-col items-center gap-0.5 shrink-0">
            <span
              className={`inline-block px-2 py-0.5 rounded text-[8.5px] font-bold border leading-tight ${
                isOfficeCopy
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-red-700 bg-red-50 text-red-700'
              }`}
            >
              {isLtr ? enCopyLabel : `${localCopyLabel} / ${enCopyLabel}`}
            </span>
            {hasSwaps && (
              <span className="inline-block px-2.5 py-0.5 rounded text-[8.5px] font-extrabold border border-amber-700 bg-amber-50 text-amber-800 leading-tight">
                {isLtr
                  ? enT.replacementBadgeLabel
                  : `${localT.replacementBadgeLabel} / ${enT.replacementBadgeLabel}`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] font-semibold my-1.5 px-1">
          <div className="flex items-center gap-2">
            <span>
              {isLtr ? (
                enT.contractNo
              ) : (
                <>
                  {localT.contractNo} <span dir="ltr" className="text-slate-600 text-[10px]">/ {enT.contractNo}</span>
                </>
              )}
              :
            </span>
            <span className="border-b border-black px-5 font-mono-num font-bold text-sm" dir="ltr">
              {contract.contractNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>
              {isLtr ? (
                enT.recordedOn
              ) : (
                <>
                  {localT.recordedOn} <span dir="ltr" className="text-slate-600 text-[10px]">/ {enT.recordedOn}</span>
                </>
              )}
              :
            </span>
            <span className="border-b border-black px-3 font-mono-num text-[10.5px]" dir="auto">
              {recordedOnValue}
            </span>
          </div>
        </div>

        {/* Main 2-column bilingual contract grid — paired rows keep all sections perfectly aligned */}
        <div className="border-2 border-black">
          {renderPairedSectionHeader(
            localT.vehicleInfo,
            enT.vehicleInfo,
            localT.lesseeInfo,
            enT.lesseeInfo,
            true
          )}
          {renderPairedRow(
            { local: localT.regNo, en: enT.regNo, val: contract.regNo, ltr: true },
            { local: localT.name, en: enT.name, val: contract.lesseeName }
          )}
          {renderPairedRow(
            { local: localT.brand, en: enT.brand, val: contract.brand },
            { local: localT.nationality, en: enT.nationality, val: contract.nationality }
          )}
          {renderPairedRow(
            { local: localT.group, en: enT.group, val: contract.group },
            { local: localT.idType, en: enT.idType, val: contract.idType }
          )}
          {renderPairedRow(
            { local: localT.color, en: enT.color, val: contract.color },
            { local: localT.idNo, en: enT.idNo, val: contract.idNo, ltr: true }
          )}
          {renderPairedRow(
            { local: localT.modelYear, en: enT.modelYear, val: contract.modelYear, ltr: true },
            {
              local: localT.issueDate,
              en: enT.issueDate,
              val: contract.idIssueDate ? formatDateOnly(contract.idIssueDate) : '/',
            }
          )}
          {renderPairedRow(
            { local: localT.chassisNo, en: enT.chassisNo, val: contract.chassisNo, ltr: true },
            {
              local: localT.expireDate,
              en: enT.expireDate,
              val: contract.idExpireDate ? formatDateOnly(contract.idExpireDate) : '/',
            }
          )}
          {renderPairedRow(
            { local: localT.vehicleValue, en: enT.vehicleValue, val: contract.vehicleValue, ltr: true },
            { local: localT.address, en: enT.address, val: contract.address }
          )}
          {renderPairedRow(
            {
              local: contract.rentalMode === 'hours' ? localT.timeOut : localT.dateOut,
              en: contract.rentalMode === 'hours' ? enT.timeOut : enT.dateOut,
              val:
                contract.rentalMode === 'hours'
                  ? formatDateTimeDisplay(contract.startDateTime, contract.startTime, language)
                  : formatDayDate(contract.startDateTime, language),
            },
            { local: localT.phone, en: enT.phone, val: contract.phone, ltr: true }
          )}
          {renderPairedRow(
            {
              local: contract.rentalMode === 'hours' ? localT.timeDue : localT.dateDue,
              en: contract.rentalMode === 'hours' ? enT.timeDue : enT.dateDue,
              val:
                contract.rentalMode === 'hours'
                  ? formatDateTimeDisplay(contract.endDateTime, contract.endTime, language)
                  : formatDayDate(contract.endDateTime, language),
            },
            { local: localT.altPhone, en: enT.altPhone, val: contract.altPhone, ltr: true },
            true
          )}

          {renderPairedSectionHeader(
            localT.vehicleCondition,
            enT.vehicleCondition,
            localT.licenseInfo,
            enT.licenseInfo
          )}
          {renderPairedRow(
            { local: localT.currentKm, en: enT.currentKm, val: contract.kmOut, ltr: true },
            { local: localT.licenseNoShort, en: enT.licenseNoShort, val: contract.licenseNo, ltr: true }
          )}
          {renderPairedRow(
            { local: localT.extraKm, en: enT.extraKm, val: contract.kmExtra, ltr: true },
            {
              local: localT.issueDate,
              en: enT.issueDate,
              val: contract.licenseIssueDate
                ? formatDateOnly(contract.licenseIssueDate)
                : '/',
            }
          )}
          {renderPairedRow(
            { local: localT.fuel, en: enT.fuel, val: contract.fuelOut },
            {
              local: localT.expireDate,
              en: enT.expireDate,
              val: contract.licenseExpireDate
                ? formatDateOnly(contract.licenseExpireDate)
                : '/',
            },
            true
          )}

          {renderPairedSectionHeader(
            localT.rentAndInsurance,
            enT.rentAndInsurance,
            localT.extraDriverInfo,
            enT.extraDriverInfo
          )}
          {renderPairedRow(
            {
              local: contract.rentalMode === 'hours' ? localT.hourlyRent : localT.dailyRent,
              en: contract.rentalMode === 'hours' ? enT.hourlyRent : enT.dailyRent,
              val: formatMoney(contract.unitRate, contract.currency),
              ltr: true,
            },
            { local: localT.name, en: enT.name, val: contract.extraDriverName }
          )}
          {renderPairedRow(
            {
              local: localT.totalAmount,
              en: enT.totalAmount,
              val: formatMoney(contract.totalAmount, contract.currency),
              ltr: true,
            },
            {
              local: localT.licenseNo,
              en: enT.licenseNo,
              val: contract.extraDriverLicenseNo,
              ltr: true,
            }
          )}
          {renderPairedRow(
            {
              local: localT.paidAmount,
              en: enT.paidAmount,
              val: formatMoney(contract.paidAmount, contract.currency),
              ltr: true,
            },
            {
              local: localT.issueDate,
              en: enT.issueDate,
              val: contract.extraDriverIssueDate
                ? formatDateOnly(contract.extraDriverIssueDate)
                : '/',
            }
          )}
          {renderPairedRow(
            {
              local: localT.remainingAmount,
              en: enT.remainingAmount,
              val: formatMoney(contract.remainingAmount, contract.currency),
              ltr: true,
            },
            {
              local: localT.expireDate,
              en: enT.expireDate,
              val: contract.extraDriverExpireDate
                ? formatDateOnly(contract.extraDriverExpireDate)
                : '/',
            },
            true
          )}
        </div>

        {/* Vehicle Registration Front & Back Photos — Natural ID-1 (85.6 × 53.98 mm) Card Sizing */}
        <div className="border-x-2 border-b-2 border-black grid grid-cols-2">
          <div
            className={`relative bg-white p-1.5 flex items-center justify-center ${
              isLtr ? 'border-r-2 border-black' : 'border-l-2 border-black'
            }`}
          >
            <div className="w-[85.6mm] max-w-full aspect-[85.6/53.98] flex items-center justify-center overflow-hidden bg-slate-50/70 border border-slate-200">
              {frontRegUrl ? (
                <img
                  src={frontRegUrl}
                  alt={t.regFrontAlt}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-red-600/80 font-bold text-xs px-4">
                  {t.regFrontPlaceholder}
                </div>
              )}
            </div>
          </div>
          <div className="relative bg-white p-1.5 flex items-center justify-center">
            <div className="w-[85.6mm] max-w-full aspect-[85.6/53.98] flex items-center justify-center overflow-hidden bg-slate-50/70 border border-slate-200">
              {backRegUrl ? (
                <img
                  src={backRegUrl}
                  alt={t.regBackAlt}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-slate-400 text-xs px-4">{t.regBackPlaceholder}</div>
              )}
            </div>
          </div>
        </div>

        {/* Duration & Insurance Strip */}
        <div className="border-x-2 border-b-2 border-black px-3 py-2 text-[11px]">
          <div className="grid grid-cols-12 items-center gap-2 font-bold">
            <div className="col-span-3">{t.rentedForPrefix}</div>
            <div className="col-span-2 text-center border-b border-black font-mono-num" dir="ltr">
              {contract.durationCount}
            </div>
            <div className="col-span-2">
              {contract.rentalMode === 'hours' ? t.hoursOnlyUnit : t.daysOnlyUnit}
            </div>
            <div className={`col-span-3 ${isLtr ? 'text-right' : 'text-left'}`}>
              {t.trafficInsuranceLabel}
            </div>
            <div className="col-span-2 text-center border-b border-black font-mono-num" dir="ltr">
              {contract.insuranceAmount
                ? formatMoney(contract.insuranceAmount, contract.insuranceCurrency || contract.currency)
                : contract.carriedFromContractNo
                ? `${t.carriedFromPrefix} ${contract.carriedFromContractNo}`
                : '0.00'}
            </div>
          </div>

          <div className="mt-1.5 space-y-0.5 text-[10px]">
            <div className="text-red-700 font-semibold text-center">{t.defaultInsuranceNotice}</div>
            {contract.insuranceNote && (
              <div>• {translateKnownClause(contract.insuranceNote, language)}</div>
            )}
            {contract.earlyReturnClause && (
              <div>• {translateKnownClause(contract.earlyReturnClause, language)}</div>
            )}
            {contract.contractNotes && (
              <div>
                • {t.notesPrefix}: {contract.contractNotes}
              </div>
            )}
          </div>
        </div>
        {/* Vehicle Swap & Custody Timeline — shown only when vehicle has been replaced */}
        {hasSwaps && (
          <div className="border-x-2 border-b-2 border-black text-[8.5px] leading-tight">
            <div className="bg-amber-50 border-b border-black px-2 py-1 font-extrabold text-amber-900 flex items-center justify-between gap-2">
              {isLtr ? (
                <span dir="ltr">{enT.swapHistoryTitle}</span>
              ) : (
                <>
                  <span dir="rtl">{localT.swapHistoryTitle}</span>
                  <span dir="ltr" className="text-[8px] font-bold text-amber-800/90">
                    {enT.swapHistoryTitle}
                  </span>
                </>
              )}
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-400 font-bold">
                  <th className={`px-1.5 py-1 ${isLtr ? 'text-left' : 'text-right'} border-e border-slate-300`}>
                    {t.swapColVehicle}
                  </th>
                  <th className="px-1.5 py-1 text-center border-e border-slate-300">
                    {t.swapColFrom}
                  </th>
                  <th className="px-1.5 py-1 text-center border-e border-slate-300">
                    {t.swapColTo}
                  </th>
                  <th className={`px-1.5 py-1 ${isLtr ? 'text-left' : 'text-right'}`}>
                    {t.swapColKmReason}
                  </th>
                </tr>
              </thead>
              <tbody>
                {custodyRows.map((row, idx) => (
                  <tr
                    key={row.key}
                    className={`${idx < custodyRows.length - 1 ? 'border-b border-slate-300' : ''} ${
                      idx === custodyRows.length - 1 ? 'bg-amber-50/40 font-semibold' : ''
                    }`}
                  >
                    <td className="px-1.5 py-1 border-e border-slate-300">
                      <span className="font-bold">{row.role}:</span> {row.vehicleLabel}{' '}
                      <span className="font-mono-num font-bold" dir="ltr">
                        ({row.plateNo})
                      </span>
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono-num border-e border-slate-300 whitespace-nowrap" dir="auto">
                      {row.from}
                    </td>
                    <td className="px-1.5 py-1 text-center font-mono-num border-e border-slate-300 whitespace-nowrap" dir="auto">
                      {row.to}
                    </td>
                    <td className="px-1.5 py-1 break-words">{row.meta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Signatures — spacious bottom zone inside A4 boundaries */}
      <div className={`${hasSwaps ? 'mt-3 pt-2 pb-1' : 'mt-8 pt-4 pb-2'} grid grid-cols-3 gap-5 text-center text-[11px]`}>
        <div>
          <div className="font-bold">
            {isLtr ? (
              <span dir="ltr">{enT.lessorTitle}</span>
            ) : (
              <>
                {localT.lessorTitle}{' '}
                <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                  / {enT.lessorTitle}
                </span>
              </>
            )}
          </div>
          <div className="h-12 border-b border-dashed border-slate-500 mx-4" />
          <div className="mt-1.5 font-semibold">{settings.managerName}</div>
          {contract.createdBy && (
            <div className="mt-0.5 text-[9.5px] text-slate-700">
              {organizerLabel}: <span className="font-bold">{contract.createdBy}</span>
            </div>
          )}
        </div>
        <div>
          <div className="font-bold">
            {isLtr ? (
              <span dir="ltr">{enT.lesseeTitle}</span>
            ) : (
              <>
                {localT.lesseeTitle}{' '}
                <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                  / {enT.lesseeTitle}
                </span>
              </>
            )}
          </div>
          <div className="h-12 border-b border-dashed border-slate-500 mx-4" />
          <div className="mt-1.5 font-semibold">{contract.lesseeName}</div>
          {contract.phone && (
            <div className="mt-0.5 text-[10px] font-mono-num text-slate-700" dir="ltr">
              {contract.phone}
            </div>
          )}
        </div>
        <div>
          <div className="font-bold">
            {isLtr ? (
              <span dir="ltr">{enT.guarantorTitle}</span>
            ) : (
              <>
                {localT.guarantorTitle}{' '}
                <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                  / {enT.guarantorTitle}
                </span>
              </>
            )}
          </div>
          <div className="h-12 border-b border-dashed border-slate-500 mx-4" />
          <div className="mt-1.5 font-semibold">{contract.guarantorName || '/'}</div>
          {contract.guarantorPhone && (
            <div className="mt-0.5 text-[10px] font-mono-num text-slate-700" dir="ltr">
              {contract.guarantorPhone}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white text-black w-[210mm] print:w-full mx-auto" dir={isLtr ? 'ltr' : 'rtl'}>
      {/* Copy 1: Office Copy — Fixed A4 Sheet */}
      <A4SinglePageFrame className="print-page-break-after">
        {renderContractCopy(localT.officeCopyLabel, enT.officeCopyLabel, true)}
      </A4SinglePageFrame>

      <div className="print-screen-divider my-4 border-t-2 border-dashed border-slate-300" />

      {/* Copy 2: Customer Copy — Fixed A4 Sheet */}
      <A4SinglePageFrame className={includeTermsPage ? 'print-page-break-after' : undefined}>
        {renderContractCopy(localT.customerCopyLabel, enT.customerCopyLabel, false)}
      </A4SinglePageFrame>

      {/* Optional Additional Terms Sheet — Identical Full A4 Sheet to Contract Copies */}
      {includeTermsPage && (
        <>
          <div className="print-screen-divider my-4 border-t-2 border-dashed border-slate-300" />
          <A4SinglePageFrame>
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <div ref={termsHeaderRef}>
                <PrintHeaderWithClientPhoto
                  settings={settings}
                  clientPhotoUrl={clientPhotoUrl}
                  language={language}
                />
              </div>

              <div className="border-2 border-black mt-2 flex-1 flex flex-col justify-between overflow-hidden">
                <div
                  ref={termsTitleBarRef}
                  className="flex items-center justify-between border-b border-black bg-slate-50 px-2.5 py-1.5 gap-2 shrink-0"
                >
                  <span className="font-mono-num text-[11px] font-bold shrink-0">
                    {t.contractNo}: #{contract.contractNo}
                  </span>
                  <h3 className="text-center font-bold text-[10px] text-red-700 leading-snug">
                    {termsColOrder.map((colLang) => termsTitleByLang[colLang]).join(' | ')}
                  </h3>
                  <span className="font-mono-num text-[11px] font-bold shrink-0" dir="ltr">
                    {contract.regNo}
                  </span>
                </div>

                <div className="relative flex-1 flex flex-col">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 grid grid-cols-3"
                    dir="rtl"
                  >
                    <div className="border-l border-black" />
                    <div className="border-l border-black" />
                    <div />
                  </div>
                  <table
                    ref={termsTableRef}
                    className={`relative z-[1] w-full table-fixed border-collapse border-b border-black ${termsDensity.tableText}`}
                    dir="rtl"
                  >
                    <thead>
                      <tr className="bg-slate-100 border-b-2 border-black">
                        {termsColOrder.map((colLang, colIdx) => (
                          <th
                            key={colLang}
                            className={`w-1/3 ${termsDensity.cellPad} ${
                              colIdx < 2 ? 'border-l border-black' : ''
                            } ${colLang === 'en' ? 'text-left' : 'text-right'} font-extrabold`}
                            dir={colLang === 'en' ? 'ltr' : 'rtl'}
                          >
                            {TRILINGUAL_TERMS_HEADERS.cols[colLang]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-slate-50/80 border-b-2 border-black align-top font-semibold">
                        {termsColOrder.map((colLang, colIdx) => (
                          <td
                            key={colLang}
                            className={`${termsDensity.cellPad} ${
                              colIdx < 2 ? 'border-l border-black' : ''
                            } ${colLang === 'en' ? 'text-left' : 'text-right'}`}
                            dir={colLang === 'en' ? 'ltr' : 'rtl'}
                          >
                            {termsIntroByLang[colLang]}
                          </td>
                        ))}
                      </tr>
                      {Array.from({ length: termsRowCount }).map((_, idx) => (
                        <tr
                          key={idx}
                          className="print-clause-item border-b border-slate-300 align-top"
                        >
                          {termsColOrder.map((colLang, colIdx) => {
                            const line = termsLinesByLang[colLang][idx];
                            return (
                              <td
                                key={colLang}
                                className={`${termsDensity.cellPad} ${
                                  colIdx < 2 ? 'border-l border-black' : ''
                                } ${colLang === 'en' ? 'text-left' : 'text-right'} break-words`}
                                dir={colLang === 'en' ? 'ltr' : 'rtl'}
                              >
                                {line ? formatClauseText(line, idx) : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div
                  ref={termsPledgeRef}
                  className={`grid grid-cols-3 border-t-2 border-black bg-slate-50/80 font-semibold shrink-0 ${termsDensity.tableText}`}
                  dir="rtl"
                >
                  {termsColOrder.map((colLang, colIdx) => (
                    <div
                      key={colLang}
                      className={`${termsDensity.cellPad} ${
                        colIdx < 2 ? 'border-l border-black' : ''
                      } ${colLang === 'en' ? 'text-left' : 'text-right'}`}
                      dir={colLang === 'en' ? 'ltr' : 'rtl'}
                    >
                      {termsPledgeByLang[colLang]}
                    </div>
                  ))}
                </div>
              </div>

              {/* Spacious Signatures Zone — No Addresses, Mobile Phones Preserved */}
              <div
                ref={termsSignRef}
                className={`print-clause-item grid grid-cols-3 gap-5 text-center text-[11px] shrink-0 ${termsDensity.signGap}`}
              >
                <div>
                  <div className="font-bold">
                    {isLtr ? (
                      <span dir="ltr">{enT.lessorTitle}</span>
                    ) : (
                      <>
                        {localT.lessorTitle}{' '}
                        <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                          / {enT.lessorTitle}
                        </span>
                      </>
                    )}
                  </div>
                  <div className={`${termsDensity.signHeight} border-b border-dashed border-slate-500 mx-4`} />
                  <div className="mt-1.5 font-semibold">{settings.managerName}</div>
                  {contract.createdBy && (
                    <div className="mt-0.5 text-[9.5px] text-slate-700">
                      {organizerLabel}: <span className="font-bold">{contract.createdBy}</span>
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-bold">
                    {isLtr ? (
                      <span dir="ltr">{enT.lesseeTitle}</span>
                    ) : (
                      <>
                        {localT.lesseeTitle}{' '}
                        <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                          / {enT.lesseeTitle}
                        </span>
                      </>
                    )}
                  </div>
                  <div className={`${termsDensity.signHeight} border-b border-dashed border-slate-500 mx-4`} />
                  <div className="mt-1.5 font-semibold">{contract.lesseeName || '/'}</div>
                  {contract.phone && (
                    <div className="mt-0.5 text-[10px] font-mono-num text-slate-700" dir="ltr">
                      {contract.phone}
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-bold">
                    {isLtr ? (
                      <span dir="ltr">{enT.guarantorTitle}</span>
                    ) : (
                      <>
                        {localT.guarantorTitle}{' '}
                        <span dir="ltr" className="text-[9.5px] text-slate-600 font-semibold">
                          / {enT.guarantorTitle}
                        </span>
                      </>
                    )}
                  </div>
                  <div className={`${termsDensity.signHeight} border-b border-dashed border-slate-500 mx-4`} />
                  <div className="mt-1.5 font-semibold">{contract.guarantorName || '/'}</div>
                  {contract.guarantorPhone && (
                    <div className="mt-0.5 text-[10px] font-mono-num text-slate-700" dir="ltr">
                      {contract.guarantorPhone}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </A4SinglePageFrame>
        </>
      )}
    </div>
  );
};

export const PrintableReturnReceipt: React.FC<{
  contract: Contract;
  settings: OfficeSettings;
  reviewDate: string;
  language?: PrintLanguage;
}> = ({ contract, settings, reviewDate, language = 'ar' }) => {
  const t = RETURN_RECEIPT_TRANSLATIONS[language];
  const isLtr = language === 'en';
  const officeName =
    language === 'ku'
      ? settings.officeNameKu || settings.officeNameAr
      : language === 'en'
      ? settings.officeNameEn || settings.officeNameAr
      : settings.officeNameAr;

  const rows: { label: string; val: string }[] = [
    { label: t.brand, val: contract.brand || '—' },
    { label: t.group, val: contract.group || '—' },
    { label: t.color, val: contract.color || '—' },
    { label: t.model, val: contract.modelYear || '—' },
    { label: t.regNo, val: contract.regNo },
    { label: t.exitDate, val: formatDayDate(contract.startDateTime, language) },
    {
      label: t.actualReturn,
      val: contract.actualReturnDateTime
        ? formatDateTimeDisplay(contract.actualReturnDateTime, contract.actualReturnTime, language)
        : '—',
    },
  ];

  return (
    <A4SinglePageFrame>
      <div
        className="bg-white text-black p-3 flex-1 flex flex-col justify-between text-[12px] leading-normal"
        dir={isLtr ? 'ltr' : 'rtl'}
      >
        <div>
          <PrintOfficeHeader settings={settings} language={language} />

          <div className="border-2 border-black mt-3 p-4">
            <div className="text-center mb-3">
              <div className="text-red-700 font-bold text-base">{t.title}</div>
              <p className="text-[11px] font-semibold mt-2">{t.intro(officeName)}</p>
            </div>

            <div className="flex items-center justify-between my-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.contractNo}:</span>
                <span className="border-b border-black px-6 font-mono-num font-bold">
                  {contract.contractNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.returnDate}:</span>
                <span className="border-b border-black px-5 font-mono-num">
                  {contract.actualReturnDateTime
                    ? formatDayDate(contract.actualReturnDateTime, language)
                    : '—'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-12 items-center gap-2">
                  <div className={`col-span-5 font-medium ${isLtr ? 'text-left' : 'text-right'}`}>
                    {r.label}
                  </div>
                  <div className="col-span-7 border-b border-black text-center font-semibold pb-0.5 tabular-nums">
                    {r.val}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-4 mb-2">
              <div className="text-red-700 font-bold text-sm">{t.insuranceTitle}</div>
            </div>

            <div className="text-center text-xs space-y-1.5">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span>{t.depositPrefix}</span>
                <span className="border-b border-black px-6 font-mono-num font-bold">
                  {formatMoney(contract.insuranceAmount, contract.insuranceCurrency || contract.currency)}
                </span>
                <span>{t.depositSuffix}</span>
              </div>
              <div className="font-medium text-[11px]">{t.depositNote}</div>
            </div>

            <div className="mt-4">
              <div className="text-center text-red-700 font-semibold text-xs mb-1">
                {t.damageReportTitle}
              </div>
              <div className="border-2 border-red-600 min-h-[42px] p-2 text-center text-xs font-medium">
                {contract.damageReport || t.noDamages}
              </div>
            </div>

            <div className="text-center text-[11px] mt-4 space-y-2">
              <div>{t.claimNote}</div>
              <div className="flex items-center justify-center gap-3 font-semibold">
                <span>{t.reviewDateLabel}</span>
                <span className="border-b border-black px-6 font-mono-num">
                  {formatDayDate(reviewDate, language)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-12 items-center gap-4 mt-5">
              <div className="col-span-5 text-center text-xs">
                <div className="font-semibold">{t.receiverName}</div>
                <div className="mt-1 font-bold">{contract.receiverName || settings.managerName}</div>
              </div>
              <div className="col-span-7 border-2 border-black min-h-[70px] p-2 flex flex-col items-center justify-center text-xs">
                <div className="text-slate-500 mb-1">{t.finesLabel}</div>
                <div className="font-mono-num font-bold text-sm">{contract.finesAmount || '—'}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center mt-10 pt-4 text-xs">
              <div>
                <div className="font-bold">{t.lessorTitle}</div>
                <div className="mt-1">{settings.managerName}</div>
              </div>
              <div>
                <div className="font-bold">{t.lesseeTitle}</div>
                <div className="mt-1">{contract.lesseeName}</div>
              </div>
              <div>
                <div className="font-bold">{t.guarantorTitle}</div>
                <div className="mt-1">{contract.guarantorName || '/'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </A4SinglePageFrame>
  );
};

export const PrintableContractPaymentReceipt: React.FC<{
  contract: Contract;
  settings: OfficeSettings;
  language?: PrintLanguage;
}> = ({ contract, settings, language = 'ar' }) => {
  const localT =
    language === 'ku'
      ? CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.ku
      : CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.ar;
  const enT = CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.en;
  const isLtr = language === 'en';
  const currency = contract.currency || settings.currency || '$';
  const extraCharges = Number(contract.extraCharges || 0);
  const grandTotal = Number(contract.totalAmount || 0) + extraCharges;
  const paidAmount = Number(contract.paidAmount || 0);
  const remainingAmount = Math.max(0, Number(contract.remainingAmount ?? grandTotal - paidAmount));
  const vehicleTitle = [contract.brand, contract.group].filter(Boolean).join(' ') || '—';
  const modelColor = [contract.modelYear, contract.color].filter(Boolean).join(' / ') || '—';
  const durationUnit = isLtr
    ? contract.rentalMode === 'hours'
      ? enT.hoursUnit
      : enT.daysUnit
    : contract.rentalMode === 'hours'
      ? localT.hoursUnit
      : localT.daysUnit;
  const startLabel =
    contract.rentalMode === 'hours'
      ? formatDateTimeDisplay(contract.startDateTime, contract.startTime, language)
      : formatDayDate(contract.startDateTime, language);
  const endLabel =
    contract.rentalMode === 'hours'
      ? formatDateTimeDisplay(contract.endDateTime, contract.endTime, language)
      : formatDayDate(contract.endDateTime, language);
  const paymentMethodValue = contract.paymentMethod
    ? getLocalizedPaymentMethod(contract.paymentMethod, language)
    : '';

  const renderOpposingHeader = (localTitle: string, enTitle: string) =>
    isLtr ? (
      <div
        className="bg-slate-100 border-b border-t border-black px-3 py-1.5 font-extrabold text-[11px] text-left"
        dir="ltr"
      >
        {enTitle}
      </div>
    ) : (
      <div
        className="bg-slate-100 border-b border-t border-black px-3 py-1.5 font-extrabold text-[11px] flex items-center justify-between gap-4"
        dir="rtl"
      >
        <span className="text-right" dir="rtl">
          {localTitle}
        </span>
        <span className="text-left" dir="ltr">
          {enTitle}
        </span>
      </div>
    );

  const renderOpposingRow = (
    localLabel: string,
    enLabel: string,
    value: React.ReactNode,
    opts?: {
      rowClass?: string;
      valueClass?: string;
      valueDir?: 'auto' | 'ltr' | 'rtl';
      noBorder?: boolean;
    }
  ) => {
    if (isLtr) {
      return (
        <div
          className={`flex items-center justify-between gap-4 px-3 py-2 text-[11.5px] ${
            opts?.noBorder ? '' : 'border-b border-slate-300'
          } ${opts?.rowClass || ''}`}
          dir="ltr"
        >
          <span className="text-left font-semibold text-slate-700 whitespace-nowrap shrink-0">
            {enLabel}
          </span>
          <span
            className={`text-right font-semibold min-w-0 break-words ${opts?.valueClass || ''}`}
            dir={opts?.valueDir || 'auto'}
          >
            {value}
          </span>
        </div>
      );
    }
    return (
      <div
        className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3 py-2 text-[11.5px] ${
          opts?.noBorder ? '' : 'border-b border-slate-300'
        } ${opts?.rowClass || ''}`}
        dir="rtl"
      >
        <span className="text-right font-semibold text-slate-800 whitespace-nowrap" dir="rtl">
          {localLabel}
        </span>
        <span
          className={`text-center font-semibold px-2 min-w-[100px] max-w-[260px] break-words ${opts?.valueClass || ''}`}
          dir={opts?.valueDir || 'auto'}
        >
          {value}
        </span>
        <span className="text-left font-semibold text-slate-700 whitespace-nowrap" dir="ltr">
          {enLabel}
        </span>
      </div>
    );
  };

  const renderSigHeader = (localTitle: string, enTitle: string) =>
    isLtr ? (
      <div className="font-bold text-[10.5px] text-center" dir="ltr">
        {enTitle}
      </div>
    ) : (
      <div
        className="flex items-center justify-between gap-2 font-bold text-[10px]"
        dir="rtl"
      >
        <span className="text-right whitespace-nowrap" dir="rtl">
          {localTitle}
        </span>
        <span className="text-left whitespace-nowrap text-slate-700" dir="ltr">
          {enTitle}
        </span>
      </div>
    );

  return (
    <A4SinglePageFrame>
      <div
        className="bg-white text-black p-4 flex-1 flex flex-col justify-between text-[12px] leading-normal"
        dir={isLtr ? 'ltr' : 'rtl'}
      >
        <div className="space-y-3">
          <PrintOfficeHeader settings={settings} language={language} />

          <div className="border-2 border-black">
            {/* Title bar — ONLY element stacked vertically (local above English) */}
            <div className="bg-slate-100 border-b-2 border-black px-4 py-3 text-center">
              {isLtr ? (
                <div className="text-red-700 font-extrabold text-base leading-snug" dir="ltr">
                  {enT.title}
                </div>
              ) : (
                <div className="space-y-0.5">
                  <div className="text-red-700 font-extrabold text-base leading-snug" dir="rtl">
                    {localT.title}
                  </div>
                  <div className="text-red-700/85 font-bold text-sm leading-snug" dir="ltr">
                    {enT.title}
                  </div>
                </div>
              )}
            </div>

            {/* Reference numbers & dates */}
            <div className="bg-slate-50/70 border-b border-black">
              {renderOpposingRow(
                `${localT.receiptNoLabel}:`,
                `${enT.receiptNoLabel}:`,
                `#${contract.contractNo}`,
                { valueClass: 'font-mono-num font-extrabold text-sm', valueDir: 'ltr' }
              )}
              {renderOpposingRow(
                `${localT.contractDateLabel}:`,
                `${enT.contractDateLabel}:`,
                formatDayDate(contract.startDateTime, language),
                { valueClass: 'font-mono-num font-bold' }
              )}
              {renderOpposingRow(
                `${localT.issueDateLabel}:`,
                `${enT.issueDateLabel}:`,
                formatDayDate(getTodayISO(), language),
                { valueClass: 'font-mono-num font-bold', noBorder: true }
              )}
            </div>

            {/* Lessee / Company details */}
            {renderOpposingHeader(localT.lesseeSectionTitle, enT.lesseeSectionTitle)}
            <div className="border-b border-black">
              {renderOpposingRow(
                `${localT.lesseeNameLabel}:`,
                `${enT.lesseeNameLabel}:`,
                contract.lesseeName || '—',
                { valueClass: 'font-bold' }
              )}
              {renderOpposingRow(
                `${localT.phoneLabel}:`,
                `${enT.phoneLabel}:`,
                contract.phone || '—',
                {
                  valueClass: 'font-mono-num font-semibold',
                  valueDir: 'ltr',
                  noBorder: !contract.idNo,
                }
              )}
              {contract.idNo &&
                renderOpposingRow(
                  `${localT.idNoLabel}:`,
                  `${enT.idNoLabel}:`,
                  contract.idNo,
                  { valueClass: 'font-mono-num font-semibold', valueDir: 'ltr', noBorder: true }
                )}
            </div>

            {/* Vehicle details */}
            {renderOpposingHeader(localT.vehicleSectionTitle, enT.vehicleSectionTitle)}
            <div className="border-b border-black">
              {renderOpposingRow(
                `${localT.vehicleTypeLabel}:`,
                `${enT.vehicleTypeLabel}:`,
                vehicleTitle,
                { valueClass: 'font-bold' }
              )}
              {renderOpposingRow(
                `${localT.regNoLabel}:`,
                `${enT.regNoLabel}:`,
                contract.regNo || '—',
                { valueClass: 'font-mono-num font-bold', valueDir: 'ltr' }
              )}
              {renderOpposingRow(
                `${localT.modelColorLabel}:`,
                `${enT.modelColorLabel}:`,
                modelColor,
                { noBorder: true }
              )}
            </div>

            {/* Rental duration */}
            {renderOpposingHeader(localT.durationSectionTitle, enT.durationSectionTitle)}
            <div className="border-b border-black">
              {renderOpposingRow(
                `${localT.durationLabel}:`,
                `${enT.durationLabel}:`,
                `${contract.durationCount} ${durationUnit}`,
                { valueClass: 'font-mono-num font-extrabold' }
              )}
              {renderOpposingRow(
                `${localT.startDateLabel}:`,
                `${enT.startDateLabel}:`,
                startLabel,
                { valueClass: 'font-mono-num font-bold' }
              )}
              {renderOpposingRow(
                `${localT.endDateLabel}:`,
                `${enT.endDateLabel}:`,
                endLabel,
                { valueClass: 'font-mono-num font-bold', noBorder: true }
              )}
            </div>

            {/* Financial details */}
            {renderOpposingHeader(localT.financialSectionTitle, enT.financialSectionTitle)}
            <div>
              {renderOpposingRow(
                `${contract.rentalMode === 'hours' ? localT.unitRateHourlyLabel : localT.unitRateDailyLabel}:`,
                `${contract.rentalMode === 'hours' ? enT.unitRateHourlyLabel : enT.unitRateDailyLabel}:`,
                formatMoney(contract.unitRate, currency),
                { valueClass: 'font-mono-num font-semibold', valueDir: 'ltr' }
              )}
              {renderOpposingRow(
                `${localT.totalAmountLabel}:`,
                `${enT.totalAmountLabel}:`,
                formatMoney(contract.totalAmount, currency),
                { valueClass: 'font-mono-num font-extrabold', valueDir: 'ltr' }
              )}
              {extraCharges > 0 &&
                renderOpposingRow(
                  `${localT.extraChargesLabel}:`,
                  `${enT.extraChargesLabel}:`,
                  formatMoney(extraCharges, currency),
                  { valueClass: 'font-mono-num font-semibold', valueDir: 'ltr' }
                )}
              {renderOpposingRow(
                `${localT.paidAmountLabel}:`,
                `${enT.paidAmountLabel}:`,
                formatMoney(paidAmount, currency),
                {
                  rowClass: 'bg-emerald-50 text-emerald-900',
                  valueClass: 'font-mono-num font-extrabold text-emerald-800 text-sm',
                  valueDir: 'ltr',
                }
              )}
              {renderOpposingRow(
                `${localT.remainingAmountLabel}:`,
                `${enT.remainingAmountLabel}:`,
                formatMoney(remainingAmount, currency),
                {
                  valueClass: `font-mono-num font-bold ${remainingAmount > 0 ? 'text-rose-700' : 'text-slate-800'}`,
                  valueDir: 'ltr',
                  noBorder:
                    Number(contract.insuranceAmount || 0) <= 0 &&
                    !paymentMethodValue &&
                    !contract.contractNotes,
                }
              )}
              {Number(contract.insuranceAmount || 0) > 0 &&
                renderOpposingRow(
                  `${localT.insuranceAmountLabel}:`,
                  `${enT.insuranceAmountLabel}:`,
                  formatMoney(contract.insuranceAmount, contract.insuranceCurrency || currency),
                  {
                    valueClass: 'font-mono-num font-semibold',
                    valueDir: 'ltr',
                    noBorder: !paymentMethodValue && !contract.contractNotes,
                  }
                )}
              {paymentMethodValue &&
                renderOpposingRow(
                  `${localT.paymentMethodLabel}:`,
                  `${enT.paymentMethodLabel}:`,
                  paymentMethodValue,
                  { noBorder: !contract.contractNotes }
                )}
              {contract.contractNotes &&
                renderOpposingRow(
                  `${localT.notesLabel}:`,
                  `${enT.notesLabel}:`,
                  contract.contractNotes,
                  { rowClass: 'bg-slate-50/60', noBorder: true }
                )}
            </div>
          </div>

          {/* Acknowledgment note — horizontal side-by-side */}
          <div className="border border-slate-400 bg-slate-50 px-3 py-2.5 text-[10.5px] font-semibold text-slate-700">
            {isLtr ? (
              <div className="text-center" dir="ltr">
                {enT.ackNote}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 items-center" dir="rtl">
                <div className="text-right" dir="rtl">
                  {localT.ackNote}
                </div>
                <div className="text-left border-r border-slate-300 pr-4" dir="ltr">
                  {enT.ackNote}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Signatures — each title horizontal on a single line */}
        <div className="mt-8 pt-3 pb-2 space-y-4">
          <div className="grid grid-cols-2 gap-12 text-center text-[11px]">
            <div>
              {renderSigHeader(
                language === 'ku' ? 'ئیمزایا وەرگری' : 'توقيع المستلم',
                'Receiver Sign.'
              )}
              <div className="h-14 border-b border-dashed border-slate-500 mx-1" />
              <div className="mt-1.5 font-semibold">{settings.managerName}</div>
            </div>
            <div>
              {renderSigHeader(
                language === 'ku' ? 'ئیمزایا کرێگری' : 'توقيع المستأجر',
                'Lessee Sign.'
              )}
              <div className="h-14 border-b border-dashed border-slate-500 mx-1" />
              <div className="mt-1.5 font-semibold">{contract.lesseeName || '/'}</div>
            </div>
          </div>

          {contract.createdBy && (
            <div className="border-t border-slate-200 pt-2">
              {renderOpposingRow(
                `${localT.preparedByLabel}:`,
                `${enT.preparedByLabel}:`,
                contract.createdBy,
                { rowClass: 'py-0.5 text-[10.5px] text-slate-600', noBorder: true }
              )}
            </div>
          )}
        </div>
      </div>
    </A4SinglePageFrame>
  );
};
