import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  Search,
  Siren,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogCategory,
  Contract,
  Currency,
  InsuranceRecord,
  OfficeSettings,
  SessionActor,
  TrafficFine,
  TrafficFineStatus,
  Vehicle,
} from '../types/rental';
import { formatDayDate } from '../lib/dateUtils';
import {
  formatDateTimeDisplay,
  formatMoney,
  getVehicleDisplayTitle,
  lookupFineResponsibility,
  nowTimeHms,
  todayIsoDate,
} from '../lib/rentalUtils';
import {
  createTrafficFineRecord,
  deleteTrafficFineRecord,
  formatFirestoreActionError,
  updateTrafficFineStatus,
} from '../lib/firestoreService';
import {
  formatDurationLocalized,
  getLocalizedContractStatus,
  getLocalizedFineStatus,
  pickText,
} from '../lib/i18nViews';
import { ConfirmDialog, SectionBackButton } from './ShellComponents';
import { ComboSelectInput } from './ComboSelectInput';
import { FineNoticeModal, type FineNoticeData } from './FineNoticeModal';

const FINE_LOCATION_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'طريق المطار',
    'شارع 60',
    'شارع 40',
    'الطريق السريع',
    'الشارع العام / وسط المدينة',
    'مدخل المحافظة',
    'كاميرا المراقبة الذكية',
  ],
  ku: [
    'رێکا فڕۆکەخانێ',
    'جادا 60 مەتری',
    'جادا 40 مەتری',
    'رێکا سەرەکی / ئۆتۆبان',
    'جادا گشتی / سەنتەرێ باژێری',
    'دەرگەهێ باژێری',
    'کامێرا چاڤدێریێ یا زیرەک',
  ],
  en: [
    'Airport Road',
    '60m Street',
    '40m Street',
    'Highway',
    'Main Street / City Center',
    'City Entrance',
    'Smart Speed Camera',
  ],
};
const FINE_REASON_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'تجاوز السرعة المقررة',
    'قطع الإشارة الضوئية',
    'الوقوف في مكان ممنوع',
    'استخدام الهاتف أثناء القيادة',
    'عدم ربط حزام الأمان',
    'مخالفة المسار / السير بالاتجاه المعاكس',
    'عدم الامتثال للعلامات المرورية',
  ],
  ku: [
    'زێدەڕۆییا لەزاتییا دیارکری',
    'بڕینا گلۆپا سۆر (ترافیک)',
    'راوەستان ل جهێ قەدەغە',
    'بکارهێنانا موبایلێ ل دەمێ شوفێریێ',
    'نەگرێدانا قایشا سلامەتیێ',
    'لادان ژ ڕێڕەوی / هاژۆتنا بەروڤاژی',
    'پێگیرنەبوون ب هێمایێن هاتوچۆ',
  ],
  en: [
    'Speeding violation',
    'Running a red light',
    'Illegal parking',
    'Phone use while driving',
    'Seatbelt violation',
    'Wrong lane / Wrong-way driving',
    'Ignoring traffic signs',
  ],
};
const FINE_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'مخالفة مرصودة بكاميرا المرور الذكية',
    'تم التحقق من توقيت حيازة المركبة بالثانية',
    'مرفق مع وصل دائرة المرور الرسمي',
    'يرجى تسديد الغرامة خلال 48 ساعة',
  ],
  ku: [
    'سەرپێچی ب کامێرا هاتوچۆ یا زیرەک هاتیە تۆمارکرن',
    'دەمێ هەبوونا تورمبێلێ ب چرکە هاتە پشتڕاستکرن',
    'دگەل پسوولا فەرمی یا رێڤەبەریا هاتوچۆ هاتیە هاوپێچکرن',
    'هیڤیدارین غەرامە د ماوێ 48 دەمژمێران دا بهێتە دان',
  ],
  en: [
    'Recorded by smart traffic camera',
    'Vehicle custody timestamp verified to the second',
    'Attached with official traffic department receipt',
    'Please settle the fine within 48 hours',
  ],
};

