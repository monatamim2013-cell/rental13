import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  CheckCircle2,
  Edit3,
  FileCheck2,
  Printer,
  RotateCcw,
  Search,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AppLanguage,
  AuditLogCategory,
  Booking,
  Contract,
  Currency,
  OfficeSettings,
  PrintLanguage,
  Vehicle,
} from '../types/rental';
import {
  addDaysISO,
  formatDayDate,
  formatMoney,
  getTodayISO,
} from '../lib/dateUtils';
import { compressDataUrl, findVehicleConflicts } from '../lib/rentalUtils';
import {
  createBooking,
  fetchMediaDataUrl,
  formatFirestoreActionError,
  saveMediaItem,
  updateBooking,
  updateBookingStatus,
} from '../lib/firestoreService';
import { getLocalizedBookingStatus, pickText } from '../lib/i18nViews';
import { compressImageFile } from '../lib/media';
import { PrintModal } from './PrintModal';
import { PrintableBookingReceipt } from './PrintTemplates';
import { getSavedPrintLanguage, savePrintLanguage } from '../lib/printTranslations';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { WebcamModal } from './WebcamModal';
import { SectionBackButton } from './ShellComponents';

const BOOKING_DAYS_PRESETS = ['1', '2', '3', '5', '7', '10', '14', '30'];
const BOOKING_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'التزام بموعد الاستلام المحدد',
    'تسليم المركبة في المقر الرئيسي',
    'يتطلب وجود جواز سفر وكفيل عند التحويل لعقد',
  ],
  ku: [
    'پابەندبوون ب دەمێ وەرگرتنا دیارکری',
    'رادەستکرنا تورمبێلێ ل نڤێسینگەها سەرەکی',
    'پێدڤی ب پاسەپۆرت و کەفیلی هەیە ل دەمێ گوهۆڕینێ بۆ گرێبەستێ',
  ],
  en: [
    'Adhere to scheduled pickup time',
    'Vehicle handover at main office',
    'Passport and guarantor required on contract conversion',
  ],
};

const BOOKINGS_TEXT: Record<
  AppLanguage,
  {
    editBookingTab: string;
    newBookingTab: string;
    listTab: string;
    activeWord: string;
    backToNew: string;
    sectionTitle: string;
    receiptNoLabel: string;
    selectVehicleLabel: string;
    selectVehiclePh: string;
    statusRentedTag: string;
    statusBookedTag: string;
    statusMaintTag: string;
    conflictHeader: string;
    conflictContract: string;
    conflictBooking: string;
    rentedAlertTitle: string;
    currentLessee: string;
    expectedReturn: string;
    rentedAlertFallback: string;
    brandLabel: string;
    groupLabel: string;
    colorYearLabel: string;
    lesseeLabel: string;
    lesseePh: string;
    applicantLabel: string;
    applicantPh: string;
    phoneLabel: string;
    daysLabel: string;
    startDateLabel: string;
    endDateLabel: string;
    expiryDateLabel: string;
    currencyLabel: string;
    dailyRateLabel: string;
    depositLabel: string;
    depositPh: string;
    totalRentalLabel: string;
    notesLabel: string;
    notesPh: string;
    attachmentTitle: string;
    attachmentAlt: string;
    removeImg: string;
    attachmentHint: string;
    cameraBtn: string;
    webcamTitle: string;
    changePhoto: string;
    uploadPhoto: string;
    saving: string;
    updatePrintBtn: string;
    savePrintBtn: string;
    cancelThisBooking: string;
    filterActive: string;
    filterConverted: string;
    filterCancelled: string;
    filterAll: string;
    searchPh: string;
    thReceipt: string;
    thVehicle: string;
    thLessee: string;
    thPeriod: string;
    thTotalDeposit: string;
    thStatus: string;
    thActions: string;
    emptyList: string;
    dayWord: string;
    untilWord: string;
    depositPrefix: string;
    printTitleAttr: string;
    convertTitleAttr: string;
    convertBtn: string;
    editTitleAttr: string;
    cancelTitleAttr: string;
    printModalTitle: string;
    errPhotoRead: string;
    errSelectVehicle: string;
    errLesseeName: string;
    auditEdit: string;
    auditCreate: string;
    auditCancel: string;
    updatedToast: string;
    createdToast: string;
    saveErr: string;
    cancelledToast: string;
    cancelErr: string;
  }
