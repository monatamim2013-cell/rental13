import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  CalendarClock,
  Camera,
  CarFront,
  CheckCircle2,
  FilePlus2,
  FileText,
  History,
  Images,
  ShieldCheck,
  Siren,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  type AppLanguage,
  type AuditLogCategory,
  type Booking,
  type Contract,
  type Currency,
  type Customer,
  type OfficeSettings,
  type PaymentMethod,
  type SessionActor,
  type TrafficFine,
  type Vehicle,
  type VehicleStatus,
} from '../types/rental';
import {
  addDaysIso,
  compressImageToDataUrl,
  findVehicleConflicts,
  formatDateTimeDisplay,
  formatMoney,
  getVehicleDisplayTitle,
  getVehicleFallbackImage,
  MAX_DOCUMENT_IMAGES,
  MAX_SHOWCASE_IMAGES,
  PAYMENT_METHOD_LABELS,
  todayIsoDate,
} from '../lib/rentalUtils';
import {
  collectContractPayment,
  createBooking,
  fetchMediaDataUrl,
  fetchVehicles,
  formatFirestoreActionError,
  saveMediaItem,
  savePublicMediaItem,
  syncPublicShowcase,
  updateVehicle,
} from '../lib/firestoreService';
import {
  getLocalizedContractStatus,
  getLocalizedPaymentMethod,
  getLocalizedVehicleCategory,
  getLocalizedVehicleStatus,
  pickText,
} from '../lib/i18nViews';
import { formatDayDate } from '../lib/dateUtils';
import { getLangDir } from '../lib/uiI18n';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { WebcamModal } from './WebcamModal';

const VEHICLE_DETAIL_TEXT: Record<
  AppLanguage,
  {
    perDay: string;
    activeContractTab: (no: number) => string;
    operationTab: string;
    bookingTab: (count: number) => string;
    photosTab: (sc: number, maxSc: number, dc: number, maxDc: number) => string;
    historyTab: (c: number, f: number) => string;
    currentLessee: string;
    idLabel: string;
    swapVehicle: string;
    returnAndClose: string;
    handoverTime: string;
    scheduledReturn: string;
    totalPaid: string;
    remainingDeposit: string;
    quickCollectTitle: (cur: string) => string;
    paymentMethodLabel: string;
    collecting: string;
    collectPaymentBtn: string;
    instantStatusLabel: string;
    createContractTitle: string;
    createContractSub: string;
    checkFineBtn: string;
    issueContractBtn: string;
    quickBookingTitle: string;
    selectCustomerOpt: string;
    customerNamePh: string;
    phonePh: string;
    fromDate: string;
    toDate: string;
    durationDays: (d: number) => string;
    estimatedLabel: string;
    depositPh: string;
    bookingNotesPh: string;
    dateConflictWarn: string;
    saving: string;
    confirmBookingBtn: string;
    vehicleBookingsTitle: string;
    noBookings: string;
    noNotes: string;
    showcasePhotosTitle: (c: number, max: number) => string;
    docPhotosTitle: (c: number, max: number) => string;
    uploadPhotos: string;
    uploadDoc: string;
    cameraBtn: string;
    contractsHistoryTitle: (c: number) => string;
    noContracts: string;
    finesHistoryTitle: (c: number) => string;
    checkNewFine: string;
    noFines: string;
    officeCustody: string;
    statusUpdatedMsg: (label: string) => string;
    statusNotifyMsg: (plate: string) => string;
    statusErrMsg: string;
    paymentRecordedMsg: string;
    paymentErrMsg: string;
    enterBookingNameErr: string;
    bookingConflictErr: string;
    bookingSavedMsg: string;
    bookingErrMsg: string;
    maxDocsErr: (max: number) => string;
    docsUploadedMsg: string;
    docsErrMsg: string;
    maxShowcaseErr: (max: number) => string;
    showcaseUploadedMsg: string;
    showcaseErrMsg: string;
    photosUpdatedMsg: string;
    photosErrMsg: string;
    quickBookingNotes: string[];
  }