const FINES_TEXT: Record<
  AppLanguage,
  {
    pageTitle: string;
    pageDesc: string;
    totalFinesKpi: string;
    unpaidKpi: string;
    lookupFormTitle: string;
    nowTimeBtn: string;
    vehicleLabel: string;
    noVehiclesOpt: string;
    dateLabel: string;
    timeLabel: string;
    fineNoLabel: string;
    fineNoPh: string;
    amountLabel: string;
    amountPh: string;
    currencyLabel: string;
    locationLabel: string;
    locationPh: string;
    reasonLabel: string;
    reasonPh: string;
    notesLabel: string;
    notesPh: string;
    billingHeaderPrefix: string;
    billingNone: string;
    billingDeductPrefix: string;
    billingChargeExtra: string;
    saving: string;
    saveFineBtn: string;
    liveMatchTitle: string;
    enterDatePrompt: string;
    lesseeCustodyBanner: string;
    contractPrefix: string;
    phonePrefix: string;
    idPrefix: string;
    availDepositLabel: string;
    contractDatesHeader: string;
    contractDateLabel: string;
    pickupTimeLabel: string;
    agreedReturnLabel: string;
    actualReturnLabel: string;
    swapsNoticeA: string;
    swapsNoticeB: string;
    swapsNoticeSwapIn: string;
    officeCustodyBanner: string;
    officeCustodyDescA: string;
    officeCustodyDescTime: string;
    nearestBeforeTitle: string;
    nearestAfterTitle: string;
    diffLabel: string;
    afterReturnWord: string;
    beforePickupWord: string;
    searchLedgerPh: string;
    filterAll: string;
    emptyLedger: string;
    thFineNo: string;
    thVehiclePlate: string;
    thDateTime: string;
    thRespContract: string;
    thAmount: string;
    thStatus: string;
    thActions: string;
    officeCustodyLabel: string;
    deductedA: string;
    deductedB: string;
    sendNoticeTitle: string;
    msgShortBtn: string;
    markPaidTitle: string;
    deleteTitle: string;
    deleteModalTitle: string;
    deleteModalPrefix: string;
    deleteConfirmBtn: string;
    errSelectVehicle: string;
    errSelectDateTime: string;
    savedNotice: string;
    savedToast: string;
    saveErr: string;
    statusUpdatedToast: string;
    statusErr: string;
    deletedToast: string;
    deleteErr: string;
    auditRecordPrefix: string;
    auditContractPrefix: string;
    auditOfficeCustody: string;
    auditDeletePrefix: string;
    auditAmountPrefix: string;
  }