> = {
  ar: {
    editBookingTab: 'تعديل الحجز',
    newBookingTab: 'حجز جديد',
    listTab: 'الحجوزات',
    activeWord: 'نشط',
    backToNew: 'حجز جديد',
    sectionTitle: 'بيانات الحجز',
    receiptNoLabel: 'الوصل:',
    selectVehicleLabel: 'المركبة *',
    selectVehiclePh: 'اختر مركبة...',
    statusRentedTag: '[مؤجرة]',
    statusBookedTag: '[محجوزة]',
    statusMaintTag: '[صيانة]',
    conflictHeader: 'تعارض في التواريخ',
    conflictContract: 'عقد',
    conflictBooking: 'حجز',
    rentedAlertTitle: 'المركبة مؤجرة حالياً',
    currentLessee: 'المستأجر:',
    expectedReturn: 'العودة:',
    rentedAlertFallback: 'تأكد من موعد العودة قبل تحديد البدء.',
    brandLabel: 'الماركة:',
    groupLabel: 'الفئة:',
    colorYearLabel: 'اللون / السنة:',
    lesseeLabel: 'المستأجر *',
    lesseePh: 'الاسم الكامل',
    applicantLabel: 'مقدم الطلب',
    applicantPh: 'اختياري',
    phoneLabel: 'الهاتف',
    daysLabel: 'الأيام *',
    startDateLabel: 'البدء',
    endDateLabel: 'الانتهاء',
    expiryDateLabel: 'الصلاحية',
    currencyLabel: 'العملة',
    dailyRateLabel: 'اليومي',
    depositLabel: 'تأمين الحجز',
    depositPh: '100',
    totalRentalLabel: 'الإجمالي:',
    notesLabel: 'ملاحظات',
    notesPh: 'ملاحظات الحجز...',
    attachmentTitle: 'المرفق والحفظ',
    attachmentAlt: 'مرفق',
    removeImg: 'إزالة',
    attachmentHint: 'صورة هوية أو مستمسك (اختياري)',
    cameraBtn: 'كاميرا',
    webcamTitle: 'تصوير مستمسك',
    changePhoto: 'تغيير',
    uploadPhoto: 'إرفاق',
    saving: 'حفظ...',
    updatePrintBtn: 'حفظ وطباعة',
    savePrintBtn: 'حفظ وطباعة',
    cancelThisBooking: 'إلغاء الحجز',
    filterActive: 'النشطة',
    filterConverted: 'محوّلة',
    filterCancelled: 'الملغاة',
    filterAll: 'الكل',
    searchPh: 'بحث...',
    thReceipt: 'الوصل',
    thVehicle: 'المركبة',
    thLessee: 'المستأجر',
    thPeriod: 'الفترة',
    thTotalDeposit: 'الإجمالي / العربون',
    thStatus: 'الحالة',
    thActions: 'إجراء',
    emptyList: 'لا توجد حجوزات.',
    dayWord: 'يوم',
    untilWord: 'حتى',
    depositPrefix: 'تأمين:',
    printTitleAttr: 'طباعة',
    convertTitleAttr: 'تحويل لعقد',
    convertBtn: 'تحويل لعقد',
    editTitleAttr: 'تعديل',
    cancelTitleAttr: 'إلغاء',
    printModalTitle: 'وصل الحجز',
    errPhotoRead: 'تعذر قراءة الصورة',
    errSelectVehicle: 'اختر المركبة',
    errLesseeName: 'أدخل اسم المستأجر',
    auditEdit: 'تعديل حجز',
    auditCreate: 'حجز جديد',
    auditCancel: 'إلغاء حجز',
    updatedToast: 'تم التحديث #',
    createdToast: 'تم الحجز #',
    saveErr: 'تعذر الحفظ',
    cancelledToast: 'تم الإلغاء #',
    cancelErr: 'تعذر الإلغاء',
  },
  ku: {
    editBookingTab: 'گوهۆڕين',
    newBookingTab: 'حەجزێ نوى',
    listTab: 'حەجز',
    activeWord: 'چالاک',
    backToNew: 'حەجزێ نوى',
    sectionTitle: 'زانياريێن حەجزى',
    receiptNoLabel: 'پسوولە:',
    selectVehicleLabel: 'تورمبێل *',
    selectVehiclePh: 'تورمبێلێ هەلبژێرە...',
    statusRentedTag: '[ب كرێ]',
    statusBookedTag: '[حەجز]',
    statusMaintTag: '[صیانە]',
    conflictHeader: 'تێکچوون د ڕۆژان دا',
    conflictContract: 'گرێبەست',
    conflictBooking: 'حەجز',
    rentedAlertTitle: 'تورمبێل نوکە ب کرێدایە',
    currentLessee: 'کرێگر:',
    expectedReturn: 'زڤڕاندن:',
    rentedAlertFallback: 'بەرى دانانا ڕۆژا دەستپێكێ ژ زڤڕاندنێ پشتڕاست بە.',
    brandLabel: 'مارک:',
    groupLabel: 'جۆر:',
    colorYearLabel: 'ڕەنگ / ساڵ:',
    lesseeLabel: 'کرێگر *',
    lesseePh: 'ناڤێ تەمام',
    applicantLabel: 'پێشکێشکار',
    applicantPh: 'ئیختیاری',
    phoneLabel: 'موبایل',
    daysLabel: 'ڕۆژ *',
    startDateLabel: 'دەستپێک',
    endDateLabel: 'دوماهی',
    expiryDateLabel: 'ب سەرچوون',
    currencyLabel: 'دراڤ',
    dailyRateLabel: 'ڕۆژانە',
    depositLabel: 'تەئمينا حەجزى',
    depositPh: '100',
    totalRentalLabel: 'سەرجەم:',
    notesLabel: 'تێبینی',
    notesPh: 'تێبینی...',
    attachmentTitle: 'وێنە و پاراستن',
    attachmentAlt: 'وێنە',
    removeImg: 'لادان',
    attachmentHint: 'وێنێ ناسنامێ (ئیختیاری)',
    cameraBtn: 'كامێرا',
    webcamTitle: 'وێنێ بەلگەنامێ',
    changePhoto: 'گوهۆڕين',
    uploadPhoto: 'هاوپێچ',
    saving: 'پاراستن...',
    updatePrintBtn: 'پاراستن و چاپ',
    savePrintBtn: 'پاراستن و چاپ',
    cancelThisBooking: 'هەلوەشاندن',
    filterActive: 'چالاک',
    filterConverted: 'گرێبەست',
    filterCancelled: 'هەلوەشاندی',
    filterAll: 'هەمی',
    searchPh: 'لێگەڕیان...',
    thReceipt: 'پسوولە',
    thVehicle: 'تورمبێل',
    thLessee: 'کرێگر',
    thPeriod: 'ماوە',
    thTotalDeposit: 'سەرجەم / عەربون',
    thStatus: 'رەوش',
    thActions: 'كار',
    emptyList: 'چ حەجز نینن',
    dayWord: 'ڕۆژ',
    untilWord: 'هەتا',
    depositPrefix: 'تەئمین:',
    printTitleAttr: 'چاپ',
    convertTitleAttr: 'بکە گرێبەست',
    convertBtn: 'بکە گرێبەست',
    editTitleAttr: 'گوهۆڕین',
    cancelTitleAttr: 'هەلوەشاندن',
    printModalTitle: 'پسوولا حەجزى',
    errPhotoRead: 'وێنە نەهاتە خواندن',
    errSelectVehicle: 'تورمبێلێ هەلبژێرە',
    errLesseeName: 'ناڤێ کرێگری بنڤیسە',
    auditEdit: 'گوهۆڕينا حەجزی',
    auditCreate: 'حەجزێ نوى',
    auditCancel: 'هەلوەشاندنا حەجزی',
    updatedToast: 'هاتە نویکرن #',
    createdToast: 'هاتە تۆمارکرن #',
    saveErr: 'نەهاتە پاراستن',
    cancelledToast: 'هاتە هەلوەشاندن #',
    cancelErr: 'نەهاتە هەلوەشاندن',
  },
  en: {
    editBookingTab: 'Edit Booking',
    newBookingTab: 'New Booking',
    listTab: 'Bookings',
    activeWord: 'Active',
    backToNew: 'New Booking',
    sectionTitle: 'Booking Details',
    receiptNoLabel: 'Receipt:',
    selectVehicleLabel: 'Vehicle *',
    selectVehiclePh: 'Select vehicle...',
    statusRentedTag: '[Rented]',
    statusBookedTag: '[Booked]',
    statusMaintTag: '[Service]',
    conflictHeader: 'Date conflict detected',
    conflictContract: 'Contract',
    conflictBooking: 'Booking',
    rentedAlertTitle: 'Vehicle is currently rented',
    currentLessee: 'Lessee:',
    expectedReturn: 'Return:',
    rentedAlertFallback: 'Check return time before setting pickup date.',
    brandLabel: 'Make:',
    groupLabel: 'Model:',
    colorYearLabel: 'Color / Year:',
    lesseeLabel: 'Lessee *',
    lesseePh: 'Full Name',
    applicantLabel: 'Applicant',
    applicantPh: 'Optional',
    phoneLabel: 'Phone',
    daysLabel: 'Days *',
    startDateLabel: 'Start',
    endDateLabel: 'End',
    expiryDateLabel: 'Expiry',
    currencyLabel: 'Currency',
    dailyRateLabel: 'Daily',
    depositLabel: 'Deposit',
    depositPh: '100',
    totalRentalLabel: 'Total:',
    notesLabel: 'Notes',
    notesPh: 'Notes...',
    attachmentTitle: 'Attachment & Save',
    attachmentAlt: 'Attachment',
    removeImg: 'Remove',
    attachmentHint: 'ID photo (optional)',
    cameraBtn: 'Camera',
    webcamTitle: 'Capture ID',
    changePhoto: 'Change',
    uploadPhoto: 'Attach',
    saving: 'Saving...',
    updatePrintBtn: 'Save & Print',
    savePrintBtn: 'Save & Print',
    cancelThisBooking: 'Cancel Booking',
    filterActive: 'Active',
    filterConverted: 'Converted',
    filterCancelled: 'Cancelled',
    filterAll: 'All',
    searchPh: 'Search...',
    thReceipt: '#',
    thVehicle: 'Vehicle',
    thLessee: 'Lessee',
    thPeriod: 'Period',
    thTotalDeposit: 'Total / Deposit',
    thStatus: 'Status',
    thActions: 'Action',
    emptyList: 'No bookings',
    dayWord: 'd',
    untilWord: 'to',
    depositPrefix: 'Deposit:',
    printTitleAttr: 'Print',
    convertTitleAttr: 'To Contract',
    convertBtn: 'Convert',
    editTitleAttr: 'Edit',
    cancelTitleAttr: 'Cancel',
    printModalTitle: 'Booking Receipt',
    errPhotoRead: 'Photo error',
    errSelectVehicle: 'Select a vehicle',
    errLesseeName: 'Enter lessee name',
    auditEdit: 'Updated booking',
    auditCreate: 'New booking',
    auditCancel: 'Cancelled booking',
    updatedToast: 'Updated #',
    createdToast: 'Booked #',
    saveErr: 'Save failed',
    cancelledToast: 'Cancelled #',
    cancelErr: 'Cancel failed',
  },
};