> = {
  ar: {
    perDay: '/يوم',
    activeContractTab: (no) => `العقد #${no}`,
    operationTab: 'التشغيل',
    bookingTab: (count) => `الحجوزات (${count})`,
    photosTab: (sc, maxSc, dc, maxDc) => `الصور (${sc}/${maxSc} · وثائق ${dc}/${maxDc})`,
    historyTab: (c, f) => `السجل (${c}/${f})`,
    currentLessee: 'المستأجر',
    idLabel: 'هوية:',
    swapVehicle: 'استبدال',
    returnAndClose: 'استلام وإغلاق',
    handoverTime: 'التسليم',
    scheduledReturn: 'الإرجاع',
    totalPaid: 'الإجمالي / المدفوع',
    remainingDeposit: 'المتبقي / التأمين',
    quickCollectTitle: (cur) => `دفعة سريعة (${cur})`,
    paymentMethodLabel: 'الطريقة',
    collecting: 'جاري...',
    collectPaymentBtn: 'قبض',
    instantStatusLabel: 'تغيير الحالة:',
    createContractTitle: 'عقد إيجار جديد',
    createContractSub: 'فتح استمارة العقد والطباعة بتعبئة تلقائية.',
    checkFineBtn: 'غرامة',
    issueContractBtn: 'إصدار عقد',
    quickBookingTitle: 'حجز سريع',
    selectCustomerOpt: '-- عميل مسجل (اختياري) --',
    customerNamePh: 'اسم العميل *',
    phonePh: 'الهاتف',
    fromDate: 'من',
    toDate: 'إلى',
    durationDays: (d) => `${d} يوم`,
    estimatedLabel: 'المقدر:',
    depositPh: 'العربون (100)',
    bookingNotesPh: 'ملاحظات...',
    dateConflictWarn: 'تعارض في التواريخ!',
    saving: 'جاري...',
    confirmBookingBtn: 'تثبيت الحجز',
    vehicleBookingsTitle: 'الحجوزات',
    noBookings: 'لا توجد حجوزات',
    noNotes: 'بدون ملاحظات',
    showcasePhotosTitle: (c, max) => `صور العرض (${c}/${max})`,
    docPhotosTitle: (c, max) => `السنوية والوثائق (${c}/${max})`,
    uploadPhotos: 'رفع صور',
    uploadDoc: 'رفع وثيقة',
    cameraBtn: 'كاميرا',
    contractsHistoryTitle: (c) => `العقود (${c})`,
    noContracts: 'لا توجد عقود',
    finesHistoryTitle: (c) => `الغرامات (${c})`,
    checkNewFine: 'فحص غرامة',
    noFines: 'لا توجد غرامات',
    officeCustody: 'حيازة المكتب',
    statusUpdatedMsg: (lbl) => `الحالة: ${lbl}`,
    statusNotifyMsg: (plate) => `تحديث ${plate}`,
    statusErrMsg: 'تعذر تغيير الحالة',
    paymentRecordedMsg: 'تم تسجيل الدفعة',
    paymentErrMsg: 'تعذر التسجيل',
    enterBookingNameErr: 'أدخل اسم العميل',
    bookingConflictErr: 'تعارض في التواريخ',
    bookingSavedMsg: 'تم الحجز',
    bookingErrMsg: 'تعذر الحجز',
    maxDocsErr: (max) => `الحد الأقصى ${max} صور`,
    docsUploadedMsg: 'تم حفظ الوثائق',
    docsErrMsg: 'تعذر رفع الوثائق',
    maxShowcaseErr: (max) => `الحد الأقصى ${max} صور`,
    showcaseUploadedMsg: 'تم رفع صور العرض',
    showcaseErrMsg: 'تعذر رفع الصور',
    photosUpdatedMsg: 'تم تحديث الصور',
    photosErrMsg: 'تعذر الحفظ',
    quickBookingNotes: [
      'استلام بالموعد',
      'المكتب الرئيسي',
      'إحضار جواز وكفيل',
    ],
  },
  ku: {
    perDay: '/ڕۆژ',
    activeContractTab: (no) => `گرێبەست #${no}`,
    operationTab: 'کارپێکرن',
    bookingTab: (count) => `حەجز (${count})`,
    photosTab: (sc, maxSc, dc, maxDc) => `وێنە (${sc}/${maxSc} · بەلگە ${dc}/${maxDc})`,
    historyTab: (c, f) => `تۆمار (${c}/${f})`,
    currentLessee: 'کرێگر',
    idLabel: 'ناسنامە:',
    swapVehicle: 'گوهۆڕین',
    returnAndClose: 'وەرگرتن و گرتن',
    handoverTime: 'ڕادەستکرن',
    scheduledReturn: 'زڤڕاندن',
    totalPaid: 'کۆم / دای',
    remainingDeposit: 'مای / تەئمین',
    quickCollectTitle: (cur) => `وەرگرتنا ب لەز (${cur})`,
    paymentMethodLabel: 'شێواز',
    collecting: 'تۆمارکرن...',
    collectPaymentBtn: 'وەرگرتن',
    instantStatusLabel: 'گوهۆڕینا ڕەوشێ:',
    createContractTitle: 'گرێبەستەکا نوى',
    createContractSub: 'ڤەکرنا فۆرما گرێبەستێ ب تۆمارا ئۆتۆماتیکی.',
    checkFineBtn: 'غەرامە',
    issueContractBtn: 'دەرخستنا گرێبەستێ',
    quickBookingTitle: 'حەجزێ ب لەز',
    selectCustomerOpt: '-- کڕیارەکێ تۆمارکری --',
    customerNamePh: 'ناڤ *',
    phonePh: 'مۆبایل',
    fromDate: 'ژ',
    toDate: 'هەتا',
    durationDays: (d) => `${d} ڕۆژ`,
    estimatedLabel: 'مەزەندەکری:',
    depositPh: 'پێشەکی (100)',
    bookingNotesPh: 'تێبینی...',
    dateConflictWarn: 'تێکچوونا بەرواران!',
    saving: 'پاشکەفتکرن...',
    confirmBookingBtn: 'تۆمارکرنا حەجزێ',
    vehicleBookingsTitle: 'حەجز',
    noBookings: 'چ حەجز نینن',
    noNotes: 'بێ تێبینی',
    showcasePhotosTitle: (c, max) => `وێنەیێن پێشاندانێ (${c}/${max})`,
    docPhotosTitle: (c, max) => `سالانە و بەلگە (${c}/${max})`,
    uploadPhotos: 'بارکرن',
    uploadDoc: 'بارکرنا بەلگێ',
    cameraBtn: 'کامێرا',
    contractsHistoryTitle: (c) => `گرێبەست (${c})`,
    noContracts: 'چ گرێبەست نینن',
    finesHistoryTitle: (c) => `غەرامە (${c})`,
    checkNewFine: 'پشکنینا غەرامێ',
    noFines: 'چ غەرامە نینن',
    officeCustody: 'دەستێ نڤێسینگەهێ',
    statusUpdatedMsg: (lbl) => `ڕەوش: ${lbl}`,
    statusNotifyMsg: (plate) => `نويکرنا ${plate}`,
    statusErrMsg: 'ڕەوش نەهاتە گوهۆڕین',
    paymentRecordedMsg: 'پارە هاتە تۆمارکرن',
    paymentErrMsg: 'تۆمار نەبوو',
    enterBookingNameErr: 'ناڤێ کڕیاری بنڤیسە',
    bookingConflictErr: 'تێکچوونا بەرواران',
    bookingSavedMsg: 'حەجز هاتە تۆمارکرن',
    bookingErrMsg: 'حەجز نەبوو',
    maxDocsErr: (max) => `زێدەترین سنوور ${max} وێنە نە`,
    docsUploadedMsg: 'بەلگە هاتنە بارکرن',
    docsErrMsg: 'بار نەبوون',
    maxShowcaseErr: (max) => `زێدەترین سنوور ${max} وێنە نە`,
    showcaseUploadedMsg: 'وێنە هاتنە بارکرن',
    showcaseErrMsg: 'بار نەبوون',
    photosUpdatedMsg: 'وێنە هاتنە نويکرن',
    photosErrMsg: 'پاشکەفت نەبوو',
    quickBookingNotes: [
      'وەرگرتن د دەمێ خۆ دا',
      'نڤێسینگەها سەرەکی',
      'پاسپۆرت و کەفیل',
    ],
  },
  en: {
    perDay: '/day',
    activeContractTab: (no) => `Contract #${no}`,
    operationTab: 'Operations',
    bookingTab: (count) => `Bookings (${count})`,
    photosTab: (sc, maxSc, dc, maxDc) => `Photos (${sc}/${maxSc} · Docs ${dc}/${maxDc})`,
    historyTab: (c, f) => `History (${c}/${f})`,
    currentLessee: 'Lessee',
    idLabel: 'ID:',
    swapVehicle: 'Swap',
    returnAndClose: 'Return & Close',
    handoverTime: 'Handover',
    scheduledReturn: 'Return',
    totalPaid: 'Total / Paid',
    remainingDeposit: 'Due / Deposit',
    quickCollectTitle: (cur) => `Quick Payment (${cur})`,
    paymentMethodLabel: 'Method',
    collecting: 'Saving...',
    collectPaymentBtn: 'Collect',
    instantStatusLabel: 'Set Status:',
    createContractTitle: 'New Rental Contract',
    createContractSub: 'Open pre-filled contract form & print.',
    checkFineBtn: 'Fines',
    issueContractBtn: 'New Contract',
    quickBookingTitle: 'Quick Booking',
    selectCustomerOpt: '-- Registered Customer --',
    customerNamePh: 'Customer Name *',
    phonePh: 'Phone',
    fromDate: 'From',
    toDate: 'To',
    durationDays: (d) => `${d} days`,
    estimatedLabel: 'Est.:',
    depositPh: 'Deposit (100)',
    bookingNotesPh: 'Notes...',
    dateConflictWarn: 'Date conflict detected!',
    saving: 'Saving...',
    confirmBookingBtn: 'Save Booking',
    vehicleBookingsTitle: 'Bookings',
    noBookings: 'No bookings',
    noNotes: 'No notes',
    showcasePhotosTitle: (c, max) => `Showcase (${c}/${max})`,
    docPhotosTitle: (c, max) => `Docs (${c}/${max})`,
    uploadPhotos: 'Upload',
    uploadDoc: 'Upload Doc',
    cameraBtn: 'Camera',
    contractsHistoryTitle: (c) => `Contracts (${c})`,
    noContracts: 'No contracts',
    finesHistoryTitle: (c) => `Fines (${c})`,
    checkNewFine: 'Check Fine',
    noFines: 'No fines',
    officeCustody: 'Office Custody',
    statusUpdatedMsg: (lbl) => `Status: ${lbl}`,
    statusNotifyMsg: (plate) => `Updated ${plate}`,
    statusErrMsg: 'Update failed',
    paymentRecordedMsg: 'Payment saved',
    paymentErrMsg: 'Payment failed',
    enterBookingNameErr: 'Enter customer name',
    bookingConflictErr: 'Date conflict',
    bookingSavedMsg: 'Booking saved',
    bookingErrMsg: 'Booking failed',
    maxDocsErr: (max) => `Max ${max} docs`,
    docsUploadedMsg: 'Docs saved',
    docsErrMsg: 'Upload failed',
    maxShowcaseErr: (max) => `Max ${max} photos`,
    showcaseUploadedMsg: 'Photos saved',
    showcaseErrMsg: 'Upload failed',
    photosUpdatedMsg: 'Photos updated',
    photosErrMsg: 'Save failed',
    quickBookingNotes: [
      'On-time pickup',
      'Main branch pickup',
      'Passport & guarantor',
    ],
  },
};