> = {
  ar: {
    pageTitle: 'الغرامات المرورية',
    pageDesc: 'حدد المركبة وتوقيت المخالفة لمعرفة المسؤول فوراً',
    totalFinesKpi: 'الإجمالي',
    unpaidKpi: 'غير مسددة',
    lookupFormTitle: 'فحص وتسجيل غرامة',
    nowTimeBtn: 'الآن',
    vehicleLabel: 'المركبة *',
    noVehiclesOpt: 'لا توجد مركبات',
    dateLabel: 'التاريخ *',
    timeLabel: 'الوقت *',
    fineNoLabel: 'رقم المخالفة',
    fineNoPh: 'TR-9042',
    amountLabel: 'المبلغ',
    amountPh: '50',
    currencyLabel: 'العملة',
    locationLabel: 'الموقع',
    locationPh: 'طريق المطار',
    reasonLabel: 'المخالفة',
    reasonPh: 'تجاوز السرعة',
    notesLabel: 'ملاحظات',
    notesPh: 'تفاصيل إضافية...',
    billingHeaderPrefix: 'التسوية المالية',
    billingNone: 'تسجيل فقط',
    billingDeductPrefix: 'خصم من التأمين',
    billingChargeExtra: 'إضافة على الذمة',
    saving: 'حفظ...',
    saveFineBtn: 'حفظ الغرامة',
    liveMatchTitle: 'المطابقة الفورية',
    enterDatePrompt: 'اختر المركبة وتوقيت المخالفة لعرض المسؤول.',
    lesseeCustodyBanner: 'بحوزة المستأجر وقت المخالفة',
    contractPrefix: 'العقد:',
    phonePrefix: 'الهاتف:',
    idPrefix: 'الهوية:',
    availDepositLabel: 'رصيد التأمين:',
    contractDatesHeader: 'توقيت العقد:',
    contractDateLabel: 'بداية العقد:',
    pickupTimeLabel: 'الاستلام:',
    agreedReturnLabel: 'الإرجاع المتفق:',
    actualReturnLabel: 'الإرجاع الفعلي:',
    swapsNoticeA: 'شمل',
    swapsNoticeB: 'استبدال',
    swapsNoticeSwapIn: ' (كبديل)',
    officeCustodyBanner: 'بحوزة المكتب وقت المخالفة',
    officeCustodyDescA: 'لا يوجد عقد ساري بتاريخ',
    officeCustodyDescTime: 'الساعة',
    nearestBeforeTitle: 'أقرب عقد قبله:',
    nearestAfterTitle: 'أقرب عقد بعده:',
    diffLabel: 'الفرق:',
    afterReturnWord: 'بعد الإرجاع',
    beforePickupWord: 'قبل التسليم',
    searchLedgerPh: 'بحث...',
    filterAll: 'الكل',
    emptyLedger: 'لا توجد غرامات.',
    thFineNo: 'رقم الغرامة',
    thVehiclePlate: 'المركبة',
    thDateTime: 'التوقيت',
    thRespContract: 'المسؤول',
    thAmount: 'المبلغ',
    thStatus: 'الحالة',
    thActions: 'إجراء',
    officeCustodyLabel: 'حيازة المكتب',
    deductedA: 'خُصم',
    deductedB: 'من التأمين',
    sendNoticeTitle: 'إرسال إشعار',
    msgShortBtn: 'رسالة',
    markPaidTitle: 'تم السداد',
    deleteTitle: 'حذف',
    deleteModalTitle: 'حذف الغرامة',
    deleteModalPrefix: 'حذف الغرامة',
    deleteConfirmBtn: 'حذف',
    errSelectVehicle: 'اختر المركبة أولاً',
    errSelectDateTime: 'حدد التاريخ والوقت',
    savedNotice: 'تم تسجيل الغرامة.',
    savedToast: 'تم تسجيل الغرامة',
    saveErr: 'تعذر الحفظ',
    statusUpdatedToast: 'تم التحديث',
    statusErr: 'تعذر التحديث',
    deletedToast: 'تم الحذف',
    deleteErr: 'تعذر الحذف',
    auditRecordPrefix: 'تسجيل غرامة',
    auditContractPrefix: 'عقد',
    auditOfficeCustody: 'حيازة المكتب',
    auditDeletePrefix: 'حذف غرامة',
    auditAmountPrefix: 'المبلغ:',
  },
  ku: {
    pageTitle: 'غەرامێن هاتوچۆ',
    pageDesc: 'تورمبێل و دەمێ سەرپێچیێ دیاری بکە دا بەرپرس ئێکسەر دیار ببیت',
    totalFinesKpi: 'کۆم',
    unpaidKpi: 'نەهاتینە دان',
    lookupFormTitle: 'پشکنین و تۆمارکرنا غەرامێ',
    nowTimeBtn: 'نوکە',
    vehicleLabel: 'تورمبێل *',
    noVehiclesOpt: 'چ تورمبێل نینن',
    dateLabel: 'ڕۆژ *',
    timeLabel: 'دەم *',
    fineNoLabel: 'ژمارا غەرامێ',
    fineNoPh: 'TR-9042',
    amountLabel: 'پارە',
    amountPh: '50',
    currencyLabel: 'دراڤ',
    locationLabel: 'جهـ',
    locationPh: 'رێکا فڕۆکەخانێ',
    reasonLabel: 'جۆرێ سەرپێچیێ',
    reasonPh: 'زێدەڕۆییا لەزاتیێ',
    notesLabel: 'تێبینی',
    notesPh: 'تێبینی...',
    billingHeaderPrefix: 'رێکخستنا دارایی',
    billingNone: 'تنێ تۆمارکرن',
    billingDeductPrefix: 'بڕین ژ تەئمینێ',
    billingChargeExtra: 'ل سەر قەرزێ گرێبەستێ',
    saving: 'پاراستن...',
    saveFineBtn: 'تۆمارکرن',
    liveMatchTitle: 'ئەنجامێ ئێکسەر',
    enterDatePrompt: 'تورمبێل و دەمێ غەرامێ بنڤیسە.',
    lesseeCustodyBanner: 'ل دەف کرێگری بوو',
    contractPrefix: 'گرێبەست:',
    phonePrefix: 'موبایل:',
    idPrefix: 'ناسنامە:',
    availDepositLabel: 'پارێ تەئمینێ:',
    contractDatesHeader: 'دەمێن گرێبەستێ:',
    contractDateLabel: 'دەستپێکا گرێبەستێ:',
    pickupTimeLabel: 'وەرگرتن:',
    agreedReturnLabel: 'زڤڕاندنا دیارکری:',
    actualReturnLabel: 'زڤڕاندنا ڕاستی:',
    swapsNoticeA: 'هەبوو',
    swapsNoticeB: 'گوهۆڕین',
    swapsNoticeSwapIn: ' (وەکو جێگر)',
    officeCustodyBanner: 'ل دەف نڤێسینگەهێ بوو',
    officeCustodyDescA: 'چ گرێبەست نەبوون ل ڕۆژا',
    officeCustodyDescTime: 'دەمژمێر',
    nearestBeforeTitle: 'نێزیکترین گرێبەست بەری وێ:',
    nearestAfterTitle: 'نێزیکترین گرێبەست پشتی وێ:',
    diffLabel: 'جوداهی:',
    afterReturnWord: 'پشتی زڤڕاندنێ',
    beforePickupWord: 'بەری رادەستکرنێ',
    searchLedgerPh: 'لێگەڕیان...',
    filterAll: 'هەمی',
    emptyLedger: 'چ غەرامە نینن.',
    thFineNo: 'ژمارە',
    thVehiclePlate: 'تورمبێل',
    thDateTime: 'دەم',
    thRespContract: 'بەرپرس',
    thAmount: 'پارە',
    thStatus: 'رەوش',
    thActions: 'كار',
    officeCustodyLabel: 'نڤێسینگەهـ',
    deductedA: 'بڕی',
    deductedB: 'ژ تەئمینێ',
    sendNoticeTitle: 'هنارتنا پەیامێ',
    msgShortBtn: 'پەیام',
    markPaidTitle: 'هاتە دان',
    deleteTitle: 'ژێبرن',
    deleteModalTitle: 'ژێبرنا غەرامێ',
    deleteModalPrefix: 'ژێبرنا غەرامە',
    deleteConfirmBtn: 'ژێبرن',
    errSelectVehicle: 'تورمبێلێ هەلبژێرە',
    errSelectDateTime: 'ڕۆژ و دەمى بنڤیسە',
    savedNotice: 'غەرامە هاتە تۆمارکرن.',
    savedToast: 'هاتە تۆمارکرن',
    saveErr: 'نەهاتە تۆمارکرن',
    statusUpdatedToast: 'هاتە نویکرن',
    statusErr: 'نەهاتە نویکرن',
    deletedToast: 'هاتە ژێبرن',
    deleteErr: 'نەهاتە ژێبرن',
    auditRecordPrefix: 'غەرامە',
    auditContractPrefix: 'گرێبەست',
    auditOfficeCustody: 'نڤێسینگەهـ',
    auditDeletePrefix: 'ژێبرنا غەرامێ',
    auditAmountPrefix: 'پارە:',
  },
  en: {
    pageTitle: 'Traffic Fines',
    pageDesc: 'Pick vehicle and violation time to find the responsible lessee',
    totalFinesKpi: 'Total',
    unpaidKpi: 'Unpaid',
    lookupFormTitle: 'Fine Lookup & Entry',
    nowTimeBtn: 'Now',
    vehicleLabel: 'Vehicle *',
    noVehiclesOpt: 'No vehicles',
    dateLabel: 'Date *',
    timeLabel: 'Time *',
    fineNoLabel: 'Fine #',
    fineNoPh: 'TR-9042',
    amountLabel: 'Amount',
    amountPh: '50',
    currencyLabel: 'Currency',
    locationLabel: 'Location',
    locationPh: 'Airport Road',
    reasonLabel: 'Violation',
    reasonPh: 'Speeding',
    notesLabel: 'Notes',
    notesPh: 'Details...',
    billingHeaderPrefix: 'Billing',
    billingNone: 'Record only',
    billingDeductPrefix: 'Deduct deposit',
    billingChargeExtra: 'Add to balance',
    saving: 'Saving...',
    saveFineBtn: 'Save Fine',
    liveMatchTitle: 'Live Match',
    enterDatePrompt: 'Select vehicle, date & time to check custody.',
    lesseeCustodyBanner: 'In lessee custody at violation time',
    contractPrefix: 'Contract:',
    phonePrefix: 'Phone:',
    idPrefix: 'ID:',
    availDepositLabel: 'Deposit Bal:',
    contractDatesHeader: 'Timeline:',
    contractDateLabel: 'Start:',
    pickupTimeLabel: 'Handover:',
    agreedReturnLabel: 'Due Back:',
    actualReturnLabel: 'Returned:',
    swapsNoticeA: 'Had',
    swapsNoticeB: 'swap(s)',
    swapsNoticeSwapIn: ' (replacement)',
    officeCustodyBanner: 'In office custody at that time',
    officeCustodyDescA: 'No active contract on',
    officeCustodyDescTime: 'at',
    nearestBeforeTitle: 'Previous contract:',
    nearestAfterTitle: 'Next contract:',
    diffLabel: 'Gap:',
    afterReturnWord: 'after return',
    beforePickupWord: 'before pickup',
    searchLedgerPh: 'Search...',
    filterAll: 'All',
    emptyLedger: 'No fines.',
    thFineNo: 'Fine #',
    thVehiclePlate: 'Vehicle',
    thDateTime: 'Date & Time',
    thRespContract: 'Custody',
    thAmount: 'Amount',
    thStatus: 'Status',
    thActions: 'Action',
    officeCustodyLabel: 'Office',
    deductedA: 'Deducted',
    deductedB: 'from deposit',
    sendNoticeTitle: 'Send Notice',
    msgShortBtn: 'Notice',
    markPaidTitle: 'Mark Paid',
    deleteTitle: 'Delete',
    deleteModalTitle: 'Delete Fine',
    deleteModalPrefix: 'Delete fine',
    deleteConfirmBtn: 'Delete',
    errSelectVehicle: 'Select a vehicle',
    errSelectDateTime: 'Set date and time',
    savedNotice: 'Fine recorded.',
    savedToast: 'Fine saved',
    saveErr: 'Save failed',
    statusUpdatedToast: 'Updated',
    statusErr: 'Update failed',
    deletedToast: 'Deleted',
    deleteErr: 'Delete failed',
    auditRecordPrefix: 'Fine',
    auditContractPrefix: 'Contract',
    auditOfficeCustody: 'Office',
    auditDeletePrefix: 'Deleted fine',
    auditAmountPrefix: 'Amount:',
  },
};