function parseDepositWithCurrency(raw: string | undefined, fallback: Currency): { amount: string; currency: Currency } {
  const clean = (raw || '').trim();
  if (!clean) return { amount: '', currency: fallback };
  const match = clean.match(/\b(IQD)\b|([$€£])/);
  const foundCur = (match ? (match[1] || match[2]) : fallback) as Currency;
  const amount = clean.replace(/\bIQD\b|[$€£]/g, '').trim();
  return { amount, currency: foundCur };
}

interface BookingsViewProps {
  uid: string;
  settings: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  lang?: AppLanguage;
  onConvertToContract: (booking: Booking) => void;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (
    category: AuditLogCategory,
    action: string,
    target: string,
    details: string
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

export const BookingsView: React.FC<BookingsViewProps> = ({
  uid,
  settings,
  vehicles,
  contracts,
  bookings,
  lang = 'ar',
  onConvertToContract,
  onRefresh,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}) => {
  const t = pickText(lang, BOOKINGS_TEXT);
  const notePresets = pickText(lang, BOOKING_NOTE_PRESETS_I18N);

  const [subTab, setSubTab] = useState<'form' | 'list'>('form');
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  const [vehicleId, setVehicleId] = useState('');
  const [lesseeName, setLesseeName] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [phone, setPhone] = useState('');
  const [days, setDays] = useState(1);
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(addDaysISO(getTodayISO(), 1));
  const [expiryDate, setExpiryDate] = useState(addDaysISO(getTodayISO(), 1));
  const [currency, setCurrency] = useState<Currency>(settings.currency || '$');
  const [dailyRate, setDailyRate] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositCurrency, setDepositCurrency] = useState<Currency>(settings.currency || '$');
  const [notes, setNotes] = useState('');

  const [photoPreview, setPhotoPreview] = useState('');
  const [photoChanged, setPhotoChanged] = useState(false);
  const [existingPhotoId, setExistingPhotoId] = useState('');

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'converted' | 'cancelled'>('active');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [webcamOpen, setWebcamOpen] = useState(false);

  const [printBookingData, setPrintBookingData] = useState<{
    booking: Booking;
    photoUrl: string;
  } | null>(null);
  const [printLanguage, setPrintLanguage] = useState<PrintLanguage>(() => getSavedPrintLanguage());

  const handlePrintLanguageChange = (lang: PrintLanguage) => {
    setPrintLanguage(lang);
    savePrintLanguage(lang);
  };

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || null,
    [vehicles, vehicleId]
  );