interface VehicleDetailModalProps {
  uid: string;
  office: OfficeSettings;
  vehicle: Vehicle;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  customers: Customer[];
  fines: TrafficFine[];
  actor: SessionActor;
  lang?: AppLanguage;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (category: AuditLogCategory, action: string, target: string, details: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
  onCreateContractForVehicle: (vehicle: Vehicle) => void;
  onReturnContract: (contract: Contract) => void;
  onOpenSwapContract: (contract: Contract) => void;
  onOpenFinesForVehicle: (vehicleId: string) => void;
}

export function VehicleDetailModal({
  uid,
  office,
  vehicle,
  contracts,
  bookings,
  customers,
  fines,
  actor,
  lang = 'ar',
  onRefresh,
  onRecordAudit,
  onNotify,
  onClose,
  onCreateContractForVehicle,
  onReturnContract,
  onOpenSwapContract,
  onOpenFinesForVehicle,
}: VehicleDetailModalProps) {
  const t = pickText(lang, VEHICLE_DETAIL_TEXT);
  const dir = getLangDir(lang);
  const currency = vehicle.defaultCurrency || office.currency || '$';
  const [tab, setTab] = useState<'operation' | 'booking' | 'photos' | 'history'>('operation');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [cameraTarget, setCameraTarget] = useState<'showcase' | 'doc' | null>(null);

  const activeContract = useMemo(
    () => contracts.find((c) => c.status === 'active' && c.vehicleId === vehicle.id) || null,
    [contracts, vehicle.id]
  );

  const vehicleContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          c.vehicleId === vehicle.id ||
          (c.swapHistory || []).some((s) => s.fromVehicleId === vehicle.id || s.toVehicleId === vehicle.id)
      ),
    [contracts, vehicle.id]
  );

  const vehicleBookings = useMemo(
    () => bookings.filter((b) => b.vehicleId === vehicle.id),
    [bookings, vehicle.id]
  );

  const vehicleFines = useMemo(
    () => fines.filter((f) => f.vehicleId === vehicle.id),
    [fines, vehicle.id]
  );

  // Payment Collection
  const [collectAmt, setCollectAmt] = useState(Number(activeContract?.remainingAmount || 0));
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('cash');
  useEffect(() => {
    setCollectAmt(Number(activeContract?.remainingAmount || 0));
  }, [activeContract?.id, activeContract?.remainingAmount]);

  // Quick Booking Form
  const [bkCustomerId, setBkCustomerId] = useState('');
  const [bkName, setBkName] = useState('');
  const [bkPhone, setBkPhone] = useState('');
  const [bkStartDate, setBkStartDate] = useState(todayIsoDate());
  const [bkEndDate, setBkEndDate] = useState(addDaysIso(todayIsoDate(), 3));
  const [bkDeposit, setBkDeposit] = useState('');
  const [bkDepositCurrency, setBkDepositCurrency] = useState<Currency>(currency);
  const [bkNotes, setBkNotes] = useState('');

  const bkDays = useMemo(() => {
    const d1 = new Date(`${bkStartDate}T00:00:00`).getTime();
    const d2 = new Date(`${bkEndDate}T00:00:00`).getTime();
    if (Number.isNaN(d1) || Number.isNaN(d2) || d2 < d1) return 1;
    return Math.max(1, Math.round((d2 - d1) / 86_400_000));
  }, [bkStartDate, bkEndDate]);

  const bkEstimated = bkDays * Number(vehicle.defaultDailyRate || 0);
  const bkConflicts = useMemo(
    () => findVehicleConflicts(vehicle.id, bkStartDate, bkEndDate, contracts, bookings),
    [vehicle.id, bkStartDate, bkEndDate, contracts, bookings]
  );

  // Photos
  const [docEntries, setDocEntries] = useState<{ slot: 'front' | 'back'; url: string }[]>([]);
  const docImages = useMemo(() => docEntries.map((d) => d.url), [docEntries]);
  const [showcaseImages, setShowcaseImages] = useState<string[]>(
    (vehicle.showcaseImages || []).slice(0, MAX_SHOWCASE_IMAGES)
  );
  const [showcaseMediaIds, setShowcaseMediaIds] = useState<string[]>(
    (vehicle.showcaseMediaIds || []).slice(0, MAX_SHOWCASE_IMAGES)
  );
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  useEffect(() => {
    setShowcaseImages((vehicle.showcaseImages || []).slice(0, MAX_SHOWCASE_IMAGES));
    setShowcaseMediaIds((vehicle.showcaseMediaIds || []).slice(0, MAX_SHOWCASE_IMAGES));

    let active = true;
    const inlineDocs = (vehicle.documentImages || []).slice(0, MAX_DOCUMENT_IMAGES);
    if (inlineDocs.length > 0) {
      setDocEntries(
        inlineDocs.map((url, idx) => ({ slot: idx === 0 ? 'front' : 'back', url }))
      );
    } else if (vehicle.frontRegMediaId || vehicle.backRegMediaId) {
      Promise.all([
        vehicle.frontRegMediaId ? fetchMediaDataUrl(uid, vehicle.frontRegMediaId) : Promise.resolve(''),
        vehicle.backRegMediaId ? fetchMediaDataUrl(uid, vehicle.backRegMediaId) : Promise.resolve(''),
      ]).then(([frontUrl, backUrl]) => {
        if (!active) return;
        const loaded: { slot: 'front' | 'back'; url: string }[] = [];
        if (frontUrl) loaded.push({ slot: 'front', url: frontUrl });
        if (backUrl) loaded.push({ slot: 'back', url: backUrl });
        setDocEntries(loaded);
      });
    } else {
      setDocEntries([]);
    }

    return () => {
      active = false;
    };
  }, [
    uid,
    vehicle.id,
    vehicle.frontRegMediaId,
    vehicle.backRegMediaId,
    vehicle.documentImages,
    vehicle.showcaseImages,
    vehicle.showcaseMediaIds,
  ]);

  async function handleStatusSwitch(nextStatus: VehicleStatus) {
    setBusy(true);
    setErrorMsg('');
    try {
      await updateVehicle(uid, vehicle.id, { status: nextStatus }, vehicle);
      if (onRecordAudit) {
        await onRecordAudit(
          'vehicle',
          'تغيير حالة مركبة',
          vehicle.regNo,
          getLocalizedVehicleStatus(nextStatus, 'ar')
        );
      }
      await onRefresh();
      setNotice(t.statusUpdatedMsg(getLocalizedVehicleStatus(nextStatus, lang)));
      onNotify(t.statusNotifyMsg(vehicle.regNo));
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.statusErrMsg));
    } finally {
      setBusy(false);
    }
  }

  async function handleCollectPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeContract || collectAmt <= 0) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await collectContractPayment(
        uid,
        activeContract,
        collectAmt,
        collectMethod,
        `دفعة من بطاقة المركبة ${vehicle.code || vehicle.regNo}`,
        office.nextPaymentNo || 3001,
        actor.name
      );
      if (onRecordAudit) {
        await onRecordAudit(
          'contract',
          `تحصيل دفعة عقد #${activeContract.contractNo}`,
          vehicle.regNo,
          `${collectAmt} ${activeContract.currency}`
        );
      }
      await onRefresh();
      setNotice(t.paymentRecordedMsg);
      onNotify(t.paymentRecordedMsg);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.paymentErrMsg));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateQuickBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bkName.trim()) {
      setErrorMsg(t.enterBookingNameErr);
      return;
    }
    if (bkConflicts.length > 0) {
      setErrorMsg(t.bookingConflictErr);
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await createBooking(
        uid,
        {
          bookingNo: office.nextBookingNo || 1,
          vehicleId: vehicle.id,
          regNo: vehicle.regNo,
          brand: vehicle.brand,
          group: vehicle.group,
          color: vehicle.color,
          modelYear: vehicle.modelYear,
          lesseeName: bkName.trim(),
          phone: bkPhone.trim(),
          days: bkDays,
          startDate: bkStartDate,
          endDate: bkEndDate,
          currency,
          dailyRate: Number(vehicle.defaultDailyRate || 0),
          totalAmount: bkEstimated,
          depositAmount: bkDeposit.trim()
            ? /\b(IQD)\b|[$€£]/.test(bkDeposit.trim())
              ? bkDeposit.trim()
              : `${bkDeposit.trim()} ${bkDepositCurrency}`
            : '',
          notes: bkNotes.trim(),
        },
        vehicle.status
      );
      await onRefresh();
      setBkName('');
      setBkPhone('');
      setBkDeposit('');
      setBkNotes('');
      setNotice(t.bookingSavedMsg);
      onNotify(t.bookingSavedMsg);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.bookingErrMsg));
    } finally {
      setBusy(false);
    }
  }

  async function saveDocDataUrls(compressed: string[]) {
    const remaining = MAX_DOCUMENT_IMAGES - docEntries.length;
    if (remaining <= 0) {
      setErrorMsg(t.maxDocsErr(MAX_DOCUMENT_IMAGES));
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      let frontId = vehicle.frontRegMediaId || '';
      let backId = vehicle.backRegMediaId || '';
      const addedEntries: { slot: 'front' | 'back'; url: string }[] = [];
      const hasFront = docEntries.some((d) => d.slot === 'front');

      for (const img of compressed.slice(0, remaining)) {
        if (!hasFront && addedEntries.every((a) => a.slot !== 'front')) {
          frontId = await saveMediaItem(uid, 'vehicle_front', img);
          addedEntries.push({ slot: 'front', url: img });
        } else {
          backId = await saveMediaItem(uid, 'vehicle_back', img);
          addedEntries.push({ slot: 'back', url: img });
        }
      }

      const nextEntries = [...docEntries, ...addedEntries].slice(0, MAX_DOCUMENT_IMAGES);
      setDocEntries(nextEntries);
      await updateVehicle(
        uid,
        vehicle.id,
        {
          frontRegMediaId: frontId,
          backRegMediaId: backId,
        },
        vehicle
      );
      await onRefresh();
      setNotice(t.docsUploadedMsg);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.docsErrMsg));
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadDocs(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remaining = MAX_DOCUMENT_IMAGES - docEntries.length;
    if (remaining <= 0) {
      setErrorMsg(t.maxDocsErr(MAX_DOCUMENT_IMAGES));
      return;
    }
    try {
      const selected = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(selected.map((f) => compressImageToDataUrl(f, 760, 42000)));
      await saveDocDataUrls(compressed);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.docsErrMsg));
    }
  }

  async function saveShowcaseDataUrls(compressed: string[]) {
    const remaining = MAX_SHOWCASE_IMAGES - showcaseImages.length;
    if (remaining <= 0) {
      setErrorMsg(t.maxShowcaseErr(MAX_SHOWCASE_IMAGES));
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const slice = compressed.slice(0, remaining);
      const newMediaIds: string[] = [];
      for (const img of slice) {
        const mid = await savePublicMediaItem(uid, 'vehicle_showcase', img);
        newMediaIds.push(mid);
      }
      const nextShowcase = [...showcaseImages, ...slice].slice(0, MAX_SHOWCASE_IMAGES);
      const nextIds = [...showcaseMediaIds, ...newMediaIds].slice(0, MAX_SHOWCASE_IMAGES);
      setShowcaseImages(nextShowcase);
      setShowcaseMediaIds(nextIds);
      await updateVehicle(
        uid,
        vehicle.id,
        {
          showcaseImages: nextShowcase,
          showcaseMediaIds: nextIds,
          imageUrl: nextShowcase[0] || vehicle.imageUrl,
        },
        vehicle
      );
      const freshVehicles = await fetchVehicles(uid);
      await syncPublicShowcase(uid, office, freshVehicles).catch(() => undefined);
      await onRefresh();
      setNotice(t.showcaseUploadedMsg);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.showcaseErrMsg));
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadShowcase(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remaining = MAX_SHOWCASE_IMAGES - showcaseImages.length;
    if (remaining <= 0) {
      setErrorMsg(t.maxShowcaseErr(MAX_SHOWCASE_IMAGES));
      return;
    }
    try {
      const selected = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(selected.map((f) => compressImageToDataUrl(f, 1280, 220000)));
      await saveShowcaseDataUrls(compressed);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.showcaseErrMsg));
    }
  }

  async function handleSavePhotosList(
    nextDocEntries: { slot: 'front' | 'back'; url: string }[],
    nextShowcase: string[],
    nextIds: string[]
  ) {
    setBusy(true);
    setErrorMsg('');
    try {
      const hasFront = nextDocEntries.some((d) => d.slot === 'front');
      const hasBack = nextDocEntries.some((d) => d.slot === 'back');
      await updateVehicle(
        uid,
        vehicle.id,
        {
          frontRegMediaId: hasFront ? vehicle.frontRegMediaId : '',
          backRegMediaId: hasBack ? vehicle.backRegMediaId : '',
          showcaseImages: nextShowcase,
          showcaseMediaIds: nextIds,
          imageUrl: nextShowcase[0] || '',
        },
        vehicle
      );
      const freshVehicles = await fetchVehicles(uid);
      await syncPublicShowcase(uid, office, freshVehicles).catch(() => undefined);
      await onRefresh();
      setNotice(t.photosUpdatedMsg);
    } catch (err) {
      setErrorMsg(formatFirestoreActionError(err, t.photosErrMsg));
    } finally {
      setBusy(false);
    }
  }

  const cat = vehicle.category || 'sedan';
  const primaryThumb = vehicle.showcaseImages?.[0] || vehicle.imageUrl || getVehicleFallbackImage(cat);

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      dir={dir}
      onClick={onClose}
    >
      <div
        className="card-custom max-w-5xl w-full max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-white"
          style={{ background: 'var(--theme-banner-grad)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={primaryThumb}
              alt={getVehicleDisplayTitle(vehicle)}
              className="w-16 h-12 rounded-xl bg-slate-950/40 object-contain object-center p-0.5 border border-white/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded-lg bg-white/20">
                  {vehicle.code || vehicle.regNo}
                </span>
                <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-lg bg-black/25">
                  {vehicle.regNo}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-500/25 border border-white/20">
                  {getLocalizedVehicleStatus(vehicle.status, lang)}
                </span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-extrabold truncate mt-0.5">
                {getVehicleDisplayTitle(vehicle)} ·{' '}
                <span className="text-xs font-normal opacity-85">
                  {getLocalizedVehicleCategory(cat, lang)} ·{' '}
                  {formatMoney(Number(vehicle.defaultDailyRate || 0), currency)}
                  {t.perDay}
                </span>
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-3 sm:px-4 py-2.5 border-b border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex items-center gap-2 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('operation')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
              tab === 'operation' ? 'btn-grad-primary' : 'bg-[var(--app-surface)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5 inline me-1" />
            {activeContract ? t.activeContractTab(activeContract.contractNo) : t.operationTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('booking')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
              tab === 'booking' ? 'btn-grad-primary' : 'bg-[var(--app-surface)]'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5 inline me-1" />
            {t.bookingTab(vehicleBookings.length)}
          </button>
          <button
            type="button"
            onClick={() => setTab('photos')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
              tab === 'photos' ? 'btn-grad-primary' : 'bg-[var(--app-surface)]'
            }`}
          >
            <Images className="w-3.5 h-3.5 inline me-1" />
            {t.photosTab(
              showcaseImages.length,
              MAX_SHOWCASE_IMAGES,
              docImages.length,
              MAX_DOCUMENT_IMAGES
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 ${
              tab === 'history' ? 'btn-grad-primary' : 'bg-[var(--app-surface)]'
            }`}
          >
            <History className="w-3.5 h-3.5 inline me-1" />
            {t.historyTab(vehicleContracts.length, vehicleFines.length)}
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-4">
          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs font-bold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {tab === 'operation' && (
            <div className="space-y-4">
              {activeContract ? (
                <div className="space-y-4">
                  <div className="hotel-subtle-box p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs opacity-70">{t.currentLessee}</div>
                        <div className="font-display text-lg font-extrabold">
                          {activeContract.lesseeName}
                        </div>
                        <div className="text-xs font-mono-num opacity-80">
                          {activeContract.phone || '—'} · {t.idLabel} {activeContract.idNo || '—'}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenSwapContract(activeContract);
                          }}
                          className="btn-grad-purple px-3.5 py-2 text-xs"
                        >
                          <ArrowLeftRight className="w-4 h-4" />
                          <span>{t.swapVehicle}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onReturnContract(activeContract);
                          }}
                          className="btn-grad-success px-4 py-2 text-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.returnAndClose}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="opacity-65">{t.handoverTime}</div>
                        <div className="font-mono-num font-bold mt-1">
                          {formatDateTimeDisplay(activeContract.startDateTime, activeContract.startTime, lang)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="opacity-65">{t.scheduledReturn}</div>
                        <div className="font-mono-num font-bold mt-1">
                          {formatDateTimeDisplay(activeContract.endDateTime, activeContract.endTime, lang)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="opacity-65">{t.totalPaid}</div>
                        <div className="font-mono-num font-bold mt-1">
                          {formatMoney(activeContract.totalAmount, activeContract.currency)} /{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {formatMoney(Number(activeContract.paidAmount || 0), activeContract.currency)}
                          </span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="opacity-65">{t.remainingDeposit}</div>
                        <div className="font-mono-num font-bold mt-1">
                          <span className="text-amber-600 dark:text-amber-400">
                            {formatMoney(Number(activeContract.remainingAmount || 0), activeContract.currency)}
                          </span>{' '}
                          ·{' '}
                          {formatMoney(
                            Number(activeContract.insuranceAmount || 0),
                            activeContract.insuranceCurrency || activeContract.currency
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {Number(activeContract.remainingAmount || 0) > 0 && (
                    <form
                      onSubmit={handleCollectPayment}
                      className="hotel-subtle-box p-4 flex flex-col sm:flex-row sm:items-end gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <label className="block text-xs font-bold mb-1">
                          {t.quickCollectTitle(activeContract.currency)}
                        </label>
                        <ComboSelectInput
                          type="number"
                          min={0.01}
                          step="any"
                          value={String(collectAmt)}
                          onChange={(v) => setCollectAmt(Math.max(0, Number(v) || 0))}
                          options={
                            Number(activeContract.remainingAmount || 0) > 0
                              ? [
                                  String(activeContract.remainingAmount),
                                  String(Math.round(Number(activeContract.remainingAmount) / 2)),
                                  '50',
                                  '100',
                                ]
                              : ['25', '50', '100']
                          }
                          inputClassName="font-mono-num"
                        />
                      </div>
                      <div className="w-full sm:w-auto sm:min-w-[140px]">
                        <label className="block text-xs font-bold mb-1">{t.paymentMethodLabel}</label>
                        <select
                          value={collectMethod}
                          onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                          className="hotel-select w-full px-3 py-2 text-xs"
                        >
                          {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => (
                            <option key={k} value={k}>
                              {getLocalizedPaymentMethod(k, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button type="submit" disabled={busy} className="btn-grad-primary w-full sm:w-auto px-4 py-2 text-xs shrink-0">
                        <Banknote className="w-3.5 h-3.5" />
                        <span>{busy ? t.collecting : t.collectPaymentBtn}</span>
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="hotel-subtle-box p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold flex items-center gap-2">
                      <CarFront className="w-4 h-4 text-[var(--theme-accent-primary)]" />
                      <span>{t.instantStatusLabel}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy || vehicle.status === 'available'}
                        onClick={() => void handleStatusSwitch('available')}
                        className="btn-grad-success px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        {getLocalizedVehicleStatus('available', lang)}
                      </button>
                      <button
                        type="button"
                        disabled={busy || vehicle.status === 'cleaning'}
                        onClick={() => void handleStatusSwitch('cleaning')}
                        className="btn-cleaning-pill px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        {getLocalizedVehicleStatus('cleaning', lang)}
                      </button>
                      <button
                        type="button"
                        disabled={busy || vehicle.status === 'maintenance'}
                        onClick={() => void handleStatusSwitch('maintenance')}
                        className="btn-maintenance-pill px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        {getLocalizedVehicleStatus('maintenance', lang)}
                      </button>
                    </div>
                  </div>

                  <div className="hotel-subtle-box p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <div className="font-display text-base font-extrabold">
                        {t.createContractTitle}
                      </div>
                      <p className="text-xs opacity-75 mt-1">{t.createContractSub}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFinesForVehicle(vehicle.id);
                        }}
                        className="btn-grad-danger px-3.5 py-2.5 text-xs"
                      >
                        <Siren className="w-4 h-4" />
                        <span>{t.checkFineBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onCreateContractForVehicle(vehicle);
                        }}
                        className="btn-grad-primary px-5 py-2.5 text-xs"
                      >
                        <FilePlus2 className="w-4 h-4" />
                        <span>{t.issueContractBtn}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'booking' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [&>*]:min-w-0">
              <form onSubmit={handleCreateQuickBooking} className="hotel-subtle-box p-4 space-y-3 min-w-0">
                <div className="font-display text-sm font-extrabold">{t.quickBookingTitle}</div>
                {customers.length > 0 && (
                  <select
                    value={bkCustomerId}
                    onChange={(e) => {
                      const c = customers.find((x) => x.id === e.target.value);
                      setBkCustomerId(e.target.value);
                      if (c) {
                        setBkName(c.fullName);
                        setBkPhone(c.phone);
                      }
                    }}
                    className="hotel-select w-full px-3 py-2 text-xs"
                  >
                    <option value="">{t.selectCustomerOpt}</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.phone})
                      </option>
                    ))}
                  </select>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 [&>*]:min-w-0">
                  <input
                    type="text"
                    required
                    placeholder={t.customerNamePh}
                    value={bkName}
                    onChange={(e) => setBkName(e.target.value)}
                    className="hotel-input w-full px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder={t.phonePh}
                    value={bkPhone}
                    onChange={(e) => setBkPhone(e.target.value)}
                    className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 [&>div]:min-w-0">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">{t.fromDate}</label>
                    <input
                      type="date"
                      value={bkStartDate}
                      onChange={(e) => setBkStartDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">{t.toDate}</label>
                    <input
                      type="date"
                      value={bkEndDate}
                      onChange={(e) => setBkEndDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 [&>div]:min-w-0">
                  <div className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)] text-xs font-mono-num flex items-center">
                    <span>
                      <strong>{t.durationDays(bkDays)}</strong> · {t.estimatedLabel}{' '}
                      <strong>{formatMoney(bkEstimated, currency)}</strong>
                    </span>
                  </div>
                  <AmountCurrencyComboInput
                    amount={bkDeposit}
                    onAmountChange={setBkDeposit}
                    currency={bkDepositCurrency}
                    onCurrencyChange={setBkDepositCurrency}
                    placeholder={t.depositPh}
                    ariaLabel={t.depositPh}
                  />
                </div>
                <ComboSelectInput
                  placeholder={t.bookingNotesPh}
                  value={bkNotes}
                  onChange={setBkNotes}
                  options={t.quickBookingNotes}
                />
                {bkConflicts.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{t.dateConflictWarn}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy || bkConflicts.length > 0}
                  className="btn-grad-primary w-full py-2 text-xs"
                >
                  {busy ? t.saving : t.confirmBookingBtn}
                </button>
              </form>

              <div className="hotel-subtle-box p-4 space-y-2">
                <div className="font-display text-sm font-extrabold">{t.vehicleBookingsTitle}</div>
                {vehicleBookings.length === 0 ? (
                  <div className="text-xs opacity-65 py-6 text-center">{t.noBookings}</div>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {vehicleBookings.map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)] text-xs">
                        <div className="flex justify-between font-bold">
                          <span>#{b.bookingNo} · {b.lesseeName}</span>
                          <span className="font-mono-num">{formatDayDate(b.startDate, lang)} → {formatDayDate(b.endDate, lang)}</span>
                        </div>
                        <div className="opacity-75 mt-0.5">{b.phone || '—'} · {b.notes || t.noNotes}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'photos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [&>div]:min-w-0">
              {/* Showcase Photos (5) */}
              <div className="hotel-subtle-box p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-extrabold flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-[var(--theme-accent-primary)]" />
                    <span>{t.showcasePhotosTitle(showcaseImages.length, MAX_SHOWCASE_IMAGES)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCameraTarget('showcase')}
                      disabled={showcaseImages.length >= MAX_SHOWCASE_IMAGES}
                      className="btn-grad-info px-2.5 py-1.5 text-xs disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.cameraBtn}</span>
                    </button>
                    <label className="btn-grad-primary px-3 py-1.5 text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t.uploadPhotos}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleUploadShowcase(e.target.files)}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {showcaseImages.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl overflow-hidden border border-[var(--theme-border-soft)] h-28 sm:h-32 bg-slate-950/90"
                    >
                      <img
                        src={src}
                        alt=""
                        className="w-full h-full object-contain object-center p-1 cursor-pointer"
                        onClick={() => setZoomImg(src)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextImgs = showcaseImages.filter((_, i) => i !== idx);
                          const nextIds = showcaseMediaIds.filter((_, i) => i !== idx);
                          setShowcaseImages(nextImgs);
                          setShowcaseMediaIds(nextIds);
                          void handleSavePhotosList(docEntries, nextImgs, nextIds);
                        }}
                        className="absolute top-1 end-1 p-1 rounded-lg bg-rose-600 text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Document / Registration Photos (2) */}
              <div className="hotel-subtle-box p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-extrabold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>{t.docPhotosTitle(docImages.length, MAX_DOCUMENT_IMAGES)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCameraTarget('doc')}
                      disabled={docEntries.length >= MAX_DOCUMENT_IMAGES}
                      className="btn-grad-info px-2.5 py-1.5 text-xs disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.cameraBtn}</span>
                    </button>
                    <label className="btn-grad-secondary px-3 py-1.5 text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t.uploadDoc}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleUploadDocs(e.target.files)}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {docEntries.map((entry, idx) => (
                    <div
                      key={`${entry.slot}-${idx}`}
                      className="relative rounded-xl overflow-hidden border border-[var(--theme-border-soft)] aspect-[85.6/53.98] bg-slate-50 dark:bg-slate-900/40 p-1"
                    >
                      <img
                        src={entry.url}
                        alt=""
                        className="w-full h-full object-contain cursor-pointer"
                        onClick={() => setZoomImg(entry.url)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextEntries = docEntries.filter((_, i) => i !== idx);
                          setDocEntries(nextEntries);
                          void handleSavePhotosList(nextEntries, showcaseImages, showcaseMediaIds);
                        }}
                        className="absolute top-1 end-1 p-1 rounded-lg bg-rose-600 text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [&>div]:min-w-0">
              <div className="hotel-subtle-box p-4 space-y-2">
                <div className="font-display text-sm font-extrabold">{t.contractsHistoryTitle(vehicleContracts.length)}</div>
                {vehicleContracts.length === 0 ? (
                  <div className="text-xs opacity-65 py-6 text-center">{t.noContracts}</div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                    {vehicleContracts.map((c) => (
                      <div key={c.id} className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="flex justify-between font-bold">
                          <span>#{c.contractNo} · {c.lesseeName}</span>
                          <span>{getLocalizedContractStatus(c.status, lang)}</span>
                        </div>
                        <div className="font-mono-num opacity-75 mt-0.5">
                          {formatDateTimeDisplay(c.startDateTime, c.startTime, lang)} →{' '}
                          {formatDateTimeDisplay(c.actualReturnDateTime || c.endDateTime, c.actualReturnTime || c.endTime, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hotel-subtle-box p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-display text-sm font-extrabold">{t.finesHistoryTitle(vehicleFines.length)}</div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFinesForVehicle(vehicle.id);
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    {t.checkNewFine}
                  </button>
                </div>
                {vehicleFines.length === 0 ? (
                  <div className="text-xs opacity-65 py-6 text-center">{t.noFines}</div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                    {vehicleFines.map((f) => (
                      <div key={f.id} className="p-2.5 rounded-xl bg-[var(--app-surface)] border border-[var(--theme-border-soft)]">
                        <div className="flex justify-between font-bold">
                          <span>#{f.fineNo} · {f.matchedCustomerName || t.officeCustody}</span>
                          <span className="font-mono-num text-rose-600">{formatMoney(f.amount, f.currency)}</span>
                        </div>
                        <div className="font-mono-num opacity-75 mt-0.5">
                          {formatDateTimeDisplay(f.violationDate, f.violationTime, lang)} · {f.reason || '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <WebcamModal
        open={cameraTarget !== null}
        lang={lang}
        defaultAspect={cameraTarget === 'showcase' ? 'photo' : 'document'}
        onClose={() => setCameraTarget(null)}
        onCapture={(dataUrl) => {
          const target = cameraTarget;
          setCameraTarget(null);
          if (target === 'showcase') {
            void saveShowcaseDataUrls([dataUrl]);
          } else if (target === 'doc') {
            void saveDocDataUrls([dataUrl]);
          }
        }}
      />

      {zoomImg && (
        <div
          className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomImg(null)}
        >
          <img src={zoomImg} alt="" className="max-h-[90dvh] max-w-full object-contain rounded-xl" />
        </div>
      )}
    </div>
  );
}