interface FinesViewProps {
  uid: string;
  office: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  insuranceRecords: InsuranceRecord[];
  fines: TrafficFine[];
  actor: SessionActor;
  lang?: AppLanguage;
  initialVehicleId?: string;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (category: AuditLogCategory, action: string, target: string, details: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

export function FinesView({
  uid,
  office,
  vehicles,
  contracts,
  insuranceRecords,
  fines,
  actor,
  lang = 'ar',
  initialVehicleId,
  onRefresh,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}: FinesViewProps) {
  const t = pickText(lang, FINES_TEXT);
  const locationPresets = pickText(lang, FINE_LOCATION_PRESETS_I18N);
  const reasonPresets = pickText(lang, FINE_REASON_PRESETS_I18N);
  const notePresets = pickText(lang, FINE_NOTE_PRESETS_I18N);
  const defaultCurrency: Currency = 'IQD';
  const fineCurrency: Currency = 'IQD';

  const [vehicleId, setVehicleId] = useState(initialVehicleId || vehicles[0]?.id || '');
  const [violationDate, setViolationDate] = useState(todayIsoDate());
  const [violationTime, setViolationTime] = useState(nowTimeHms());
  const [fineNo, setFineNo] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [location, setLocation] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [billingMode, setBillingMode] = useState<'none' | 'deduct_deposit' | 'charge_extra'>('none');

  const [statusFilter, setStatusFilter] = useState<'all' | TrafficFineStatus>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TrafficFine | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    fine: FineNoticeData | TrafficFine;
    contractId?: string;
    vehicleId?: string;
  } | null>(null);

  useEffect(() => {
    if (initialVehicleId) setVehicleId(initialVehicleId);
    else if (!vehicleId && vehicles.length > 0) setVehicleId(vehicles[0].id);
  }, [initialVehicleId, vehicles, vehicleId]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || null,
    [vehicles, vehicleId]
  );

  const lookup = useMemo(
    () => lookupFineResponsibility(vehicleId, violationDate, violationTime, contracts),
    [vehicleId, violationDate, violationTime, contracts]
  );

  const matchedContract = lookup.matchedContract;

  const matchedDepositCurrency: Currency =
    matchedContract?.insuranceCurrency || matchedContract?.currency || office.currency || '$';
  const availableDeposit = matchedContract
    ? Math.max(0, Number(matchedContract.insuranceAmount || 0) - Number(matchedContract.depositDeduction || 0))
    : 0;

  const filteredFines = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return fines.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.fineNo.toLowerCase().includes(q) ||
        f.plateNumber.toLowerCase().includes(q) ||
        f.vehicleCode.toLowerCase().includes(q) ||
        (f.matchedCustomerName || '').toLowerCase().includes(q) ||
        (f.reason || '').toLowerCase().includes(q)
      );
    });
  }, [fines, statusFilter, ledgerSearch]);

  const totalPendingAmount = useMemo(
    () => fines.filter((f) => f.status === 'pending' || f.status === 'charged').reduce((sum, f) => sum + (f.amount || 0), 0),
    [fines]
  );

  async function handleSaveFine(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedVehicle) {
      setErrorMsg(t.errSelectVehicle);
      return;
    }
    if (!violationDate || !violationTime) {
      setErrorMsg(t.errSelectDateTime);
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setNotice('');
    try {
      const resolvedFineNo = fineNo.trim() || `TF-${Date.now().toString().slice(-6)}`;
      await createTrafficFineRecord(
        uid,
        {
          fineNo: resolvedFineNo,
          vehicleId: selectedVehicle.id,
          vehicleCode: selectedVehicle.code || selectedVehicle.regNo,
          plateNumber: selectedVehicle.regNo,
          vehicleLabel: getVehicleDisplayTitle(selectedVehicle),
          violationDate,
          violationTime,
          amount: Number(amount) || 0,
          currency: fineCurrency,
          location,
          reason,
          matchedContractId: matchedContract?.id || '',
          matchedContractNo: matchedContract?.contractNo,
          matchedCustomerId: matchedContract?.customerId || '',
          matchedCustomerName: matchedContract?.lesseeName || '',
          matchedCustomerPhone: matchedContract?.phone || '',
          responsibility:
            lookup.status === 'matched_contract' ? 'customer' : 'office_custody',
          status: 'pending',
          deductedFromDeposit: 0,
          notes,
          recordedBy: actor.name,
        },
        contracts,
        insuranceRecords,
        {
          deductFromDeposit: billingMode === 'deduct_deposit',
          chargeToContractExtra: billingMode === 'charge_extra',
          actorName: actor.name,
        }
      );

      if (onRecordAudit) {
        await onRecordAudit(
          'fine',
          `${t.auditRecordPrefix} #${resolvedFineNo}`,
          selectedVehicle.regNo,
          matchedContract
            ? `${t.auditContractPrefix} #${matchedContract.contractNo} (${matchedContract.lesseeName}) - ${amount} ${fineCurrency}`
            : `${t.auditOfficeCustody} - ${amount} ${fineCurrency}`
        );
      }

      await onRefresh();
      setFineNo('');
      setAmount(0);
      setLocation('');
      setReason('');
      setNotes('');
      setBillingMode('none');
      setNotice(t.savedNotice);
      onNotify(t.savedToast);
    } catch (err) {
      const msg = formatFirestoreActionError(err, t.saveErr);
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(fine: TrafficFine, nextStatus: TrafficFineStatus) {
    try {
      await updateTrafficFineStatus(uid, fine.id, nextStatus);
      await onRefresh();
      onNotify(`${t.statusUpdatedToast} #${fine.fineNo}`);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.statusErr), 'error');
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteTrafficFineRecord(uid, deleteTarget.id);
      if (onRecordAudit) {
        await onRecordAudit(
          'fine',
          `${t.auditDeletePrefix} #${deleteTarget.fineNo}`,
          deleteTarget.plateNumber,
          `${t.auditAmountPrefix} ${deleteTarget.amount} ${deleteTarget.currency}`
        );
      }
      await onRefresh();
      setDeleteTarget(null);
      onNotify(t.deletedToast);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.deleteErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  const hasValidTime = Boolean(vehicleId && violationDate && violationTime);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold flex items-center gap-2.5">
            <Siren className="w-6 h-6 text-rose-600" />
            <span>{t.pageTitle}</span>
          </h2>
          <p className="text-sm opacity-75 mt-0.5">
            {t.pageDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          <div className="card-custom px-4 py-2.5 flex items-center gap-4 text-xs">
            <div>
              <div className="opacity-70">{t.totalFinesKpi}</div>
            <div className="font-mono-num font-extrabold text-base">{fines.length}</div>
          </div>
          <div className="h-7 w-px bg-[var(--theme-border-soft)]" />
          <div>
            <div className="opacity-70">{t.unpaidKpi}</div>
            <div className="font-mono-num font-extrabold text-base text-rose-600 dark:text-rose-400">
              {formatMoney(totalPendingAmount, defaultCurrency)}
            </div>
          </div>
          </div>
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      </div>

      {/* Smart Traffic Fine Lookup Panel */}
      <div className="grid lg:grid-cols-12 gap-5">
        <form onSubmit={handleSaveFine} className="lg:col-span-7 card-custom p-4 sm:p-5 space-y-4 min-w-0">
          <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-3">
            <div className="font-display text-base font-extrabold flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--theme-accent-primary)]" />
              <span>{t.lookupFormTitle}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setViolationDate(todayIsoDate());
                setViolationTime(nowTimeHms());
              }}
              className="text-xs font-bold text-[var(--theme-accent-primary)] hover:underline"
            >
              {t.nowTimeBtn}
            </button>
          </div>

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs font-bold text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">{t.vehicleLabel}</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="hotel-select w-full px-3 text-xs font-bold"
            >
              {vehicles.length === 0 && <option value="">{t.noVehiclesOpt}</option>}
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.regNo} — {v.code || v.regNo} ({getVehicleDisplayTitle(v)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-bold mb-1">{t.dateLabel}</label>
              <input
                type="date"
                required
                value={violationDate}
                onChange={(e) => setViolationDate(e.target.value)}
                className="hotel-input w-full px-3 text-sm font-mono-num"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-bold mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-500" />
                <span>{t.timeLabel}</span>
              </label>
              <input
                type="time"
                step="1"
                required
                value={violationTime}
                onChange={(e) => setViolationTime(e.target.value)}
                className="hotel-input w-full px-3 text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">{t.fineNoLabel}</label>
              <input
                type="text"
                placeholder={t.fineNoPh}
                value={fineNo}
                onChange={(e) => setFineNo(e.target.value)}
                className="hotel-input w-full px-3 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t.amountLabel} (IQD)
              </label>
              <div className="flex items-stretch gap-1.5 min-w-0">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={amount || ''}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder={t.amountPh}
                  className="hotel-input flex-1 min-w-0 px-3 text-sm font-mono-num font-semibold"
                />
                <span className="px-3 h-[40px] box-border flex items-center justify-center rounded-[11px] border border-[var(--theme-border-accent)] bg-[var(--theme-surface-light)] text-xs font-extrabold font-mono-num shrink-0">
                  IQD
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">{t.locationLabel}</label>
              <ComboSelectInput
                value={location}
                onChange={setLocation}
                options={locationPresets}
                placeholder={t.locationPh}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{t.reasonLabel}</label>
              <ComboSelectInput
                value={reason}
                onChange={setReason}
                options={reasonPresets}
                placeholder={t.reasonPh}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">{t.notesLabel}</label>
            <ComboSelectInput
              value={notes}
              onChange={setNotes}
              options={notePresets}
              placeholder={t.notesPh}
              inputClassName="py-2"
            />
          </div>

          {matchedContract && amount > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
              <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                {t.billingHeaderPrefix} #{matchedContract.contractNo}:
              </div>
              <div className="grid sm:grid-cols-3 gap-2 text-xs font-bold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="billingMode"
                    checked={billingMode === 'none'}
                    onChange={() => setBillingMode('none')}
                  />
                  <span>{t.billingNone}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="billingMode"
                    checked={billingMode === 'deduct_deposit'}
                    disabled={availableDeposit <= 0}
                    onChange={() => setBillingMode('deduct_deposit')}
                  />
                  <span>
                    {t.billingDeductPrefix} ({formatMoney(availableDeposit, matchedDepositCurrency)})
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="billingMode"
                    checked={billingMode === 'charge_extra'}
                    onChange={() => setBillingMode('charge_extra')}
                  />
                  <span>{t.billingChargeExtra}</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={busy || !selectedVehicle}
              className="btn-grad-primary w-full sm:w-auto h-[42px] px-5 text-xs justify-center"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? t.saving : t.saveFineBtn}</span>
            </button>
          </div>
        </form>

        {/* Live Match Result Card */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <div className="card-custom p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-border-soft)] pb-3">
              <span className="font-display text-base font-extrabold">{t.liveMatchTitle}</span>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--theme-surface-tint)]">
                {formatDateTimeDisplay(violationDate, violationTime, lang)}
              </span>
            </div>

            {!hasValidTime && (
              <div className="hotel-subtle-box p-5 text-center text-xs opacity-75">
                {t.enterDatePrompt}
              </div>
            )}

            {hasValidTime && lookup.status === 'matched_contract' && matchedContract && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 space-y-2">
                  <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-extrabold text-sm">
                    <UserCheck className="w-5 h-5" />
                    <span>{t.lesseeCustodyBanner}</span>
                  </div>
                  <div className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                    {matchedContract.lesseeName}
                  </div>
                  <div className="text-xs font-mono-num space-y-1">
                    <div>
                      {t.contractPrefix} <strong>#{matchedContract.contractNo}</strong> (
                      {getLocalizedContractStatus(matchedContract.status, lang)})
                    </div>
                    <div>{t.phonePrefix} {matchedContract.phone || '—'}</div>
                    <div>{t.idPrefix} {matchedContract.idNo || '—'}</div>
                    <div>
                      {t.availDepositLabel}{' '}
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {formatMoney(availableDeposit, matchedDepositCurrency)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="hotel-subtle-box p-3 text-xs font-mono-num space-y-1.5">
                  <div className="font-bold opacity-80">{t.contractDatesHeader}</div>
                  <div>
                    {t.contractDateLabel}{' '}
                    <strong>{formatDayDate(matchedContract.startDateTime, lang)}</strong>
                  </div>
                  <div>
                    {t.pickupTimeLabel}{' '}
                    <strong>
                      {formatDateTimeDisplay(matchedContract.startDateTime, matchedContract.startTime, lang)}
                    </strong>
                  </div>
                  <div>
                    {t.agreedReturnLabel}{' '}
                    <strong>
                      {formatDateTimeDisplay(matchedContract.endDateTime, matchedContract.endTime, lang)}
                    </strong>
                  </div>
                  {matchedContract.actualReturnDateTime && (
                    <div>
                      {t.actualReturnLabel}{' '}
                      <strong className="text-blue-600 dark:text-blue-400">
                        {formatDateTimeDisplay(
                          matchedContract.actualReturnDateTime,
                          matchedContract.actualReturnTime,
                          lang
                        )}
                      </strong>
                    </div>
                  )}
                  {matchedContract.swapHistory && matchedContract.swapHistory.length > 0 && (
                    <div className="text-amber-700 dark:text-amber-300 font-bold pt-1">
                      {t.swapsNoticeA} {matchedContract.swapHistory.length} {t.swapsNoticeB}
                      {lookup.custodyVia === 'swap_in' ? t.swapsNoticeSwapIn : ''}.
                    </div>
                  )}
                </div>
              </div>
            )}

            {hasValidTime && lookup.status === 'office_custody' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-extrabold text-sm">
                    <Building2 className="w-5 h-5" />
                    <span>{t.officeCustodyBanner}</span>
                  </div>
                  <p className="text-xs opacity-85 leading-relaxed">
                    {t.officeCustodyDescA}{' '}
                    <span className="font-mono-num font-bold">
                      {formatDayDate(violationDate, lang)}
                    </span>{' '}
                    {t.officeCustodyDescTime}{' '}
                    <span className="font-mono-num font-bold">{violationTime}</span>.
                  </p>
                </div>

                {lookup.nearestBefore && (
                  <div className="hotel-subtle-box p-3 text-xs space-y-1">
                    <div className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.nearestBeforeTitle}</span>
                    </div>
                    <div className="font-mono-num">
                      {t.auditContractPrefix} #{lookup.nearestBefore.contract.contractNo} ·{' '}
                      {lookup.nearestBefore.contract.lesseeName}
                    </div>
                    <div className="font-mono-num opacity-75">
                      {t.diffLabel} {formatDurationLocalized(lookup.nearestBefore.diffMs, lang)} {t.afterReturnWord}
                    </div>
                  </div>
                )}

                {lookup.nearestAfter && (
                  <div className="hotel-subtle-box p-3 text-xs space-y-1">
                    <div className="font-bold text-sky-700 dark:text-sky-300">
                      {t.nearestAfterTitle}
                    </div>
                    <div className="font-mono-num">
                      {t.auditContractPrefix} #{lookup.nearestAfter.contract.contractNo} ·{' '}
                      {lookup.nearestAfter.contract.lesseeName}
                    </div>
                    <div className="font-mono-num opacity-75">
                      {t.diffLabel} {formatDurationLocalized(lookup.nearestAfter.diffMs, lang)} {t.beforePickupWord}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fines Ledger */}
      <div className="card-custom overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[var(--theme-border-soft)] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <input
            type="text"
            placeholder={t.searchLedgerPh}
            value={ledgerSearch}
            onChange={(e) => setLedgerSearch(e.target.value)}
            className="hotel-input w-full px-3 text-xs md:w-80"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TrafficFineStatus)}
            className="hotel-select w-full md:w-52 px-3 text-xs font-bold shrink-0"
          >
            <option value="all">{t.filterAll}</option>
            <option value="pending">{getLocalizedFineStatus('pending', lang)}</option>
            <option value="charged">{getLocalizedFineStatus('charged', lang)}</option>
            <option value="paid_by_office">{getLocalizedFineStatus('paid_by_office', lang)}</option>
            <option value="appealed">{getLocalizedFineStatus('appealed', lang)}</option>
          </select>
        </div>

        {filteredFines.length === 0 ? (
          <div className="p-10 text-center text-sm opacity-70">
            {t.emptyLedger}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] font-bold">
                <tr>
                  <th className="py-3 px-4">{t.thFineNo}</th>
                  <th className="py-3 px-4">{t.thVehiclePlate}</th>
                  <th className="py-3 px-4">{t.thDateTime}</th>
                  <th className="py-3 px-4">{t.thRespContract}</th>
                  <th className="py-3 px-4">{t.thAmount}</th>
                  <th className="py-3 px-4">{t.thStatus}</th>
                  <th className="py-3 px-4">{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {filteredFines.map((f) => {
                  const rowCurrency: Currency = 'IQD';
                  return (
                    <tr key={f.id} className="hover:bg-[var(--theme-surface-light)]/60">
                      <td className="py-3 px-4 font-mono-num font-bold">
                        <div>#{f.fineNo}</div>
                        {f.reason && <div className="font-normal opacity-75">{f.reason}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold">{f.vehicleLabel}</div>
                        <div className="font-mono-num opacity-75">{f.plateNumber}</div>
                      </td>
                      <td className="py-3 px-4 font-mono-num font-bold">
                        {formatDateTimeDisplay(f.violationDate, f.violationTime, lang)}
                        {f.location && <div className="font-normal opacity-75">{f.location}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {f.responsibility === 'customer' ? (
                          <div>
                            <div className="font-bold text-rose-600 dark:text-rose-400">
                              {f.matchedCustomerName}
                            </div>
                            <div className="font-mono-num opacity-75">
                              {t.auditContractPrefix} #{f.matchedContractNo} · {f.matchedCustomerPhone}
                            </div>
                          </div>
                        ) : (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {t.officeCustodyLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-num font-extrabold">
                        <div>{formatMoney(f.amount, rowCurrency)}</div>
                        {f.deductedFromDeposit > 0 && (
                          <div className="text-[11px] text-amber-600">
                            {t.deductedA} {formatMoney(f.deductedFromDeposit, rowCurrency)} {t.deductedB}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={f.status}
                          onChange={(e) =>
                            void handleStatusChange(f, e.target.value as TrafficFineStatus)
                          }
                          className="hotel-select px-2.5 text-xs font-bold"
                        >
                          <option value="pending">{getLocalizedFineStatus('pending', lang)}</option>
                          <option value="charged">{getLocalizedFineStatus('charged', lang)}</option>
                          <option value="paid_by_office">
                            {getLocalizedFineStatus('paid_by_office', lang)}
                          </option>
                          <option value="appealed">{getLocalizedFineStatus('appealed', lang)}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewTarget({
                                fine: f,
                                contractId: f.matchedContractId,
                                vehicleId: f.vehicleId,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold"
                            title={t.sendNoticeTitle}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{t.msgShortBtn}</span>
                          </button>
                          {f.status !== 'paid_by_office' && (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(f, 'paid_by_office')}
                              className="p-1.5 rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300"
                              title={t.markPaidTitle}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(f)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10"
                            title={t.deleteTitle}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewTarget && (
        <FineNoticeModal
          open={true}
          office={office}
          fine={previewTarget.fine}
          contract={
            previewTarget.contractId
              ? contracts.find((c) => c.id === previewTarget.contractId) || null
              : null
          }
          vehicle={
            previewTarget.vehicleId
              ? vehicles.find((v) => v.id === previewTarget.vehicleId) || null
              : null
          }
          defaultLang={lang}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        lang={lang}
        title={t.deleteModalTitle}
        description={
          deleteTarget
            ? `${t.deleteModalPrefix} #${deleteTarget.fineNo} (${deleteTarget.plateNumber})؟`
            : ''
        }
        confirmLabel={t.deleteConfirmBtn}
        tone="danger"
        busy={busy}
        onConfirm={() => void executeDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