  const rentedWarningContract = useMemo(() => {
    if (!selectedVehicle || selectedVehicle.status !== 'rented') return null;
    return (
      contracts.find(
        (c) =>
          c.status === 'active' &&
          (c.id === selectedVehicle.activeContractId || c.vehicleId === selectedVehicle.id)
      ) || null
    );
  }, [selectedVehicle, contracts]);

  const dateConflicts = useMemo(() => {
    if (!selectedVehicle || !startDate || !endDate) return [];
    return findVehicleConflicts(
      selectedVehicle.id,
      startDate,
      endDate,
      contracts,
      bookings,
      undefined,
      editingBooking?.id
    );
  }, [selectedVehicle, startDate, endDate, contracts, bookings, editingBooking?.id]);

  const totalAmount = useMemo(() => {
    const rate = Number(dailyRate || 0);
    return Math.max(0, rate * Math.max(1, days));
  }, [dailyRate, days]);

  useEffect(() => {
    setEndDate(addDaysISO(startDate, days));
  }, [startDate, days]);

  const resetForm = () => {
    setEditingBooking(null);
    setVehicleId('');
    setLesseeName('');
    setApplicantName('');
    setPhone('');
    setDays(1);
    const today = getTodayISO();
    setStartDate(today);
    setEndDate(addDaysISO(today, 1));
    setExpiryDate(addDaysISO(today, 1));
    setCurrency(settings.currency || '$');
    setDailyRate('');
    setDepositAmount('');
    setDepositCurrency(settings.currency || '$');
    setNotes('');
    setPhotoPreview('');
    setPhotoChanged(false);
    setExistingPhotoId('');
  };

  const handleSelectVehicle = (id: string) => {
    setVehicleId(id);
    const v = vehicles.find((item) => item.id === id);
    if (v) {
      if (v.defaultDailyRate && !dailyRate) {
        setDailyRate(String(v.defaultDailyRate));
      }
      if (v.defaultCurrency) {
        setCurrency(v.defaultCurrency);
      }
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.72);
      setPhotoPreview(compressed);
      setPhotoChanged(true);
    } catch {
      onNotify(t.errPhotoRead, 'error');
    }
    e.target.value = '';
  };

  const handleWebcamCapture = async (dataUrl: string) => {
    setWebcamOpen(false);
    if (!dataUrl) return;
    try {
      const compressed = await compressDataUrl(dataUrl, 640, 28000);
      setPhotoPreview(compressed);
      setPhotoChanged(true);
    } catch {
      onNotify(t.errPhotoRead, 'error');
    }
  };

  const handleLoadEdit = async (b: Booking) => {
    setEditingBooking(b);
    setSubTab('form');
    setVehicleId(b.vehicleId);
    setLesseeName(b.lesseeName);
    setApplicantName(b.applicantName || '');
    setPhone(b.phone || '');
    setDays(b.days || 1);
    setStartDate(b.startDate);
    setEndDate(b.endDate);
    setExpiryDate(b.expiryDate || '');
    setCurrency(b.currency);
    setDailyRate(b.dailyRate !== undefined ? String(b.dailyRate) : '');
    const parsedDep = parseDepositWithCurrency(b.depositAmount, b.currency || settings.currency || '$');
    setDepositAmount(parsedDep.amount);
    setDepositCurrency(parsedDep.currency);
    setNotes(b.notes || '');
    setExistingPhotoId(b.photoMediaId || '');
    setPhotoChanged(false);
    if (b.photoMediaId) {
      const url = await fetchMediaDataUrl(uid, b.photoMediaId);
      setPhotoPreview(url);
    } else {
      setPhotoPreview('');
    }
  };

  const handleOpenPrint = async (b: Booking) => {
    const photoUrl = b.photoMediaId ? await fetchMediaDataUrl(uid, b.photoMediaId) : '';
    setPrintBookingData({ booking: b, photoUrl });
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) {
      onNotify(t.errSelectVehicle, 'error');
      return;
    }
    if (!lesseeName.trim()) {
      onNotify(t.errLesseeName, 'error');
      return;
    }

    setSaving(true);
    try {
      let photoMediaId = existingPhotoId;
      if (photoChanged) {
        photoMediaId = photoPreview ? await saveMediaItem(uid, 'booking_photo', photoPreview) : '';
      }

      const payload = {
        vehicleId: selectedVehicle.id,
        regNo: selectedVehicle.regNo,
        brand: selectedVehicle.brand,
        group: selectedVehicle.group || '',
        color: selectedVehicle.color || '',
        modelYear: selectedVehicle.modelYear || '',
        lesseeName: lesseeName.trim(),
        applicantName: applicantName.trim(),
        phone: phone.trim(),
        days: Math.max(1, days),
        startDate,
        endDate,
        expiryDate,
        currency,
        dailyRate: Number(dailyRate || 0),
        totalAmount,
        depositAmount: depositAmount.trim()
          ? /\b(IQD)\b|[$€£]/.test(depositAmount.trim())
            ? depositAmount.trim()
            : `${depositAmount.trim()} ${depositCurrency}`
          : '',
        notes: notes.trim(),
        photoMediaId,
      };

      if (editingBooking) {
        const {
          vehicleId: _v,
          regNo: _r,
          brand: _b,
          group: _g,
          color: _c,
          modelYear: _m,
          ...editableFields
        } = payload;
        await updateBooking(uid, editingBooking.id, editableFields);
        await onRecordAudit?.('booking', t.auditEdit, `#${editingBooking.bookingNo}`, lesseeName.trim());
        const updated: Booking = { ...editingBooking, ...editableFields };
        onNotify(`${t.updatedToast} ${editingBooking.bookingNo}`);
        await onRefresh();
        setPrintBookingData({ booking: updated, photoUrl: photoPreview });
        resetForm();
      } else {
        const nextNo = settings.nextBookingNo || 1;
        const { id: newId, bookingNo: actualBookingNo } = await createBooking(
          uid,
          { ...payload, bookingNo: nextNo },
          selectedVehicle.status
        );
        await onRecordAudit?.('booking', t.auditCreate, `#${actualBookingNo} (${selectedVehicle.regNo})`, lesseeName.trim());
        const created: Booking = {
          id: newId,
          ownerId: uid,
          bookingNo: actualBookingNo,
          status: 'active',
          ...payload,
        };
        onNotify(`${t.createdToast} ${actualBookingNo}`);
        await onRefresh();
        setPrintBookingData({ booking: created, photoUrl: photoPreview });
        resetForm();
      }
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.saveErr), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelBooking = async (b: Booking) => {
    try {
      const car = vehicles.find((v) => v.id === b.vehicleId);
      await updateBookingStatus(uid, b, 'cancelled', car?.status, car?.activeContractId);
      await onRecordAudit?.('booking', t.auditCancel, `#${b.bookingNo}`, b.lesseeName);
      onNotify(`${t.cancelledToast} ${b.bookingNo}`);
      if (editingBooking?.id === b.id) resetForm();
      await onRefresh();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.cancelErr), 'error');
    }
  };

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status === 'active'),
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(b.bookingNo).includes(q) ||
        b.regNo.toLowerCase().includes(q) ||
        b.lesseeName.toLowerCase().includes(q) ||
        (b.phone || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('form')}
            className={`px-3 sm:px-4 min-h-[38px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center ${
              subTab === 'form'
                ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
            }`}
          >
            {editingBooking ? `${t.editBookingTab} #${editingBooking.bookingNo}` : t.newBookingTab}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('list')}
            className={`px-3 sm:px-4 min-h-[38px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center ${
              subTab === 'list'
                ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
            }`}
          >
            {t.listTab} ({activeBookings.length} {t.activeWord})
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {editingBooking && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center justify-center gap-1.5 h-[40px] px-3 text-xs font-semibold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl hover:bg-[var(--theme-surface-tint)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.backToNew}
            </button>
          )}
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      </div>

      {subTab === 'form' && (
        <form onSubmit={handleSaveBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 card-custom p-4 sm:p-5 space-y-4 min-w-0">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--theme-border-soft)]">
              <h3 className="text-sm font-bold text-[var(--theme-heading)]">{t.sectionTitle}</h3>
              <span className="text-xs text-[var(--theme-text-muted)] font-mono-num">
                {t.receiptNoLabel} #{editingBooking ? editingBooking.bookingNo : settings.nextBookingNo}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.selectVehicleLabel}</label>
              <select
                required
                disabled={!!editingBooking}
                value={vehicleId}
                onChange={(e) => handleSelectVehicle(e.target.value)}
                className="hotel-select w-full px-3 py-2 text-sm disabled:opacity-60"
              >
                <option value="">{t.selectVehiclePh}</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.regNo} — {v.brand} {v.group || ''} ({v.color || ''} {v.modelYear || ''})
                    {v.status === 'rented'
                      ? ` ${t.statusRentedTag}`
                      : v.status === 'booked'
                      ? ` ${t.statusBookedTag}`
                      : v.status === 'maintenance'
                      ? ` ${t.statusMaintTag}`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            {dateConflicts.length > 0 && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{t.conflictHeader} ({dateConflicts.length}):</span>
                </div>
                {dateConflicts.slice(0, 3).map((m, idx) => (
                  <div key={idx} className="font-mono-num">
                    • {m.type === 'contract' ? `${t.conflictContract} #${m.refNo}` : `${t.conflictBooking} #${m.refNo}`} — {m.customerName} ({formatDayDate(m.startDate, lang)} → {formatDayDate(m.endDate, lang)})
                  </div>
                ))}
              </div>
            )}

            {selectedVehicle?.status === 'rented' && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">{t.rentedAlertTitle}</div>
                  {rentedWarningContract ? (
                    <div>
                      {t.currentLessee} <span className="font-semibold">{rentedWarningContract.lesseeName}</span> ·{' '}
                      {t.expectedReturn}{' '}
                      <span className="font-mono-num font-bold">
                        {rentedWarningContract.rentalMode === 'days'
                          ? formatDayDate(rentedWarningContract.endDateTime, lang)
                          : rentedWarningContract.endDateTime}
                      </span>
                    </div>
                  ) : (
                    <div>{t.rentedAlertFallback}</div>
                  )}
                </div>
              </div>
            )}

            {selectedVehicle && (
              <div className="hotel-subtle-box grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 text-xs">
                <div>
                  <span className="text-[var(--theme-text-muted)]">{t.brandLabel}</span>{' '}
                  <span className="font-semibold">{selectedVehicle.brand}</span>
                </div>
                <div>
                  <span className="text-[var(--theme-text-muted)]">{t.groupLabel}</span>{' '}
                  <span className="font-semibold">{selectedVehicle.group || '—'}</span>
                </div>
                <div>
                  <span className="text-[var(--theme-text-muted)]">{t.colorYearLabel}</span>{' '}
                  <span className="font-semibold">
                    {selectedVehicle.color || '—'} {selectedVehicle.modelYear || ''}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.lesseeLabel}</label>
                <input
                  required
                  type="text"
                  value={lesseeName}
                  onChange={(e) => setLesseeName(e.target.value)}
                  placeholder={t.lesseePh}
                  className="hotel-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.applicantLabel}</label>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder={t.applicantPh}
                  className="hotel-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.phoneLabel}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0750..."
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.daysLabel}</label>
                <ComboSelectInput
                  type="number"
                  min={1}
                  value={String(days)}
                  onChange={(val) => setDays(Math.max(1, Number(val) || 1))}
                  options={BOOKING_DAYS_PRESETS}
                  inputClassName="font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.startDateLabel}</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.endDateLabel}</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num opacity-85"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.expiryDateLabel}</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.dailyRateLabel}</label>
                <AmountCurrencyComboInput
                  amount={dailyRate}
                  onAmountChange={setDailyRate}
                  currency={currency}
                  onCurrencyChange={setCurrency}
                  placeholder="0.00"
                  ariaLabel={t.dailyRateLabel}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.depositLabel}</label>
                <AmountCurrencyComboInput
                  amount={depositAmount}
                  onAmountChange={setDepositAmount}
                  currency={depositCurrency}
                  onCurrencyChange={setDepositCurrency}
                  placeholder={t.depositPh}
                  ariaLabel={t.depositLabel}
                />
              </div>
            </div>

            <div className="hotel-subtle-box p-3 flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--theme-text-muted)]">{t.totalRentalLabel}</span>
              <span className="font-bold text-lg font-mono-num">
                {formatMoney(totalAmount, currency)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.notesLabel}</label>
              <ComboSelectInput
                value={notes}
                onChange={setNotes}
                options={notePresets}
                placeholder={t.notesPh}
              />
            </div>
          </div>

          <div className="lg:col-span-5 card-custom p-4 sm:p-5 space-y-4 min-w-0">
            <h3 className="text-sm font-bold text-[var(--theme-heading)] pb-2.5 border-b border-[var(--theme-border-soft)]">
              {t.attachmentTitle}
            </h3>

            <div
              className={`hotel-subtle-box border-dashed overflow-hidden flex flex-col items-center justify-center min-h-[210px] ${
                photoPreview ? 'p-0' : 'p-4'
              }`}
            >
              {photoPreview ? (
                <div className="relative w-full bg-slate-100 dark:bg-slate-900/60">
                  <img
                    src={photoPreview}
                    alt={t.attachmentAlt}
                    className="w-full h-56 object-contain object-center p-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoPreview('');
                      setPhotoChanged(true);
                    }}
                    className="w-full py-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold bg-[var(--app-surface)] border-t border-[var(--theme-border-soft)] hover:underline"
                  >
                    {t.removeImg}
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <CalendarClock className="w-8 h-8 opacity-45 mx-auto" />
                  <p className="text-xs text-[var(--theme-text-muted)]">{t.attachmentHint}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWebcamOpen(true)}
                className="inline-flex items-center justify-center gap-2 h-[40px] px-3 text-xs font-semibold btn-grad-teal rounded-xl"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.cameraBtn}</span>
              </button>
              <label className="inline-flex items-center justify-center gap-2 h-[40px] px-3 text-xs font-semibold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl cursor-pointer hover:bg-[var(--theme-surface-tint)]">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{photoPreview ? t.changePhoto : t.uploadPhoto}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            <div className="pt-3 border-t border-[var(--theme-border-soft)] flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={saving}
                className="w-full h-[42px] btn-grad-teal px-5 text-sm disabled:opacity-60 justify-center"
              >
                <Printer className="w-4 h-4" />
                {saving
                  ? t.saving
                  : editingBooking
                  ? t.updatePrintBtn
                  : t.savePrintBtn}
              </button>

              {editingBooking && (
                <button
                  type="button"
                  onClick={() => handleCancelBooking(editingBooking)}
                  className="w-full h-[40px] inline-flex items-center justify-center gap-2 px-4 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl hover:bg-rose-500/20"
                >
                  <XCircle className="w-4 h-4" />
                  {t.cancelThisBooking}
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {subTab === 'list' && (
        <div className="card-custom overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-[var(--theme-border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl w-full sm:w-auto">
              {(
                [
                  { id: 'active', label: t.filterActive },
                  { id: 'converted', label: t.filterConverted },
                  { id: 'cancelled', label: t.filterCancelled },
                  { id: 'all', label: t.filterAll },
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
                className="hotel-input w-full ps-9 pe-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[var(--theme-surface-light)] text-[var(--theme-text-muted)] border-b border-[var(--theme-border-soft)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t.thReceipt}</th>
                  <th className="px-4 py-3 font-semibold">{t.thVehicle}</th>
                  <th className="px-4 py-3 font-semibold">{t.thLessee}</th>
                  <th className="px-4 py-3 font-semibold">{t.thPeriod}</th>
                  <th className="px-4 py-3 font-semibold">{t.thTotalDeposit}</th>
                  <th className="px-4 py-3 font-semibold">{t.thStatus}</th>
                  <th className="px-4 py-3 font-semibold">{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[var(--theme-text-muted)]">
                      {t.emptyList}
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--theme-surface-light)]">
                      <td className="px-4 py-3 font-mono-num font-bold">#{b.bookingNo}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{b.regNo}</div>
                        <div className="text-[var(--theme-text-muted)]">
                          {b.brand} {b.group || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{b.lesseeName}</div>
                        {b.phone && <div className="text-[var(--theme-text-muted)] font-mono-num">{b.phone}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono-num">
                        <div>
                          {b.days} {t.dayWord} · {formatDayDate(b.startDate, lang)}
                        </div>
                        <div className="text-[var(--theme-text-muted)]">{t.untilWord} {formatDayDate(b.endDate, lang)}</div>
                      </td>
                      <td className="px-4 py-3 font-mono-num">
                        <div className="font-semibold">
                          {formatMoney(b.totalAmount, b.currency)}
                        </div>
                        {b.depositAmount && (
                          <div className="text-[var(--theme-text-muted)]">{t.depositPrefix} {b.depositAmount}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {b.status === 'active' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <CalendarClock className="w-3.5 h-3.5" />
                            {getLocalizedBookingStatus('active', lang)}
                          </span>
                        )}
                        {b.status === 'converted' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {getLocalizedBookingStatus('converted', lang)}
                          </span>
                        )}
                        {b.status === 'cancelled' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text-muted)]">
                            <XCircle className="w-3.5 h-3.5" />
                            {getLocalizedBookingStatus('cancelled', lang)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleOpenPrint(b)}
                            className="p-1.5 text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)] hover:bg-[var(--theme-surface-tint)] rounded"
                            title={t.printTitleAttr}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {b.status === 'active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onConvertToContract(b)}
                                className="btn-grad-teal px-2.5 py-1 text-[11px]"
                                title={t.convertTitleAttr}
                              >
                                <FileCheck2 className="w-3.5 h-3.5" />
                                {t.convertBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleLoadEdit(b)}
                                className="p-1.5 text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-primary)] hover:bg-[var(--theme-surface-tint)] rounded"
                                title={t.editTitleAttr}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCancelBooking(b)}
                                className="p-1.5 text-[var(--theme-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded"
                                title={t.cancelTitleAttr}
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <WebcamModal
        open={webcamOpen}
        lang={lang}
        title={t.webcamTitle}
        onClose={() => setWebcamOpen(false)}
        onCapture={(dataUrl) => void handleWebcamCapture(dataUrl)}
      />

      <PrintModal
        open={!!printBookingData}
        lang={lang}
        title={
          printBookingData
            ? `${t.printModalTitle} #${printBookingData.booking.bookingNo}`
            : ''
        }
        language={printLanguage}
        onLanguageChange={handlePrintLanguageChange}
        onClose={() => setPrintBookingData(null)}
      >
        {printBookingData && (
          <PrintableBookingReceipt
            booking={printBookingData.booking}
            settings={settings}
            photoUrl={printBookingData.photoUrl}
            language={printLanguage}
          />
        )}
      </PrintModal>
    </div>
  );
};
