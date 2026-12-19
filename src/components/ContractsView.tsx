import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  FileText,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AppLanguage,
  AuditLogCategory,
  Booking,
  Contract,
  Currency,
  Customer,
  ID_TYPES,
  InsuranceRecord,
  NATIONALITIES,
  OfficeSettings,
  PaymentMethod,
  PrintLanguage,
  RentalMode,
  SessionActor,
  Vehicle,
  VehicleStatus,
} from '../types/rental';
import {
  addDaysISO,
  addHoursToTime,
  formatDayDate,
  formatMoney,
  getTodayISO,
} from '../lib/dateUtils';
import {
  compressDataUrl,
  formatDateTimeDisplay,
  normalizeTimeHms,
  nowTimeHms,
} from '../lib/rentalUtils';
import {
  getLocalizedContractStatus,
  getLocalizedPaymentMethod,
  PAYMENT_METHOD_I18N,
  pickText,
} from '../lib/i18nViews';
import {
  cancelRentalContract,
  completeRentalContract,
  createRentalContract,
  fetchMediaDataUrl,
  formatFirestoreActionError,
  replaceContractVehicle,
  saveCustomerRecord,
  saveMediaItem,
  updateActiveContract,
} from '../lib/firestoreService';
import { isOfflineNetworkError } from '../lib/firebase';
import {
  createOutboxOpId,
  enqueueOutboxOperation,
  putCachedMediaOffline,
} from '../lib/offlineSyncEngine';
import { compressImageFile } from '../lib/media';
import { WebcamModal } from './WebcamModal';
import { SectionBackButton } from './ShellComponents';
import { PrintModal } from './PrintModal';
import {
  PrintableContractPaymentReceipt,
  PrintableRentalContract,
  PrintableReturnReceipt,
} from './PrintTemplates';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { captureTableReportToPngAndShare } from '../lib/pngExport';
import {
  CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS,
  getSavedPrintLanguage,
  savePrintLanguage,
} from '../lib/printTranslations';

const FUEL_LEVEL_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['10 لتر', '20 لتر', '30 لتر', '40 لتر', '50 لتر', '60 لتر', '70 لتر', '80 لتر'],
  ku: ['10 ليتر', '20 ليتر', '30 ليتر', '40 ليتر', '50 ليتر', '60 ليتر', '70 ليتر', '80 ليتر'],
  en: ['10 L', '20 L', '30 L', '40 L', '50 L', '60 L', '70 L', '80 L'],
};
const EXTRA_KM_OPTIONS = [
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '1000',
  '2000',
  '3000',
  '4000',
  '5000',
  '6000',
];
const INSURANCE_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'المركبة مؤمنة من قبل المكتب بكل الأحوال',
    'تغطية شاملة داخل المحافظة مع التزام المستأجر بالتحمل',
    'تأمين مسترد بعد التحقق من المخالفات المرورية',
  ],
  ku: [
    'تورمبێل ژ لايێ نڤێسینگەهێ ڤە ب هەمى شێوان هاتيە تەئمينكرن',
    'تەئمينا گشتگير د ناڤ پارێزگەهێ دا دگەل بەرپرسيارييا كرێگرى',
    'تەئمين پشتى پشكنينا غەرامێن هاتوچۆيێ دێ هێتە ڤەگەڕاندن',
  ],
  en: [
    'Vehicle is insured by the office in all cases',
    'Full in-province coverage with lessee deductible',
    'Deposit refunded after traffic fine verification',
  ],
};
const CONTRACT_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'استلام مع كامل الملحقات والعدة الاحتياطية',
    'يُمنع القيادة خارج المحافظة دون موافقة المكتب',
    'تُسلّم المركبة بنفس مستوى النظافة والوقود',
  ],
  ku: [
    'وەرگرتن دگەل هەمى پێداويستى و ئالاڤێن يەدەگ',
    'هاژۆتنا دەرڤەى پارێزگەهێ بێ ڕازيبوونا نڤێسینگەهێ قەدەغە يە',
    'تورمبێل ب هەمان ئاستێ پاقژى و پانزينێ دێ هێتە رادەستكرن',
  ],
  en: [
    'Received with all accessories and spare kit',
    'Driving outside the province without office approval is prohibited',
    'Vehicle must be returned with same cleanliness and fuel level',
  ],
};
const GUARANTOR_RELATION_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['أخ / قريب', 'صديق', 'كفيل عمل', 'شريك', 'أب / ابن'],
  ku: ['برا / كەسوكار', 'هەڤال', 'كەفيلێ كارى', 'هەڤپشك', 'باب / كوڕ'],
  en: ['Brother / Relative', 'Friend', 'Work Guarantor', 'Partner', 'Father / Son'],
};
const DAMAGE_REPORT_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'لا توجد أضرار — المركبة سليمة',
    'خدش سطحي طفيف بالصدام',
    'تحتاج غسيل وتنظيف داخلي',
    'فحص فني وتوثيق ملاحظة',
  ],
  ku: [
    'چ زيان نينن — تورمبێل بێ كێشە يە',
    'خەدشەك سڤك ل سەر بەمبەرى',
    'پێدڤى ب شويشتن و پاقژكرنا ناڤخۆيى يە',
    'پشكنينا هونەرى و تۆماركرنا تێبينيێ',
  ],
  en: [
    'No damage — Vehicle in good condition',
    'Minor surface scratch on bumper',
    'Needs interior wash & cleaning',
    'Technical inspection & note logged',
  ],
};
const SWAP_REASON_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'استبدال مركبة خلال العقد',
    'صيانة دورية أو فحص فني',
    'طلب العميل ترقية أو تغيير الفئة',
    'ملاحظة ميكانيكية طارئة',
  ],
  ku: [
    'گوهۆڕينا تورمبێلێ د دەمێ گرێبەستێ دا',
    'صيانا دەورى يان پشكنينا هونەرى',
    'داخوازا كرێگرى بۆ گوهۆڕينا جۆرێ تورمبێلێ',
    'تێبينييا ميكانيكى يا بلەز',
  ],
  en: [
    'Mid-contract vehicle replacement',
    'Scheduled maintenance or technical check',
    'Customer requested upgrade or category change',
    'Urgent mechanical issue',
  ],
};

const CONTRACTS_TEXT: Record<
  AppLanguage,
  {
    blacklistWarnPrefix: string;
    restoredClientPrefix: string;
    carryToastPrefix: string;
    photoReadErr: string;
    selectVehicleErr: string;
    enterLesseeErr: string;
    paidExceedsErr: string;
    contractUpdatedToast: string;
    contractCreatedToast: string;
    saveContractErr: string;
    swapSuccessToast: string;
    swapErr: string;
    cancelSuccessToast: string;
    cancelErr: string;
    returnSuccessToast: string;
    returnErr: string;
    tabEditPrefix: string;
    tabNewContract: string;
    tabActiveCars: string;
    tabArchive: string;
    openActiveSelectPh: string;
    contractWord: string;
    backToNewBtn: string;
    editBarTitle: string;
    vehicleLbl: string;
    lesseeLbl: string;
    swapVehicleBtn: string;
    returnEndBtn: string;
    cancelContractBtn: string;
    sec1Title: string;
    contractNoLbl: string;
    selectVehicleLbl: string;
    selectVehiclePh: string;
    bookedTag: string;
    brandLbl: string;
    categoryLbl: string;
    colorLbl: string;
    yearLbl: string;
    valueLbl: string;
    plateLbl: string;
    kmOutLbl: string;
    kmOutPh: string;
    kmExtraLbl: string;
    chooseOpt: string;
    fuelOutLbl: string;
    fuelOutPh: string;
    sec2Title: string;
    modeDays: string;
    modeHours: string;
    daysCountLbl: string;
    startDateLbl: string;
    endDateLbl: string;
    exactTimeLbl: string;
    paymentMethodLbl: string;
    hoursCountLbl: string;
    startTimeLbl: string;
    endTimeLbl: string;
    hourRateLbl: string;
    dayRateLbl: string;
    rateCurrencyAria: string;
    paidAmountLbl: string;
    remainingAmountLbl: string;
    totalRentalLbl: string;
    trafficInsuranceTitle: string;
    newDepositBtn: string;
    carryDepositBtn: string;
    carriedFromLbl: string;
    carrySelectLbl: string;
    carrySelectPh: string;
    carryAdoptedLbl: string;
    insuranceAmountLbl: string;
    insuranceCurrencyAria: string;
    quickClausesLbl: string;
    insuranceNoteLbl: string;
    insuranceNotePh: string;
    contractNotesLbl: string;
    contractNotesPh: string;
    sec3Title: string;
    crmSelectPh: string;
    pastClientsPh: string;
    pastClientTag: string;
    clearBtn: string;
    blacklistBannerTitle: string;
    blacklistDefaultReason: string;
    clientPhotoAlt: string;
    clientPhotoPh: string;
    cameraBtn: string;
    fileBtn: string;
    lesseeFullNameLbl: string;
    nationalityLbl: string;
    nationalityPh: string;
    idTypeLbl: string;
    idTypePh: string;
    idNoLbl: string;
    issueDateLbl: string;
    expireDateLbl: string;
    addressLbl: string;
    addressPh: string;
    phoneLbl: string;
    phonePh: string;
    altPhoneLbl: string;
    driverLicenseTitle: string;
    licenseNoLbl: string;
    extraDriverTitle: string;
    namePh: string;
    guarantorTitle: string;
    guarantorNamePh: string;
    guarantorPhonePh: string;
    guarantorRelationPh: string;
    guarantorIdTypePh: string;
    guarantorIdNoPh: string;
    guarantorAddressPh: string;
    cancelBtn: string;
    savingBtn: string;
    saveUpdatePrintBtn: string;
    createPrintBtn: string;
    thContractNo: string;
    thVehicle: string;
    thLessee: string;
    thOut: string;
    thExpectedReturn: string;
    thTotalRemaining: string;
    thInsurance: string;
    thActions: string;
    noActiveCars: string;
    remainingPrefix: string;
    returnActionBtn: string;
    editSwapBtn: string;
    printContractTitle: string;
    archiveSearchPh: string;
    filterAll: string;
    filterActive: string;
    filterCompleted: string;
    filterCancelled: string;
    thDuration: string;
    thTotalAmount: string;
    thStatus: string;
    thPrint: string;
    noArchiveMatch: string;
    unitHour: string;
    unitDay: string;
    printContractShort: string;
    paymentReceiptBtn: string;
    printReturnReceiptBtn: string;
    swapModalTitle: string;
    swapModalDesc1: string;
    swapModalDesc2: string;
    replacementVehicleLbl: string;
    replacementVehiclePh: string;
    prevVehicleStatusLbl: string;
    statusAvailableDirect: string;
    statusCleaning: string;
    statusMaintenance: string;
    swapReasonLbl: string;
    swapReasonPh: string;
    confirmSwapBtn: string;
    returnModalTitle: string;
    remainingRentLbl: string;
    receivedInsuranceLbl: string;
    actualReturnLbl: string;
    postReturnStatusLbl: string;
    statusAvailableRental: string;
    statusMaintenanceCheck: string;
    kmInLbl: string;
    fuelInLbl: string;
    fuelInPh: string;
    paidAtReturnLbl: string;
    extraChargesLbl: string;
    insuranceActionLbl: string;
    dayUnitShort: string;
    holdActionPrefix: string;
    holdActionSuffix: string;
    refundNowOpt: string;
    deductNowOpt: string;
    deductionAmountLbl: string;
    finesAmountLbl: string;
    receiverNameLbl: string;
    damageReportLbl: string;
    damageReportPh: string;
    holdWarningPrefix: string;
    holdWarningSuffix: string;
    executingBtn: string;
    confirmReturnPrintBtn: string;
    printContractTitlePrefix: string;
    printReturnTitlePrefix: string;
    reasonLbl: string;
  }
> = {
  ar: {
    blacklistWarnPrefix: 'تنبيه: عميل محظور!',
    restoredClientPrefix: 'تم الاسترجاع:',
    carryToastPrefix: 'سيتم ترحيل التأمين',
    photoReadErr: 'تعذر قراءة الصورة',
    selectVehicleErr: 'اختر المركبة أولاً',
    enterLesseeErr: 'أدخل اسم المستأجر',
    paidExceedsErr: 'المدفوع يتجاوز الإجمالي',
    contractUpdatedToast: 'تم تحديث العقد #',
    contractCreatedToast: 'تم إنشاء العقد #',
    saveContractErr: 'تعذر حفظ العقد',
    swapSuccessToast: 'تم استبدال المركبة بالعقد',
    swapErr: 'تعذر الاستبدال',
    cancelSuccessToast: 'تم إلغاء العقد',
    cancelErr: 'تعذر الإلغاء',
    returnSuccessToast: 'تم الاسترجاع وإنهاء العقد',
    returnErr: 'تعذر إنهاء العقد',
    tabEditPrefix: 'تعديل العقد',
    tabNewContract: 'عقد جديد',
    tabActiveCars: 'المؤجرة والاسترجاع',
    tabArchive: 'السجل',
    openActiveSelectPh: 'فتح عقد نشط...',
    contractWord: 'عقد',
    backToNewBtn: 'عقد جديد',
    editBarTitle: 'تعديل العقد',
    vehicleLbl: 'المركبة',
    lesseeLbl: 'المستأجر',
    swapVehicleBtn: 'استبدال',
    returnEndBtn: 'استرجاع',
    cancelContractBtn: 'إلغاء العقد',
    sec1Title: '1. المركبة',
    contractNoLbl: 'رقم العقد',
    selectVehicleLbl: 'المركبة *',
    selectVehiclePh: 'اختر مركبة...',
    bookedTag: '[محجوزة]',
    brandLbl: 'الماركة',
    categoryLbl: 'الفئة',
    colorLbl: 'اللون',
    yearLbl: 'الموديل',
    valueLbl: 'القيمة',
    plateLbl: 'اللوحة',
    kmOutLbl: 'العداد (Km)',
    kmOutPh: '45200',
    kmExtraLbl: 'حد Km',
    chooseOpt: 'اختر...',
    fuelOutLbl: 'الوقود (لتر)',
    fuelOutPh: '40 لتر',
    sec2Title: '2. المدة والأجور والتأمين',
    modeDays: 'يومي',
    modeHours: 'ساعي',
    daysCountLbl: 'الأيام *',
    startDateLbl: 'الخروج',
    endDateLbl: 'العودة',
    exactTimeLbl: 'الوقت',
    paymentMethodLbl: 'الدفع',
    hoursCountLbl: 'الساعات *',
    startTimeLbl: 'من الساعة',
    endTimeLbl: 'إلى الساعة',
    hourRateLbl: 'سعر الساعة',
    dayRateLbl: 'اليومي',
    rateCurrencyAria: 'الأجرة والعملة',
    paidAmountLbl: 'المدفوع',
    remainingAmountLbl: 'المتبقي',
    totalRentalLbl: 'الإجمالي:',
    trafficInsuranceTitle: 'التأمينات',
    newDepositBtn: 'تأمين جديد',
    carryDepositBtn: 'ترحيل سابق',
    carriedFromLbl: 'مرحل من',
    carrySelectLbl: 'ترحيل من عقد',
    carrySelectPh: 'اختر العقد...',
    carryAdoptedLbl: 'يُعتمد التأمين المرحّل من',
    insuranceAmountLbl: 'مبلغ التأمين',
    insuranceCurrencyAria: 'التأمين والعملة',
    quickClausesLbl: 'إدراج بنود التأمين القياسية',
    insuranceNoteLbl: 'ملاحظة التأمين',
    insuranceNotePh: 'ملاحظة...',
    contractNotesLbl: 'ملاحظات العقد',
    contractNotesPh: 'ملاحظات...',
    sec3Title: '3. المستأجر والوثائق',
    crmSelectPh: 'من سجل العملاء...',
    pastClientsPh: 'من عقود سابقة...',
    pastClientTag: 'عميل سابق',
    clearBtn: 'تفريغ',
    blacklistBannerTitle: 'تحذير: العميل في القائمة السوداء!',
    blacklistDefaultReason: 'يرجى مراجعة الإدارة قبل التسليم.',
    clientPhotoAlt: 'الصورة',
    clientPhotoPh: 'الصورة',
    cameraBtn: 'كاميرا',
    fileBtn: 'ملف',
    lesseeFullNameLbl: 'اسم المستأجر *',
    nationalityLbl: 'الجنسية',
    nationalityPh: 'عراقي',
    idTypeLbl: 'المستمسك',
    idTypePh: 'جواز سفر',
    idNoLbl: 'رقم المستمسك',
    issueDateLbl: 'الإصدار',
    expireDateLbl: 'النفاذ',
    addressLbl: 'العنوان',
    addressPh: 'دهوك — المركز',
    phoneLbl: 'الجوال',
    phonePh: '07501234567',
    altPhoneLbl: 'جوال بديل',
    driverLicenseTitle: 'رخصة القيادة',
    licenseNoLbl: 'رقم الرخصة',
    extraDriverTitle: 'سائق إضافي (اختياري)',
    namePh: 'الاسم',
    guarantorTitle: 'الكفيل',
    guarantorNamePh: 'اسم الكفيل',
    guarantorPhonePh: 'هاتف الكفيل',
    guarantorRelationPh: 'الصلة',
    guarantorIdTypePh: 'نوع المستمسك',
    guarantorIdNoPh: 'رقم المستمسك',
    guarantorAddressPh: 'العنوان',
    cancelBtn: 'إلغاء',
    savingBtn: 'حفظ...',
    saveUpdatePrintBtn: 'حفظ وطباعة',
    createPrintBtn: 'حفظ وطباعة',
    thContractNo: 'العقد',
    thVehicle: 'المركبة',
    thLessee: 'المستأجر',
    thOut: 'الخروج',
    thExpectedReturn: 'العودة',
    thTotalRemaining: 'الإجمالي / المتبقي',
    thInsurance: 'التأمين',
    thActions: 'إجراء',
    noActiveCars: 'لا توجد عقود سارية.',
    remainingPrefix: 'متبقي:',
    returnActionBtn: 'استرجاع',
    editSwapBtn: 'تعديل',
    printContractTitle: 'طباعة',
    archiveSearchPh: 'بحث...',
    filterAll: 'الكل',
    filterActive: 'نشط',
    filterCompleted: 'منتهي',
    filterCancelled: 'ملغي',
    thDuration: 'المدة',
    thTotalAmount: 'الإجمالي',
    thStatus: 'الحالة',
    thPrint: 'طباعة',
    noArchiveMatch: 'لا توجد نتائج.',
    unitHour: 'ساعة',
    unitDay: 'يوم',
    printContractShort: 'العقد',
    paymentReceiptBtn: 'وصل قبض',
    printReturnReceiptBtn: 'الوصل',
    swapModalTitle: 'استبدال المركبة',
    swapModalDesc1: 'المركبة الحالية',
    swapModalDesc2: 'سيُحفظ سجل الاستبدال لمطابقة الغرامات.',
    replacementVehicleLbl: 'المركبة البديلة',
    replacementVehiclePh: 'اختر البديل...',
    prevVehicleStatusLbl: 'حالة السابقة',
    statusAvailableDirect: 'متاحة',
    statusCleaning: 'غسيل',
    statusMaintenance: 'صيانة',
    swapReasonLbl: 'السبب',
    swapReasonPh: 'سبب الاستبدال',
    confirmSwapBtn: 'تأكيد',
    returnModalTitle: 'استرجاع وإنهاء العقد',
    remainingRentLbl: 'المتبقي:',
    receivedInsuranceLbl: 'التأمين:',
    actualReturnLbl: 'وقت العودة الفعلي',
    postReturnStatusLbl: 'حالة المركبة',
    statusAvailableRental: 'متاحة',
    statusMaintenanceCheck: 'صيانة',
    kmInLbl: 'العداد (Km)',
    fuelInLbl: 'الوقود',
    fuelInPh: 'ممتلئ',
    paidAtReturnLbl: 'المستلم عند الإرجاع',
    extraChargesLbl: 'رسوم إضافية',
    insuranceActionLbl: 'إجراء التأمين',
    dayUnitShort: 'يوم',
    holdActionPrefix: 'حجز',
    holdActionSuffix: 'يوم (سجل التأمينات)',
    refundNowOpt: 'إرجاع فوري',
    deductNowOpt: 'استقطاع وإرجاع الباقي',
    deductionAmountLbl: 'الاستقطاع',
    finesAmountLbl: 'الغرامات (إن وجدت)',
    receiverNameLbl: 'المستلم',
    damageReportLbl: 'الأضرار والملاحظات',
    damageReportPh: 'سليمة',
    holdWarningPrefix: 'سيُسجل في التأمينات للمراجعة بعد',
    holdWarningSuffix: 'يوم.',
    executingBtn: 'تنفيذ...',
    confirmReturnPrintBtn: 'تأكيد وطباعة',
    printContractTitlePrefix: 'العقد',
    printReturnTitlePrefix: 'وصل الاسترجاع -',
    reasonLbl: 'السبب:',
  },
  ku: {
    blacklistWarnPrefix: 'ئاگەهدارى: كرێگر قەدەغەكريە!',
    restoredClientPrefix: 'زانيارى هاتنە زڤڕاندن:',
    carryToastPrefix: 'تەئمين دێ هێتە گواستن',
    photoReadErr: 'وێنە نەهاتە خواندن',
    selectVehicleErr: 'تورمبێلێ هەلبژێرە',
    enterLesseeErr: 'ناڤێ كرێگرى بنڤيسە',
    paidExceedsErr: 'پارێ هاتيە دان زێدەترە',
    contractUpdatedToast: 'گرێبەست هاتە نووكرن #',
    contractCreatedToast: 'گرێبەست هاتە چێكرن #',
    saveContractErr: 'نەهاتە پاراستن',
    swapSuccessToast: 'تورمبێل هاتە گوهۆڕين',
    swapErr: 'نەهاتە گوهۆڕين',
    cancelSuccessToast: 'گرێبەست هاتە هەلوەشاندن',
    cancelErr: 'نەهاتە هەلوەشاندن',
    returnSuccessToast: 'گرێبەست تەمام بوو',
    returnErr: 'نەهاتە تەمامكرن',
    tabEditPrefix: 'دەستكارى',
    tabNewContract: 'گرێبەستا نوو',
    tabActiveCars: 'ب كرێداى و ڤەگەڕاندن',
    tabArchive: 'تۆمار',
    openActiveSelectPh: 'ڤەكرنا گرێبەستا چالاك...',
    contractWord: 'گرێبەست',
    backToNewBtn: 'گرێبەستا نوو',
    editBarTitle: 'دەستكاريا گرێبەستێ',
    vehicleLbl: 'تورمبێل',
    lesseeLbl: 'كرێگر',
    swapVehicleBtn: 'گوهۆڕين',
    returnEndBtn: 'ڤەگەڕاندن',
    cancelContractBtn: 'هەلوەشاندن',
    sec1Title: '1. تورمبێل',
    contractNoLbl: 'ژمارا گرێبەستێ',
    selectVehicleLbl: 'تورمبێل *',
    selectVehiclePh: 'تورمبێلێ هەلبژێرە...',
    bookedTag: '[حەجز]',
    brandLbl: 'ماركە',
    categoryLbl: 'جۆر',
    colorLbl: 'ڕەنگ',
    yearLbl: 'ساڵ',
    valueLbl: 'بها',
    plateLbl: 'تابلۆ',
    kmOutLbl: 'عەداد (Km)',
    kmOutPh: '45200',
    kmExtraLbl: 'سنوورێ Km',
    chooseOpt: 'هەلبژێرە...',
    fuelOutLbl: 'پانزین (لیتر)',
    fuelOutPh: '40 ليتر',
    sec2Title: '2. ماوە، كرێ و تەئمين',
    modeDays: 'ڕۆژانە',
    modeHours: 'دەمژمێران',
    daysCountLbl: 'ڕۆژ *',
    startDateLbl: 'دەرچوون',
    endDateLbl: 'زڤڕاندن',
    exactTimeLbl: 'دەم',
    paymentMethodLbl: 'پارەدان',
    hoursCountLbl: 'دەمژمێر *',
    startTimeLbl: 'دەمژمێرا دەرچوونێ',
    endTimeLbl: 'دەمژمێرا زڤڕاندنێ',
    hourRateLbl: 'كرێيا دەمژمێرێ',
    dayRateLbl: 'ڕۆژانە',
    rateCurrencyAria: 'كرێ و دراڤ',
    paidAmountLbl: 'يێ هاتيە دان',
    remainingAmountLbl: 'مايى',
    totalRentalLbl: 'سەرجەم:',
    trafficInsuranceTitle: 'تەئمينات',
    newDepositBtn: 'تەئمينا نوو',
    carryDepositBtn: 'گواستن ژ يێ بەرێ',
    carriedFromLbl: 'گواستى ژ',
    carrySelectLbl: 'گواستن ژ گرێبەستا',
    carrySelectPh: 'گرێبەستێ هەلبژێرە...',
    carryAdoptedLbl: 'تەئمين هاتە گواستن ژ',
    insuranceAmountLbl: 'بڕێ تەئمينێ',
    insuranceCurrencyAria: 'تەئمين و دراڤ',
    quickClausesLbl: 'زێدەكرنا مەرجێن ستاندارد',
    insuranceNoteLbl: 'تێبينييا تەئمينێ',
    insuranceNotePh: 'تێبينى...',
    contractNotesLbl: 'تێبينيێن گرێبەستێ',
    contractNotesPh: 'تێبينى...',
    sec3Title: '3. كرێگر و بەڵگەنامە',
    crmSelectPh: 'ژ تۆمارا كڕياران...',
    pastClientsPh: 'ژ گرێبەستێن بەرێ...',
    pastClientTag: 'كرێگرێ بەرێ',
    clearBtn: 'ڤالاکرن',
    blacklistBannerTitle: 'ئاگەهدارى: كرێگر د ليستێ رەش دايە!',
    blacklistDefaultReason: 'بەرى رادەستكرنێ دگەل رێڤەبەرى بئاخڤە.',
    clientPhotoAlt: 'وێنە',
    clientPhotoPh: 'وێنە',
    cameraBtn: 'كامێرا',
    fileBtn: 'فايل',
    lesseeFullNameLbl: 'ناڤێ كرێگرى *',
    nationalityLbl: 'نەتەوە',
    nationalityPh: 'عيراقي',
    idTypeLbl: 'ناسنامە',
    idTypePh: 'پاسەپۆرت',
    idNoLbl: 'ژمارا ناسنامێ',
    issueDateLbl: 'دەرچوون',
    expireDateLbl: 'ب سەرڤەچوون',
    addressLbl: 'ناڤونيشان',
    addressPh: 'دهۆك — ناڤەند',
    phoneLbl: 'مۆبايل',
    phonePh: '07501234567',
    altPhoneLbl: 'مۆبايلا دووێ',
    driverLicenseTitle: 'مۆڵەتا هاژۆتنێ',
    licenseNoLbl: 'ژمارا مۆڵەتێ',
    extraDriverTitle: 'شوفێرێ زێدە (ئیختیاری)',
    namePh: 'ناڤ',
    guarantorTitle: 'كەفيل',
    guarantorNamePh: 'ناڤێ كەفيلى',
    guarantorPhonePh: 'مۆبايلا كەفيلى',
    guarantorRelationPh: 'پەيوەندى',
    guarantorIdTypePh: 'ناسناما كەفيلى',
    guarantorIdNoPh: 'ژمارا ناسنامێ',
    guarantorAddressPh: 'ناڤونيشان',
    cancelBtn: 'پاشگەزبوون',
    savingBtn: 'پاراستن...',
    saveUpdatePrintBtn: 'پاراستن و چاپ',
    createPrintBtn: 'پاراستن و چاپ',
    thContractNo: 'گرێبەست',
    thVehicle: 'تورمبێل',
    thLessee: 'كرێگر',
    thOut: 'دەرچوون',
    thExpectedReturn: 'زڤڕاندن',
    thTotalRemaining: 'سەرجەم / مايى',
    thInsurance: 'تەئمين',
    thActions: 'كار',
    noActiveCars: 'چ گرێبەستێن چالاك نينن.',
    remainingPrefix: 'مايى:',
    returnActionBtn: 'ڤەگەڕاندن',
    editSwapBtn: 'گوهۆڕين',
    printContractTitle: 'چاپ',
    archiveSearchPh: 'لێگەڕيان...',
    filterAll: 'هەمى',
    filterActive: 'چالاك',
    filterCompleted: 'تەمام',
    filterCancelled: 'هەلوەشاندى',
    thDuration: 'ماوە',
    thTotalAmount: 'سەرجەم',
    thStatus: 'رەوش',
    thPrint: 'چاپ',
    noArchiveMatch: 'چ ئەنجام نينن.',
    unitHour: 'دەمژمێر',
    unitDay: 'ڕۆژ',
    printContractShort: 'گرێبەست',
    paymentReceiptBtn: 'پسوولا پارەى',
    printReturnReceiptBtn: 'پسوولە',
    swapModalTitle: 'گوهۆڕينا تورمبێلێ',
    swapModalDesc1: 'تورمبێلا نوكە',
    swapModalDesc2: 'دێ د تۆمارێ دا هێتە پاراستن بۆ پشكنينا غەرامان.',
    replacementVehicleLbl: 'تورمبێلا جێگر',
    replacementVehiclePh: 'جێگر هەلبژێرە...',
    prevVehicleStatusLbl: 'رەوشا يا بەرێ',
    statusAvailableDirect: 'بەردەست',
    statusCleaning: 'شويشتن',
    statusMaintenance: 'صيانە',
    swapReasonLbl: 'ئەگەر',
    swapReasonPh: 'ئەگەرێ گوهۆڕينێ',
    confirmSwapBtn: 'پشتڕاستكرن',
    returnModalTitle: 'ڤەگەڕاندن و دووماهيئينان',
    remainingRentLbl: 'مايى:',
    receivedInsuranceLbl: 'تەئمين:',
    actualReturnLbl: 'دەمێ زڤڕاندنێ',
    postReturnStatusLbl: 'رەوشا تورمبێلێ',
    statusAvailableRental: 'بەردەست',
    statusMaintenanceCheck: 'صيانە',
    kmInLbl: 'عەداد (Km)',
    fuelInLbl: 'پانزین',
    fuelInPh: 'پڕ',
    paidAtReturnLbl: 'پارێ وەرگرتى',
    extraChargesLbl: 'پارێ زێدە',
    insuranceActionLbl: 'كارێ تەئمينێ',
    dayUnitShort: 'ڕۆژ',
    holdActionPrefix: 'پاراستن',
    holdActionSuffix: 'ڕۆژ (تۆمارا تەئميناتان)',
    refundNowOpt: 'زڤڕاندنا ئێكسەر',
    deductNowOpt: 'بڕين و زڤڕاندنا مايى',
    deductionAmountLbl: 'بڕين',
    finesAmountLbl: 'غەرامە (ئەگەر هەبن)',
    receiverNameLbl: 'وەرگر',
    damageReportLbl: 'زيان و تێبينى',
    damageReportPh: 'چ زيان نينن',
    holdWarningPrefix: 'دێ ل تەئميناتان هێتە تۆماركرن پشتى',
    holdWarningSuffix: 'ڕۆژان.',
    executingBtn: 'جێبەجێكرن...',
    confirmReturnPrintBtn: 'پشتڕاستكرن و چاپ',
    printContractTitlePrefix: 'گرێبەست',
    printReturnTitlePrefix: 'پسوولا زڤڕاندنێ -',
    reasonLbl: 'ئەگەر:',
  },
  en: {
    blacklistWarnPrefix: 'Alert: Blacklisted customer!',
    restoredClientPrefix: 'Restored:',
    carryToastPrefix: 'Deposit carried over',
    photoReadErr: 'Photo error',
    selectVehicleErr: 'Select a vehicle',
    enterLesseeErr: 'Enter lessee name',
    paidExceedsErr: 'Paid exceeds total',
    contractUpdatedToast: 'Updated #',
    contractCreatedToast: 'Created #',
    saveContractErr: 'Save failed',
    swapSuccessToast: 'Vehicle swapped',
    swapErr: 'Swap failed',
    cancelSuccessToast: 'Contract cancelled',
    cancelErr: 'Cancel failed',
    returnSuccessToast: 'Returned & closed',
    returnErr: 'Return failed',
    tabEditPrefix: 'Edit',
    tabNewContract: 'New Contract',
    tabActiveCars: 'Active & Returns',
    tabArchive: 'History',
    openActiveSelectPh: 'Open active contract...',
    contractWord: 'Contract',
    backToNewBtn: 'New Contract',
    editBarTitle: 'Edit Contract',
    vehicleLbl: 'Vehicle',
    lesseeLbl: 'Lessee',
    swapVehicleBtn: 'Swap',
    returnEndBtn: 'Return',
    cancelContractBtn: 'Cancel',
    sec1Title: '1. Vehicle',
    contractNoLbl: 'Contract #',
    selectVehicleLbl: 'Vehicle *',
    selectVehiclePh: 'Select vehicle...',
    bookedTag: '[Booked]',
    brandLbl: 'Make',
    categoryLbl: 'Model',
    colorLbl: 'Color',
    yearLbl: 'Year',
    valueLbl: 'Value',
    plateLbl: 'Plate',
    kmOutLbl: 'Km Out',
    kmOutPh: '45200',
    kmExtraLbl: 'Km Limit',
    chooseOpt: 'Select...',
    fuelOutLbl: 'Fuel (L)',
    fuelOutPh: '40 L',
    sec2Title: '2. Duration, Rates & Deposit',
    modeDays: 'Daily',
    modeHours: 'Hourly',
    daysCountLbl: 'Days *',
    startDateLbl: 'Pickup',
    endDateLbl: 'Return',
    exactTimeLbl: 'Time',
    paymentMethodLbl: 'Payment',
    hoursCountLbl: 'Hours *',
    startTimeLbl: 'Start Time',
    endTimeLbl: 'End Time',
    hourRateLbl: 'Hourly',
    dayRateLbl: 'Daily',
    rateCurrencyAria: 'Rate & currency',
    paidAmountLbl: 'Paid',
    remainingAmountLbl: 'Balance',
    totalRentalLbl: 'Total:',
    trafficInsuranceTitle: 'Deposit',
    newDepositBtn: 'New Deposit',
    carryDepositBtn: 'Carry Over',
    carriedFromLbl: 'From',
    carrySelectLbl: 'Carry from Contract',
    carrySelectPh: 'Select contract...',
    carryAdoptedLbl: 'Carried from',
    insuranceAmountLbl: 'Deposit',
    insuranceCurrencyAria: 'Deposit & currency',
    quickClausesLbl: 'Add standard deposit terms',
    insuranceNoteLbl: 'Deposit Note',
    insuranceNotePh: 'Note...',
    contractNotesLbl: 'Contract Notes',
    contractNotesPh: 'Notes...',
    sec3Title: '3. Lessee & IDs',
    crmSelectPh: 'From Customers...',
    pastClientsPh: 'From Past Contracts...',
    pastClientTag: 'Returning',
    clearBtn: 'Clear',
    blacklistBannerTitle: 'Warning: Customer is Blacklisted!',
    blacklistDefaultReason: 'Check with management before handover.',
    clientPhotoAlt: 'Photo',
    clientPhotoPh: 'Photo',
    cameraBtn: 'Camera',
    fileBtn: 'File',
    lesseeFullNameLbl: 'Full Name *',
    nationalityLbl: 'Nationality',
    nationalityPh: 'Iraqi',
    idTypeLbl: 'ID Type',
    idTypePh: 'Passport',
    idNoLbl: 'ID #',
    issueDateLbl: 'Issue Date',
    expireDateLbl: 'Expiry Date',
    addressLbl: 'Address',
    addressPh: 'Duhok Center',
    phoneLbl: 'Phone',
    phonePh: '07501234567',
    altPhoneLbl: 'Alt Phone',
    driverLicenseTitle: 'Driver License',
    licenseNoLbl: 'License #',
    extraDriverTitle: 'Extra Driver (Optional)',
    namePh: 'Name',
    guarantorTitle: 'Guarantor',
    guarantorNamePh: 'Name',
    guarantorPhonePh: 'Phone',
    guarantorRelationPh: 'Relation',
    guarantorIdTypePh: 'ID Type',
    guarantorIdNoPh: 'ID #',
    guarantorAddressPh: 'Address',
    cancelBtn: 'Cancel',
    savingBtn: 'Saving...',
    saveUpdatePrintBtn: 'Save & Print',
    createPrintBtn: 'Save & Print',
    thContractNo: '#',
    thVehicle: 'Vehicle',
    thLessee: 'Lessee',
    thOut: 'Out',
    thExpectedReturn: 'Due',
    thTotalRemaining: 'Total / Bal',
    thInsurance: 'Deposit',
    thActions: 'Action',
    noActiveCars: 'No active contracts.',
    remainingPrefix: 'Bal:',
    returnActionBtn: 'Return',
    editSwapBtn: 'Edit',
    printContractTitle: 'Print',
    archiveSearchPh: 'Search...',
    filterAll: 'All',
    filterActive: 'Active',
    filterCompleted: 'Done',
    filterCancelled: 'Cancelled',
    thDuration: 'Term',
    thTotalAmount: 'Total',
    thStatus: 'Status',
    thPrint: 'Print',
    noArchiveMatch: 'No matches.',
    unitHour: 'hr',
    unitDay: 'd',
    printContractShort: 'Contract',
    paymentReceiptBtn: 'Receipt',
    printReturnReceiptBtn: 'Receipt',
    swapModalTitle: 'Swap Vehicle',
    swapModalDesc1: 'Current',
    swapModalDesc2: 'History logged for fine tracking.',
    replacementVehicleLbl: 'New Vehicle',
    replacementVehiclePh: 'Select...',
    prevVehicleStatusLbl: 'Old Status',
    statusAvailableDirect: 'Available',
    statusCleaning: 'Prep',
    statusMaintenance: 'Service',
    swapReasonLbl: 'Reason',
    swapReasonPh: 'Swap reason',
    confirmSwapBtn: 'Confirm',
    returnModalTitle: 'Return Vehicle',
    remainingRentLbl: 'Balance:',
    receivedInsuranceLbl: 'Deposit:',
    actualReturnLbl: 'Return Time',
    postReturnStatusLbl: 'Vehicle Status',
    statusAvailableRental: 'Available',
    statusMaintenanceCheck: 'Service',
    kmInLbl: 'Km In',
    fuelInLbl: 'Fuel In',
    fuelInPh: 'Full',
    paidAtReturnLbl: 'Paid on Return',
    extraChargesLbl: 'Extra Fees',
    insuranceActionLbl: 'Deposit Action',
    dayUnitShort: 'd',
    holdActionPrefix: 'Hold',
    holdActionSuffix: 'days (Deposit Queue)',
    refundNowOpt: 'Refund Full Now',
    deductNowOpt: 'Deduct & Refund Rest',
    deductionAmountLbl: 'Deduction',
    finesAmountLbl: 'Fines (if any)',
    receiverNameLbl: 'Received By',
    damageReportLbl: 'Condition Notes',
    damageReportPh: 'No damage',
    holdWarningPrefix: 'Added to Deposit Queue for',
    holdWarningSuffix: 'days.',
    executingBtn: 'Saving...',
    confirmReturnPrintBtn: 'Confirm & Print',
    printContractTitlePrefix: 'Contract',
    printReturnTitlePrefix: 'Return -',
    reasonLbl: 'Reason:',
  },
};

interface ContractsViewProps {
  uid: string;
  settings: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  insuranceRecords: InsuranceRecord[];
  customers: Customer[];
  actor: SessionActor;
  lang?: AppLanguage;
  prefillBooking: Booking | null;
  prefillVehicleId?: string | null;
  initialReturnContractId?: string | null;
  initialPrintContract?: Contract | null;
  onClearPrefill: () => void;
  onClearPrefillVehicle?: () => void;
  onClearReturnContract?: () => void;
  onClearPrintContract?: () => void;
  onRefresh: () => Promise<void>;
  onOfflineContractSaved?: (
    contract: Contract,
    opts?: {
      isEdit?: boolean;
      isReturn?: boolean;
      nextVehicleStatus?: Vehicle['status'];
      customerToAdd?: Customer;
    }
  ) => void;
  onRecordAudit?: (
    category: AuditLogCategory,
    action: string,
    target: string,
    details: string
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

export const ContractsView: React.FC<ContractsViewProps> = ({
  uid,
  settings,
  vehicles,
  contracts,
  bookings,
  insuranceRecords,
  customers,
  actor,
  lang = 'ar',
  prefillBooking,
  prefillVehicleId,
  initialReturnContractId,
  initialPrintContract,
  onClearPrefill,
  onClearPrefillVehicle,
  onClearReturnContract,
  onClearPrintContract,
  onRefresh,
  onOfflineContractSaved,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}) => {
  const t = pickText(lang, CONTRACTS_TEXT);
  const fuelPresets = pickText(lang, FUEL_LEVEL_PRESETS_I18N);
  const insuranceNotePresets = pickText(lang, INSURANCE_NOTE_PRESETS_I18N);
  const contractNotePresets = pickText(lang, CONTRACT_NOTE_PRESETS_I18N);
  const guarantorRelationPresets = pickText(lang, GUARANTOR_RELATION_PRESETS_I18N);
  const damageReportPresets = pickText(lang, DAMAGE_REPORT_PRESETS_I18N);
  const swapReasonPresets = pickText(lang, SWAP_REASON_PRESETS_I18N);
  const [subTab, setSubTab] = useState<'form' | 'active' | 'archive'>('form');
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [convertingBooking, setConvertingBooking] = useState<Booking | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');

  // Vehicle & Rental State
  const [vehicleId, setVehicleId] = useState('');
  const [rentalMode, setRentalMode] = useState<RentalMode>('days');
  const [durationCount, setDurationCount] = useState(1);
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(addDaysISO(getTodayISO(), 1));
  const [startTime, setStartTime] = useState(() => nowTimeHms());
  const [endTime, setEndTime] = useState(() => addHoursToTime(nowTimeHms(), 1));

  // Vehicle Condition
  const [kmOut, setKmOut] = useState('');
  const [kmExtra, setKmExtra] = useState('');
  const [fuelOut, setFuelOut] = useState('');

  // Lessee Info
  const [lesseeName, setLesseeName] = useState('');
  const [nationality, setNationality] = useState('عراقي');
  const [idType, setIdType] = useState('جواز سفر');
  const [idNo, setIdNo] = useState('');
  const [idIssueDate, setIdIssueDate] = useState('');
  const [idExpireDate, setIdExpireDate] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');

  // License & Extra Driver
  const [licenseNo, setLicenseNo] = useState('');
  const [licenseIssueDate, setLicenseIssueDate] = useState('');
  const [licenseExpireDate, setLicenseExpireDate] = useState('');
  const [extraDriverName, setExtraDriverName] = useState('');
  const [extraDriverLicenseNo, setExtraDriverLicenseNo] = useState('');
  const [extraDriverIssueDate, setExtraDriverIssueDate] = useState('');
  const [extraDriverExpireDate, setExtraDriverExpireDate] = useState('');

  // Guarantor
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorRelation, setGuarantorRelation] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');
  const [guarantorIdType, setGuarantorIdType] = useState('بطاقة وطنية');
  const [guarantorIdNo, setGuarantorIdNo] = useState('');
  const [guarantorAddress, setGuarantorAddress] = useState('');

  // Pricing & Insurance
  const [currency, setCurrency] = useState<Currency>(settings.currency || '$');
  const [unitRate, setUnitRate] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [insuranceAmount, setInsuranceAmount] = useState('');
  const [insuranceCurrency, setInsuranceCurrency] = useState<Currency>(settings.currency || '$');
  const [insuranceNote, setInsuranceNote] = useState('');
  const [earlyReturnClause, setEarlyReturnClause] = useState('');
  const [contractNotes, setContractNotes] = useState('');
  const [quickClauses, setQuickClauses] = useState(false);

  // Carry-over Insurance
  const [insuranceSource, setInsuranceSource] = useState<'new' | 'carry'>('new');
  const [carryRecordId, setCarryRecordId] = useState('');
  const [carriedFromContractNo, setCarriedFromContractNo] = useState('');

  // Photos
  const [clientPhotoPreview, setClientPhotoPreview] = useState('');
  const [clientPhotoChanged, setClientPhotoChanged] = useState(false);
  const [existingClientPhotoId, setExistingClientPhotoId] = useState('');
  const [frontRegUrl, setFrontRegUrl] = useState('');
  const [backRegUrl, setBackRegUrl] = useState('');
  const [webcamOpen, setWebcamOpen] = useState(false);

  // Replace Vehicle Modal
  const [replaceTargetId, setReplaceTargetId] = useState('');
  const [replaceOldStatus, setReplaceOldStatus] = useState<'available' | 'cleaning' | 'maintenance'>('available');
  const [replaceReason, setReplaceReason] = useState(swapReasonPresets[0]);
  const [replaceModalOpen, setReplaceModalOpen] = useState(false);

  // Return Checkout Modal
  const [returnTarget, setReturnTarget] = useState<Contract | null>(null);
  const [returnPaidCurrency, setReturnPaidCurrency] = useState<Currency>(settings.currency || '$');
  const [returnExtraCurrency, setReturnExtraCurrency] = useState<Currency>(settings.currency || '$');
  const [returnDeductionCurrency, setReturnDeductionCurrency] = useState<Currency>(settings.currency || '$');
  const [returnFinesCurrency, setReturnFinesCurrency] = useState<Currency>(settings.currency || '$');
  const [returnForm, setReturnForm] = useState({
    actualReturnDateTime: '',
    kmIn: '',
    fuelIn: '',
    damageReport: '',
    finesAmount: '',
    receiverName: '',
    extraCharges: '',
    extraChargesNote: '',
    paidAtReturn: '',
    paymentMethod: 'cash' as PaymentMethod,
    depositAction: 'hold' as 'hold' | 'refund_now' | 'deduct_now',
    depositDeduction: '',
    nextVehicleStatus: 'available' as VehicleStatus,
  });

  // Archive & Filters
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveStatus, setArchiveStatus] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [saving, setSaving] = useState(false);

  // Print State
  const [printContractData, setPrintContractData] = useState<{
    contract: Contract;
    clientPhotoUrl: string;
    frontRegUrl: string;
    backRegUrl: string;
    includeTerms: boolean;
    trilingualTerms: boolean;
  } | null>(null);
  const [printReturnData, setPrintReturnData] = useState<{
    contract: Contract;
    reviewDate: string;
  } | null>(null);
  const [printPaymentReceiptData, setPrintPaymentReceiptData] = useState<{
    contract: Contract;
  } | null>(null);
  const [sharingReceiptPng, setSharingReceiptPng] = useState(false);
  const [printLanguage, setPrintLanguage] = useState<PrintLanguage>(() => getSavedPrintLanguage());

  const handlePrintLanguageChange = (lang: PrintLanguage) => {
    setPrintLanguage(lang);
    savePrintLanguage(lang);
  };

  const handleSharePaymentReceiptPng = async (contract: Contract) => {
    setSharingReceiptPng(true);
    try {
      const localRt =
        printLanguage === 'ku'
          ? CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.ku
          : CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.ar;
      const enRt = CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS.en;
      const isLtr = printLanguage === 'en';
      const bi = (loc: string, en: string) => (isLtr ? en : `${loc} / ${en}`);
      const currency = contract.currency || settings.currency || '$';
      const extraCharges = Number(contract.extraCharges || 0);
      const grandTotal = Number(contract.totalAmount || 0) + extraCharges;
      const paidAmount = Number(contract.paidAmount || 0);
      const remainingAmount = Math.max(0, Number(contract.remainingAmount ?? grandTotal - paidAmount));
      const officeTitle =
        printLanguage === 'ku'
          ? settings.officeNameKu || settings.officeNameAr
          : printLanguage === 'en'
            ? settings.officeNameEn || settings.officeNameAr
            : settings.officeNameAr;
      const vehicleTitle = [contract.brand, contract.group, contract.modelYear]
        .filter(Boolean)
        .join(' ');
      const durationUnit = isLtr
        ? contract.rentalMode === 'hours'
          ? enRt.hoursUnit
          : enRt.daysUnit
        : contract.rentalMode === 'hours'
          ? `${localRt.hoursUnit} / ${enRt.hoursUnit}`
          : `${localRt.daysUnit} / ${enRt.daysUnit}`;
      const startLabel =
        contract.rentalMode === 'hours'
          ? formatDateTimeDisplay(contract.startDateTime, contract.startTime, printLanguage)
          : formatDayDate(contract.startDateTime, printLanguage);
      const endLabel =
        contract.rentalMode === 'hours'
          ? formatDateTimeDisplay(contract.endDateTime, contract.endTime, printLanguage)
          : formatDayDate(contract.endDateTime, printLanguage);

      const rows: string[][] = [
        [bi(localRt.lesseeNameLabel, enRt.lesseeNameLabel), contract.lesseeName || '—'],
        [bi(localRt.vehicleTypeLabel, enRt.vehicleTypeLabel), [vehicleTitle, contract.color].filter(Boolean).join(' · ') || '—'],
        [bi(localRt.regNoLabel, enRt.regNoLabel), contract.regNo || '—'],
        [bi(localRt.durationLabel, enRt.durationLabel), `${contract.durationCount} ${durationUnit} (${startLabel} → ${endLabel})`],
        [
          bi(
            contract.rentalMode === 'hours' ? localRt.unitRateHourlyLabel : localRt.unitRateDailyLabel,
            contract.rentalMode === 'hours' ? enRt.unitRateHourlyLabel : enRt.unitRateDailyLabel
          ),
          formatMoney(contract.unitRate, currency),
        ],
        [bi(localRt.totalAmountLabel, enRt.totalAmountLabel), formatMoney(contract.totalAmount, currency)],
      ];
      if (extraCharges > 0) {
        rows.push([
          bi(localRt.extraChargesLabel, enRt.extraChargesLabel),
          formatMoney(extraCharges, currency),
        ]);
      }
      rows.push([bi(localRt.paidAmountLabel, enRt.paidAmountLabel), formatMoney(paidAmount, currency)]);
      rows.push([bi(localRt.remainingAmountLabel, enRt.remainingAmountLabel), formatMoney(remainingAmount, currency)]);
      if (Number(contract.insuranceAmount || 0) > 0) {
        rows.push([
          bi(localRt.insuranceAmountLabel, enRt.insuranceAmountLabel),
          formatMoney(contract.insuranceAmount, contract.insuranceCurrency || currency),
        ]);
      }
      if (contract.paymentMethod) {
        rows.push([
          bi(localRt.paymentMethodLabel, enRt.paymentMethodLabel),
          isLtr
            ? getLocalizedPaymentMethod(contract.paymentMethod, 'en')
            : `${getLocalizedPaymentMethod(contract.paymentMethod, printLanguage)} / ${getLocalizedPaymentMethod(contract.paymentMethod, 'en')}`,
        ]);
      }

      const subtitleLines = [
        `${officeTitle}${settings.phones ? ` · ${settings.phones}` : ''}`,
        `${bi(localRt.receiptNoLabel, enRt.receiptNoLabel)}: #${contract.contractNo} · ${bi(localRt.contractDateLabel, enRt.contractDateLabel)}: ${formatDayDate(contract.startDateTime, printLanguage)}`,
      ];

      const ok = await captureTableReportToPngAndShare({
        title: bi(localRt.title, enRt.title),
        subtitleLines,
        summaryBoxes: [
          { label: bi(localRt.summaryTotal, enRt.summaryTotal), value: formatMoney(grandTotal, currency) },
          { label: bi(localRt.summaryPaid, enRt.summaryPaid), value: formatMoney(paidAmount, currency) },
          { label: bi(localRt.summaryRemaining, enRt.summaryRemaining), value: formatMoney(remainingAmount, currency) },
        ],
        headers: [bi(localRt.colItem, enRt.colItem), bi(localRt.colDetail, enRt.colDetail)],
        rows,
        footerRow: [
          bi(localRt.lessorTitle, enRt.lessorTitle),
          [settings.managerName, contract.createdBy ? `(${contract.createdBy})` : '']
            .filter(Boolean)
            .join(' '),
        ],
        logoUrl: settings.logoUrl,
        lang: printLanguage,
        fileName: `receipt-contract-${contract.contractNo}.png`,
        whatsappPhone: contract.phone || undefined,
        openWhatsappAfterDownload: Boolean(contract.phone),
      });
      if (ok) {
        onNotify(
          pickText(lang, {
            ar: 'تم تصدير وصل القبض بصيغة PNG',
            ku: 'پسوولا پارەى ب PNG هاتە دەرئێخستن',
            en: 'Payment receipt exported as PNG',
          })
        );
      }
    } finally {
      setSharingReceiptPng(false);
    }
  };

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.status === 'available' || v.status === 'booked'),
    [vehicles]
  );

  const activeContracts = useMemo(
    () => contracts.filter((c) => c.status === 'active'),
    [contracts]
  );

  const pendingInsuranceRecords = useMemo(
    () => insuranceRecords.filter((r) => r.status === 'pending' && r.depositAmount > 0),
    [insuranceRecords]
  );

  const uniquePastClients = useMemo(() => {
    const map = new Map<string, Contract>();
    for (const c of [...contracts].reverse()) {
      const name = c.lesseeName.trim();
      if (name) map.set(name, c);
    }
    return Array.from(map.values());
  }, [contracts]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || null,
    [vehicles, vehicleId]
  );

  const selectedCustomer = useMemo(() => {
    if (selectedCustomerId) {
      const byId = customers.find((c) => c.id === selectedCustomerId);
      if (byId) return byId;
    }
    const cleanName = lesseeName.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanId = idNo.trim().toLowerCase();
    if (!cleanName && !cleanPhone && !cleanId) return null;
    return (
      customers.find(
        (c) =>
          (cleanId && (c.nationalId || '').trim().toLowerCase() === cleanId) ||
          (cleanPhone && (c.phone || '').trim() === cleanPhone) ||
          (cleanName && c.fullName.trim().toLowerCase() === cleanName)
      ) || null
    );
  }, [customers, selectedCustomerId, lesseeName, phone, idNo]);

  const totalAmount = useMemo(() => {
    const rate = Number(unitRate || 0);
    return Math.max(0, rate * Math.max(0, durationCount));
  }, [unitRate, durationCount]);

  const remainingAmount = useMemo(() => {
    const paid = Number(paidAmount || 0);
    return Math.max(0, totalAmount - paid);
  }, [totalAmount, paidAmount]);

  // Auto-calculate return date or time
  useEffect(() => {
    if (rentalMode === 'days') {
      setEndDate(addDaysISO(startDate, durationCount));
    } else {
      setEndTime(addHoursToTime(startTime, durationCount));
    }
  }, [rentalMode, startDate, startTime, durationCount]);

  // Load vehicle images when vehicle changes
  useEffect(() => {
    if (!selectedVehicle) {
      setFrontRegUrl('');
      setBackRegUrl('');
      return;
    }
    let mounted = true;
    async function loadRegPics() {
      const [f, b] = await Promise.all([
        selectedVehicle?.frontRegMediaId
          ? fetchMediaDataUrl(uid, selectedVehicle.frontRegMediaId)
          : Promise.resolve(''),
        selectedVehicle?.backRegMediaId
          ? fetchMediaDataUrl(uid, selectedVehicle.backRegMediaId)
          : Promise.resolve(''),
      ]);
      if (mounted) {
        setFrontRegUrl(f);
        setBackRegUrl(b);
      }
    }
    void loadRegPics();
    return () => {
      mounted = false;
    };
  }, [selectedVehicle, uid]);

  // Prefill from booking conversion
  useEffect(() => {
    if (!prefillBooking) return;
    resetForm();
    setConvertingBooking(prefillBooking);
    setSubTab('form');
    setVehicleId(prefillBooking.vehicleId);
    const v = vehicles.find((item) => item.id === prefillBooking.vehicleId);
    if (v) {
      setKmOut(v.currentKm || '');
      setFuelOut(v.currentFuel || '');
    }
    setLesseeName(prefillBooking.lesseeName);
    setPhone(prefillBooking.phone || '');
    setDurationCount(prefillBooking.days || 1);
    setStartDate(prefillBooking.startDate || getTodayISO());
    setCurrency(prefillBooking.currency || '$');
    setUnitRate(prefillBooking.dailyRate ? String(prefillBooking.dailyRate) : '');
    onClearPrefill();
  }, [prefillBooking, vehicles, onClearPrefill]);

  // Prefill from vehicle selection (from dashboard / vehicle detail modal)
  useEffect(() => {
    if (!prefillVehicleId) return;
    resetForm();
    setSubTab('form');
    const v = vehicles.find((item) => item.id === prefillVehicleId);
    if (v) {
      setVehicleId(v.id);
      setKmOut(v.currentKm || '');
      setFuelOut(v.currentFuel || '');
      if (v.defaultDailyRate) setUnitRate(String(v.defaultDailyRate));
      if (v.defaultCurrency) setCurrency(v.defaultCurrency);
    }
    onClearPrefillVehicle?.();
  }, [prefillVehicleId, vehicles, onClearPrefillVehicle]);

  // Open return checkout modal from dashboard / vehicle detail modal
  useEffect(() => {
    if (!initialReturnContractId) return;
    const target = contracts.find((c) => c.id === initialReturnContractId);
    if (target) {
      setSubTab('active');
      openReturnModal(target);
    }
    onClearReturnContract?.();
  }, [initialReturnContractId, contracts, onClearReturnContract]);

  // Auto-open replacement contract print preview after swapping from dashboard / vehicle modal
  useEffect(() => {
    if (!initialPrintContract) return;
    setSubTab('active');
    void openPrintForContract(initialPrintContract);
    onClearPrintContract?.();
  }, [initialPrintContract, onClearPrintContract]);

  const resetForm = () => {
    setEditingContract(null);
    setConvertingBooking(null);
    setSelectedCustomerId('');
    setVehicleId('');
    setRentalMode('days');
    setDurationCount(1);
    const today = getTodayISO();
    setStartDate(today);
    setEndDate(addDaysISO(today, 1));
    const curHms = nowTimeHms();
    setStartTime(curHms);
    setEndTime(addHoursToTime(curHms, 1));
    setKmOut('');
    setKmExtra('');
    setFuelOut('');
    setLesseeName('');
    setNationality('عراقي');
    setIdType('جواز سفر');
    setIdNo('');
    setIdIssueDate('');
    setIdExpireDate('');
    setAddress('');
    setPhone('');
    setAltPhone('');
    setLicenseNo('');
    setLicenseIssueDate('');
    setLicenseExpireDate('');
    setExtraDriverName('');
    setExtraDriverLicenseNo('');
    setExtraDriverIssueDate('');
    setExtraDriverExpireDate('');
    setGuarantorName('');
    setGuarantorRelation('');
    setGuarantorPhone('');
    setGuarantorIdType('بطاقة وطنية');
    setGuarantorIdNo('');
    setGuarantorAddress('');
    setCurrency(settings.currency || '$');
    setUnitRate('');
    setPaidAmount('');
    setPaymentMethod('cash');
    setInsuranceAmount('');
    setInsuranceCurrency(settings.currency || '$');
    setInsuranceNote('');
    setEarlyReturnClause('');
    setContractNotes('');
    setQuickClauses(false);
    setInsuranceSource('new');
    setCarryRecordId('');
    setCarriedFromContractNo('');
    setClientPhotoPreview('');
    setClientPhotoChanged(false);
    setExistingClientPhotoId('');
  };

  const handleSelectVehicle = (id: string) => {
    setVehicleId(id);
    const v = vehicles.find((item) => item.id === id);
    if (v) {
      setKmOut(v.currentKm || '');
      setFuelOut(v.currentFuel || '');
      if (v.defaultDailyRate && !unitRate) {
        setUnitRate(String(v.defaultDailyRate));
      }
      if (v.defaultCurrency) {
        setCurrency(v.defaultCurrency);
      }
    }
  };

  const handleSelectCrmCustomer = async (custId: string) => {
    const match = customers.find((c) => c.id === custId);
    if (!match) return;
    setSelectedCustomerId(match.id);
    setLesseeName(match.fullName);
    setNationality(match.nationality || 'عراقي');
    setIdType(match.idType || 'جواز سفر');
    setIdNo(match.nationalId || '');
    setIdIssueDate(match.idIssueDate || '');
    setIdExpireDate(match.idExpiryDate || '');
    setAddress(match.address || '');
    setPhone(match.phone || '');
    setAltPhone(match.phone2 || '');
    setLicenseNo(match.licenseNumber || '');
    setLicenseIssueDate(match.licenseIssueDate || '');
    setLicenseExpireDate(match.licenseExpiry || '');
    if (match.photoMediaId) {
      setExistingClientPhotoId(match.photoMediaId);
      const url = await fetchMediaDataUrl(uid, match.photoMediaId);
      setClientPhotoPreview(url);
      setClientPhotoChanged(false);
    } else if (match.photoUrl) {
      setClientPhotoPreview(match.photoUrl);
      setClientPhotoChanged(false);
    }
    if (match.isBlacklisted) {
      onNotify(`${t.blacklistWarnPrefix} (${match.fullName})`, 'error');
    } else {
      onNotify(`${t.restoredClientPrefix} ${match.fullName}`);
    }
  };

  const handleSelectPastClient = async (clientName: string) => {
    const match = uniquePastClients.find((c) => c.lesseeName === clientName);
    if (!match) return;
    setSelectedCustomerId(match.customerId || '');
    setLesseeName(match.lesseeName);
    setNationality(match.nationality || 'عراقي');
    setIdType(match.idType || 'جواز سفر');
    setIdNo(match.idNo || '');
    setIdIssueDate(match.idIssueDate || '');
    setIdExpireDate(match.idExpireDate || '');
    setAddress(match.address || '');
    setPhone(match.phone || '');
    setAltPhone(match.altPhone || '');
    setLicenseNo(match.licenseNo || '');
    setLicenseIssueDate(match.licenseIssueDate || '');
    setLicenseExpireDate(match.licenseExpireDate || '');
    if (match.clientPhotoMediaId) {
      setExistingClientPhotoId(match.clientPhotoMediaId);
      const url = await fetchMediaDataUrl(uid, match.clientPhotoMediaId);
      setClientPhotoPreview(url);
      setClientPhotoChanged(false);
    }
    onNotify(`${t.restoredClientPrefix} ${match.lesseeName}`);
  };

  const handleLoadContractToEdit = async (c: Contract) => {
    setEditingContract(c);
    setSubTab('form');
    setVehicleId(c.vehicleId);
    setRentalMode(c.rentalMode);
    setDurationCount(c.durationCount);
    if (c.rentalMode === 'days') {
      setStartDate(c.startDateTime);
      setEndDate(c.endDateTime);
    } else {
      setStartTime(c.startDateTime);
      setEndTime(c.endDateTime);
    }
    setKmOut(c.kmOut || '');
    setKmExtra(c.kmExtra || '');
    setFuelOut(c.fuelOut || '');
    setLesseeName(c.lesseeName);
    setNationality(c.nationality || 'عراقي');
    setIdType(c.idType || 'جواز سفر');
    setIdNo(c.idNo || '');
    setIdIssueDate(c.idIssueDate || '');
    setIdExpireDate(c.idExpireDate || '');
    setAddress(c.address || '');
    setPhone(c.phone || '');
    setAltPhone(c.altPhone || '');
    setLicenseNo(c.licenseNo || '');
    setLicenseIssueDate(c.licenseIssueDate || '');
    setLicenseExpireDate(c.licenseExpireDate || '');
    setExtraDriverName(c.extraDriverName || '');
    setExtraDriverLicenseNo(c.extraDriverLicenseNo || '');
    setExtraDriverIssueDate(c.extraDriverIssueDate || '');
    setExtraDriverExpireDate(c.extraDriverExpireDate || '');
    setGuarantorName(c.guarantorName || '');
    setGuarantorRelation(c.guarantorRelation || '');
    setGuarantorPhone(c.guarantorPhone || '');
    setGuarantorIdType(c.guarantorIdType || 'بطاقة وطنية');
    setGuarantorIdNo(c.guarantorIdNo || '');
    setGuarantorAddress(c.guarantorAddress || '');
    setCurrency(c.currency);
    setUnitRate(c.unitRate !== undefined ? String(c.unitRate) : '');
    setPaidAmount(c.paidAmount !== undefined ? String(c.paidAmount) : '');
    setPaymentMethod(c.paymentMethod || 'cash');
    setSelectedCustomerId(c.customerId || '');
    if (c.startTime) setStartTime(normalizeTimeHms(c.startTime));
    setInsuranceAmount(c.insuranceAmount !== undefined ? String(c.insuranceAmount) : '');
    setInsuranceCurrency(c.insuranceCurrency || c.currency);
    setInsuranceNote(c.insuranceNote || '');
    setEarlyReturnClause(c.earlyReturnClause || '');
    setContractNotes(c.contractNotes || '');
    setCarriedFromContractNo(c.carriedFromContractNo || '');
    setInsuranceSource('new');
    setCarryRecordId('');
    setExistingClientPhotoId(c.clientPhotoMediaId || '');
    setClientPhotoChanged(false);
    if (c.clientPhotoMediaId) {
      const url = await fetchMediaDataUrl(uid, c.clientPhotoMediaId);
      setClientPhotoPreview(url);
    } else {
      setClientPhotoPreview('');
    }
  };

  const handleCarryInsurance = (recordId: string) => {
    setCarryRecordId(recordId);
    const rec = pendingInsuranceRecords.find((r) => r.id === recordId);
    if (!rec) {
      setCarriedFromContractNo('');
      setInsuranceAmount('');
      setInsuranceCurrency(settings.currency || '$');
      return;
    }
    setInsuranceAmount(String(rec.depositAmount));
    setInsuranceCurrency(rec.depositCurrency);
    setCarriedFromContractNo(String(rec.contractNo));
    onNotify(`${t.carryToastPrefix} (${rec.depositAmount} ${rec.depositCurrency}) #${rec.contractNo}`);
  };

  const handleSwitchInsuranceSource = (nextSource: 'new' | 'carry') => {
    setInsuranceSource(nextSource);
    if (nextSource === 'new') {
      setCarryRecordId('');
      setCarriedFromContractNo('');
    } else if (!carryRecordId) {
      setInsuranceAmount('');
      setCarriedFromContractNo('');
    }
  };

  const handleToggleQuickClauses = (checked: boolean) => {
    setQuickClauses(checked);
    if (checked) {
      setInsuranceNote('المركبة مؤمنة من قبل المكتب بكل الأحوال');
      setEarlyReturnClause('عند عودة المركبة قبل مدة انتهاء العقد يسقط حق المطالبة بباقي مبلغ الإيجار');
    } else {
      setInsuranceNote('');
      setEarlyReturnClause('');
    }
  };

  const handleClientFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 560, 0.7);
      setClientPhotoPreview(compressed);
      setClientPhotoChanged(true);
    } catch {
      onNotify(t.photoReadErr, 'error');
    }
    e.target.value = '';
  };

  const openPrintForContract = async (
    c: Contract,
    includeTerms = false,
    trilingualTerms = false
  ) => {
    const [cUrl, fUrl, bUrl] = await Promise.all([
      c.clientPhotoMediaId ? fetchMediaDataUrl(uid, c.clientPhotoMediaId) : Promise.resolve(''),
      c.frontRegMediaId ? fetchMediaDataUrl(uid, c.frontRegMediaId) : Promise.resolve(''),
      c.backRegMediaId ? fetchMediaDataUrl(uid, c.backRegMediaId) : Promise.resolve(''),
    ]);
    setPrintContractData({
      contract: c,
      clientPhotoUrl: cUrl,
      frontRegUrl: fUrl,
      backRegUrl: bUrl,
      includeTerms,
      trilingualTerms,
    });
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) {
      onNotify(t.selectVehicleErr, 'error');
      return;
    }
    if (!lesseeName.trim()) {
      onNotify(t.enterLesseeErr, 'error');
      return;
    }
    const paidNum = Number(paidAmount || 0);
    if (paidNum > totalAmount) {
      onNotify(t.paidExceedsErr, 'error');
      return;
    }

    const isBrowserOffline = () =>
      typeof navigator !== 'undefined' && navigator.onLine === false;

    setSaving(true);
    try {
      let clientMediaId = existingClientPhotoId;
      if (clientPhotoChanged) {
        if (clientPhotoPreview) {
          if (isBrowserOffline()) {
            const offlineMediaId = createOutboxOpId('med');
            await putCachedMediaOffline(`priv:${uid}:${offlineMediaId}`, clientPhotoPreview);
            clientMediaId = offlineMediaId;
          } else {
            try {
              clientMediaId = await saveMediaItem(uid, 'client_photo', clientPhotoPreview);
            } catch (mediaErr) {
              if (isOfflineNetworkError(mediaErr)) {
                const offlineMediaId = createOutboxOpId('med');
                await putCachedMediaOffline(`priv:${uid}:${offlineMediaId}`, clientPhotoPreview);
                clientMediaId = offlineMediaId;
              } else {
                throw mediaErr;
              }
            }
          }
        } else {
          clientMediaId = '';
        }
      }

      const startVal = rentalMode === 'days' ? startDate : startTime;
      const endVal = rentalMode === 'days' ? endDate : endTime;
      const normalizedStartTime = normalizeTimeHms(startTime, nowTimeHms());
      const normalizedEndTime =
        rentalMode === 'days'
          ? normalizeTimeHms(startTime, '18:00:00')
          : (() => {
              const parts = normalizedStartTime.split(':').map(Number);
              const d = new Date();
              d.setHours(parts[0] || 0, parts[1] || 0, parts[2] || 0, 0);
              d.setTime(d.getTime() + Math.max(1, durationCount) * 3600 * 1000);
              return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
            })();

      const commonPayload = {
        rentalMode,
        vehicleId: selectedVehicle.id,
        vehicleCode: selectedVehicle.code || selectedVehicle.regNo,
        regNo: selectedVehicle.regNo,
        brand: selectedVehicle.brand,
        group: selectedVehicle.group || '',
        color: selectedVehicle.color || '',
        modelYear: selectedVehicle.modelYear || '',
        vehicleValue: selectedVehicle.vehicleValue || '',
        chassisNo: selectedVehicle.chassisNo || '',
        kmOut: kmOut.trim(),
        kmExtra: kmExtra.trim(),
        fuelOut: fuelOut.trim(),
        customerId: selectedCustomer?.id || selectedCustomerId || undefined,
        lesseeName: lesseeName.trim(),
        nationality: nationality.trim(),
        idType: idType.trim(),
        idNo: idNo.trim(),
        idIssueDate: idIssueDate.trim(),
        idExpireDate: idExpireDate.trim(),
        address: address.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim(),
        licenseNo: licenseNo.trim(),
        licenseIssueDate: licenseIssueDate.trim(),
        licenseExpireDate: licenseExpireDate.trim(),
        extraDriverName: extraDriverName.trim(),
        extraDriverLicenseNo: extraDriverLicenseNo.trim(),
        extraDriverIssueDate: extraDriverIssueDate.trim(),
        extraDriverExpireDate: extraDriverExpireDate.trim(),
        guarantorName: guarantorName.trim(),
        guarantorRelation: guarantorRelation.trim(),
        guarantorPhone: guarantorPhone.trim(),
        guarantorIdType: guarantorIdType.trim(),
        guarantorIdNo: guarantorIdNo.trim(),
        guarantorAddress: guarantorAddress.trim(),
        durationCount,
        startDateTime: startVal,
        endDateTime: endVal,
        startTime: normalizedStartTime,
        endTime: normalizedEndTime,
        currency,
        unitRate: Number(unitRate || 0),
        totalAmount,
        paidAmount: paidNum,
        remainingAmount,
        paymentMethod,
        createdBy: actor.name,
        insuranceAmount: Number(insuranceAmount || 0),
        insuranceCurrency,
        insuranceNote: insuranceNote.trim(),
        earlyReturnClause: earlyReturnClause.trim(),
        contractNotes: contractNotes.trim(),
        carriedFromContractNo: carriedFromContractNo.trim(),
        clientPhotoMediaId: clientMediaId,
        frontRegMediaId: selectedVehicle.frontRegMediaId || '',
        backRegMediaId: selectedVehicle.backRegMediaId || '',
      };

      if (editingContract) {
        const {
          vehicleId: _v,
          vehicleCode: _vc,
          regNo: _r,
          brand: _b,
          group: _g,
          color: _c,
          modelYear: _m,
          vehicleValue: _vv,
          chassisNo: _ch,
          frontRegMediaId: _f,
          backRegMediaId: _bk,
          ...editableFields
        } = commonPayload;
        const updatedContract: Contract = {
          ...editingContract,
          ...editableFields,
        };

        const queueEditOffline = async () => {
          await enqueueOutboxOperation({
            uid,
            kind: 'update_contract',
            entityId: editingContract.id,
            summary: `#${editingContract.contractNo} · ${editingContract.regNo} — ${lesseeName.trim()}`,
            payload: {
              updates: editableFields,
              baseContract: editingContract,
            },
          });
          onOfflineContractSaved?.(updatedContract, { isEdit: true });
          onNotify(
            pickText(lang, {
              ar: `تم حفظ تعديل العقد #${editingContract.contractNo} محلياً وسيتم إرساله تلقائياً عند عودة الاتصال.`,
              ku: `دەستكاريكرنا گرێبەستێ #${editingContract.contractNo} ب ناڤخۆيى هاتە پاراستن و دەمێ تۆڕ ڤەگەڕيت دێ هێتە هنارتن.`,
              en: `Contract #${editingContract.contractNo} edit saved offline and will sync automatically when online.`,
            })
          );
          setPrintContractData({
            contract: updatedContract,
            clientPhotoUrl: clientPhotoPreview,
            frontRegUrl,
            backRegUrl,
            includeTerms: false,
            trilingualTerms: false,
          });
          resetForm();
        };

        if (isBrowserOffline()) {
          await queueEditOffline();
          return;
        }

        try {
          await updateActiveContract(uid, editingContract.id, editableFields, editingContract);
        } catch (saveErr) {
          if (isOfflineNetworkError(saveErr)) {
            await queueEditOffline();
            return;
          }
          throw saveErr;
        }

        await onRecordAudit?.(
          'contract',
          'تعديل عقد إيجار',
          `عقد #${editingContract.contractNo}`,
          `${editingContract.regNo} — ${lesseeName.trim()}`
        );
        onNotify(`${t.contractUpdatedToast}${editingContract.contractNo}`);
        await onRefresh();
        setPrintContractData({
          contract: updatedContract,
          clientPhotoUrl: clientPhotoPreview,
          frontRegUrl,
          backRegUrl,
          includeTerms: false,
          trilingualTerms: false,
        });
        resetForm();
      } else {
        const nextNo = settings.nextContractNo || 1;
        const bookingToConvert =
          convertingBooking ||
          bookings.find(
            (b) =>
              b.status === 'active' &&
              (b.id === selectedVehicle.activeContractId || b.vehicleId === selectedVehicle.id)
          );
        const deterministicContractId = createOutboxOpId('con');

        const queueCreateOffline = async () => {
          await enqueueOutboxOperation({
            uid,
            kind: 'create_contract',
            entityId: deterministicContractId,
            summary: `${selectedVehicle.regNo} — ${lesseeName.trim()} (${formatMoney(totalAmount, currency)})`,
            payload: {
              contractData: {
                ...commonPayload,
                contractNo: nextNo,
              },
              transferredFromInsuranceId: carryRecordId || undefined,
              convertingBookingId: bookingToConvert?.id,
              nextPaymentNo: settings.nextPaymentNo || 3001,
              actorName: actor.name,
            },
          });
          const localContract: Contract = {
            id: deterministicContractId,
            ownerId: uid,
            contractNo: nextNo,
            status: 'active',
            ...commonPayload,
          };
          const localCustomer: Customer | undefined =
            !selectedCustomer && lesseeName.trim()
              ? {
                  id: createOutboxOpId('cust'),
                  ownerId: uid,
                  fullName: lesseeName.trim(),
                  phone: phone.trim(),
                  phone2: altPhone.trim() || undefined,
                  photoMediaId: clientMediaId || undefined,
                  idType: idType.trim() || undefined,
                  nationalId: idNo.trim() || undefined,
                  idIssueDate: idIssueDate.trim() || undefined,
                  idExpiryDate: idExpireDate.trim() || undefined,
                  licenseNumber: licenseNo.trim() || undefined,
                  licenseIssueDate: licenseIssueDate.trim() || undefined,
                  licenseExpiry: licenseExpireDate.trim() || undefined,
                  address: address.trim() || undefined,
                  nationality: nationality.trim() || undefined,
                  isBlacklisted: false,
                  totalRentals: 1,
                }
              : undefined;
          onOfflineContractSaved?.(localContract, {
            isEdit: false,
            customerToAdd: localCustomer,
          });
          onNotify(
            pickText(lang, {
              ar: 'تم حفظ العقد محلياً في وضع دون إنترنت — سيتم تثبيت الرقم التسلسلي الرسمي والمزامنة تلقائياً عند عودة الاتصال.',
              ku: 'گرێبەست ب ناڤخۆيى ل دۆخێ بێ ئينتەرنێت هاتە پاراستن — دەمێ تۆڕ ڤەگەڕيت دێ ب خۆكارى هێتە هەڤدەمكرن.',
              en: 'Contract saved offline — the official sequential number will be assigned automatically upon sync.',
            })
          );
          setPrintContractData({
            contract: localContract,
            clientPhotoUrl: clientPhotoPreview,
            frontRegUrl,
            backRegUrl,
            includeTerms: false,
            trilingualTerms: false,
          });
          resetForm();
        };

        if (isBrowserOffline()) {
          await queueCreateOffline();
          return;
        }

        let createdId = deterministicContractId;
        let actualContractNo = nextNo;
        try {
          const res = await createRentalContract(
            uid,
            {
              ...commonPayload,
              contractNo: nextNo,
            },
            carryRecordId || undefined,
            bookingToConvert?.id,
            {
              contractId: deterministicContractId,
              nextPaymentNo: settings.nextPaymentNo || 3001,
              actorName: actor.name,
            }
          );
          createdId = res.id;
          actualContractNo = res.contractNo;
        } catch (saveErr) {
          if (isOfflineNetworkError(saveErr)) {
            await queueCreateOffline();
            return;
          }
          throw saveErr;
        }

        // Auto-sync new customer into CRM if not already registered
        if (!selectedCustomer && lesseeName.trim()) {
          await saveCustomerRecord(uid, {
            fullName: lesseeName.trim(),
            phone: phone.trim(),
            phone2: altPhone.trim() || undefined,
            photoMediaId: clientMediaId || undefined,
            idType: idType.trim() || undefined,
            nationalId: idNo.trim() || undefined,
            idIssueDate: idIssueDate.trim() || undefined,
            idExpiryDate: idExpireDate.trim() || undefined,
            licenseNumber: licenseNo.trim() || undefined,
            licenseIssueDate: licenseIssueDate.trim() || undefined,
            licenseExpiry: licenseExpireDate.trim() || undefined,
            address: address.trim() || undefined,
            nationality: nationality.trim() || undefined,
            isBlacklisted: false,
            totalRentals: 1,
          }).catch(() => {});
        } else if (selectedCustomer) {
          await saveCustomerRecord(
            uid,
            {
              ...selectedCustomer,
              totalRentals: (selectedCustomer.totalRentals || 0) + 1,
            },
            selectedCustomer.id
          ).catch(() => {});
        }

        await onRecordAudit?.(
          'contract',
          'إنشاء عقد إيجار جديد',
          `عقد #${actualContractNo}`,
          `${selectedVehicle.regNo} — ${lesseeName.trim()} (${formatMoney(totalAmount, currency)})`
        );

        const createdContract: Contract = {
          id: createdId,
          ownerId: uid,
          contractNo: actualContractNo,
          status: 'active',
          ...commonPayload,
        };

        onNotify(`${t.contractCreatedToast}${actualContractNo}`);
        await onRefresh();
        setPrintContractData({
          contract: createdContract,
          clientPhotoUrl: clientPhotoPreview,
          frontRegUrl,
          backRegUrl,
          includeTerms: false,
          trilingualTerms: false,
        });
        resetForm();
      }
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.saveContractErr), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReplaceVehicleConfirm = async () => {
    if (!editingContract || !replaceTargetId) return;
    const newCar = vehicles.find((v) => v.id === replaceTargetId);
    if (!newCar) return;
    try {
      const updatedContract = await replaceContractVehicle(uid, editingContract, newCar, {
        oldVehicleNextStatus: replaceOldStatus,
        reason: replaceReason.trim() || swapReasonPresets[0],
        swappedAtDate: getTodayISO(),
        swappedAtTime: nowTimeHms(),
      });
      await onRecordAudit?.(
        'contract',
        'استبدال مركبة في عقد',
        `عقد #${editingContract.contractNo}`,
        `من ${editingContract.regNo} إلى ${newCar.regNo}`
      );
      setReplaceModalOpen(false);
      setReplaceTargetId('');
      onNotify(`${t.swapSuccessToast} #${editingContract.contractNo} → ${newCar.regNo}`);
      resetForm();
      await onRefresh();
      void openPrintForContract(updatedContract);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.swapErr), 'error');
    }
  };

  const handleCancelContractConfirm = async () => {
    if (!editingContract) return;
    try {
      await cancelRentalContract(uid, editingContract);
      await onRecordAudit?.(
        'contract',
        'إلغاء عقد إيجار',
        `عقد #${editingContract.contractNo}`,
        `${editingContract.regNo} — ${editingContract.lesseeName}`
      );
      onNotify(`${t.cancelSuccessToast} (#${editingContract.contractNo})`);
      resetForm();
      await onRefresh();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.cancelErr), 'error');
    }
  };

  const openReturnModal = (c: Contract) => {
    const baseCur = c.currency || settings.currency || '$';
    const insCur = c.insuranceCurrency || baseCur;
    setReturnTarget(c);
    setReturnPaidCurrency(baseCur);
    setReturnExtraCurrency(baseCur);
    setReturnDeductionCurrency(insCur);
    setReturnFinesCurrency(baseCur);
    setReturnForm({
      actualReturnDateTime: `${getTodayISO()} ${nowTimeHms()}`,
      kmIn: c.kmOut || '',
      fuelIn: c.fuelOut || '',
      damageReport: '',
      finesAmount: '',
      receiverName: actor.name || settings.managerName || '',
      extraCharges: '',
      extraChargesNote: '',
      paidAtReturn: c.remainingAmount ? String(c.remainingAmount) : '',
      paymentMethod: c.paymentMethod || 'cash',
      depositAction: (c.insuranceAmount || 0) > 0 ? 'hold' : 'refund_now',
      depositDeduction: '',
      nextVehicleStatus: 'available',
    });
  };

  const handleCompleteContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    setSaving(true);
    try {
      const holdDays = settings.depositHoldDays ?? 20;
      const extraChargesNum = Number(returnForm.extraCharges || 0);
      const paidAtReturnNum = Number(returnForm.paidAtReturn || 0);
      const depositDeductionNum = Number(returnForm.depositDeduction || 0);
      const returnTime = nowTimeHms();
      const rawFines = returnForm.finesAmount.trim();
      const serializedFines = rawFines
        ? /\b(IQD)\b|[$€£]/.test(rawFines)
          ? rawFines
          : `${rawFines} ${returnFinesCurrency}`
        : '';
      const currencyNotes: string[] = [];
      if (extraChargesNum > 0 && returnExtraCurrency !== returnTarget.currency) {
        currencyNotes.push(`عملة الرسوم الإضافية: ${extraChargesNum} ${returnExtraCurrency}`);
      }
      const insBaseCurrency = returnTarget.insuranceCurrency || returnTarget.currency;
      if (
        returnForm.depositAction === 'deduct_now' &&
        depositDeductionNum > 0 &&
        returnDeductionCurrency !== insBaseCurrency
      ) {
        currencyNotes.push(`عملة الاستقطاع: ${depositDeductionNum} ${returnDeductionCurrency}`);
      }
      const finalExtraNote = [returnForm.extraChargesNote.trim(), ...currencyNotes]
        .filter(Boolean)
        .join(' · ');

      const returnDetails = {
        actualReturnDateTime: returnForm.actualReturnDateTime,
        actualReturnTime: returnTime,
        kmIn: returnForm.kmIn,
        fuelIn: returnForm.fuelIn,
        damageReport: returnForm.damageReport,
        finesAmount: serializedFines,
        receiverName: returnForm.receiverName,
        extraCharges: extraChargesNum,
        extraChargesNote: finalExtraNote,
        paidAtReturn: paidAtReturnNum,
        paidAtReturnCurrency: returnPaidCurrency,
        paymentMethod: returnForm.paymentMethod,
        depositAction: returnForm.depositAction,
        depositDeduction: depositDeductionNum,
        nextVehicleStatus: returnForm.nextVehicleStatus,
      };
      const returnOptions = {
        depositHoldDays: holdDays,
        nextPaymentNo: settings.nextPaymentNo || 3001,
        actorName: actor.name,
      };
      const completedCopy: Contract = {
        ...returnTarget,
        status: 'completed',
        actualReturnDateTime: returnForm.actualReturnDateTime,
        actualReturnTime: returnTime,
        kmIn: returnForm.kmIn,
        fuelIn: returnForm.fuelIn,
        damageReport: returnForm.damageReport,
        finesAmount: serializedFines,
        receiverName: returnForm.receiverName,
        extraCharges: extraChargesNum,
        extraChargesNote: finalExtraNote,
      };
      const reviewDate = addDaysISO(getTodayISO(), holdDays);

      const queueReturnOffline = async () => {
        await enqueueOutboxOperation({
          uid,
          kind: 'complete_return',
          entityId: returnTarget.id,
          summary: `#${returnTarget.contractNo} · ${returnTarget.regNo} — ${returnTarget.lesseeName}`,
          payload: {
            contract: returnTarget,
            returnDetails,
            options: returnOptions,
          },
        });
        onOfflineContractSaved?.(completedCopy, {
          isReturn: true,
          nextVehicleStatus: returnForm.nextVehicleStatus,
        });
        setReturnTarget(null);
        onNotify(
          pickText(lang, {
            ar: `تم حفظ استرجاع العقد #${returnTarget.contractNo} محلياً وسيتم إرساله تلقائياً عند عودة الاتصال.`,
            ku: `ڤەگەڕاندنا گرێبەستێ #${returnTarget.contractNo} ب ناڤخۆيى هاتە پاراستن و دەمێ تۆڕ ڤەگەڕيت دێ هێتە هنارتن.`,
            en: `Return for contract #${returnTarget.contractNo} saved offline and will sync automatically when online.`,
          })
        );
        setPrintReturnData({
          contract: completedCopy,
          reviewDate,
        });
      };

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        await queueReturnOffline();
        return;
      }

      try {
        await completeRentalContract(uid, returnTarget, returnDetails, returnOptions);
      } catch (retErr) {
        if (isOfflineNetworkError(retErr)) {
          await queueReturnOffline();
          return;
        }
        throw retErr;
      }

      await onRecordAudit?.(
        'return',
        'استرجاع مركبة وإنهاء عقد',
        `عقد #${returnTarget.contractNo}`,
        `${returnTarget.regNo} — ${returnTarget.lesseeName}`
      );

      setReturnTarget(null);
      onNotify(`${t.returnSuccessToast} #${returnTarget.contractNo}`);
      await onRefresh();
      setPrintReturnData({
        contract: completedCopy,
        reviewDate,
      });
    } catch (err) {
      onNotify(
        formatFirestoreActionError(err, t.returnErr),
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredArchive = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase();
    return contracts.filter((c) => {
      if (archiveStatus !== 'all' && c.status !== archiveStatus) return false;
      if (!q) return true;
      return (
        String(c.contractNo).includes(q) ||
        c.regNo.toLowerCase().includes(q) ||
        c.lesseeName.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      );
    });
  }, [contracts, archiveSearch, archiveStatus]);

  return (
    <div className="space-y-5">
      {/* Segmented Sub-Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:inline-flex items-stretch lg:items-center gap-1 p-1 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl w-full lg:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('form')}
            className={`px-3 sm:px-4 min-h-[38px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center text-center ${
              subTab === 'form'
                ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
            }`}
          >
            {editingContract ? `${t.tabEditPrefix} #${editingContract.contractNo}` : t.tabNewContract}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('active')}
            className={`px-3 sm:px-4 min-h-[38px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center text-center ${
              subTab === 'active'
                ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
            }`}
          >
            {t.tabActiveCars} ({activeContracts.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('archive')}
            className={`px-3 sm:px-4 min-h-[38px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center text-center ${
              subTab === 'archive'
                ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
            }`}
          >
            {t.tabArchive} ({contracts.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto sm:justify-end">
          {subTab === 'form' && activeContracts.length > 0 && !editingContract && (
            <select
              value=""
              onChange={(e) => {
                const found = activeContracts.find((c) => c.id === e.target.value);
                if (found) void handleLoadContractToEdit(found);
              }}
              className="hotel-select w-full sm:w-auto px-3 text-xs font-medium"
            >
              <option value="">{t.openActiveSelectPh}</option>
              {activeContracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {t.contractWord} #{c.contractNo} - {c.regNo} ({c.lesseeName})
                </option>
              ))}
            </select>
          )}
          {subTab === 'form' && editingContract && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center justify-center gap-1.5 h-[40px] px-3 text-xs font-semibold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl hover:bg-[var(--theme-surface-tint)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.backToNewBtn}
            </button>
          )}
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      </div>

      {/* TAB 1: CREATE / EDIT CONTRACT FORM */}
      {subTab === 'form' && (
        <form onSubmit={handleSaveContract} className="space-y-5">
          {/* Top Action Bar for Editing Contract */}
          {editingContract && (
            <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <span className="font-bold">{t.editBarTitle} #{editingContract.contractNo}</span>
                <span className="mx-2 text-slate-400">·</span>
                <span>{t.vehicleLbl}: {editingContract.regNo}</span>
                <span className="mx-2 text-slate-400">·</span>
                <span>{t.lesseeLbl}: {editingContract.lesseeName}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReplaceModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {t.swapVehicleBtn}
                </button>
                <button
                  type="button"
                  onClick={() => openReturnModal(editingContract)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-500"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t.returnEndBtn}
                </button>
                <button
                  type="button"
                  onClick={handleCancelContractConfirm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-500"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  {t.cancelContractBtn}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Right Section: Vehicle + Condition + Duration + Payment */}
            <div className="lg:col-span-6 space-y-5 min-w-0">
              {/* Vehicle Selection Card */}
              <div className="card-custom p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--theme-border-soft)]">
                  <h3 className="text-sm font-bold text-[var(--theme-heading)]">{t.sec1Title}</h3>
                  <span className="text-xs text-[var(--theme-text-muted)] font-mono-num">
                    {t.contractNoLbl}: #{editingContract ? editingContract.contractNo : settings.nextContractNo}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                    {t.selectVehicleLbl}
                  </label>
                  <select
                    required
                    disabled={!!editingContract}
                    value={vehicleId}
                    onChange={(e) => handleSelectVehicle(e.target.value)}
                    className="hotel-select w-full px-3 py-2 text-sm disabled:opacity-60"
                  >
                    <option value="">{t.selectVehiclePh}</option>
                    {(editingContract ? vehicles : availableVehicles).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNo} — {v.brand} {v.group || ''} ({v.color || ''} {v.modelYear || ''})
                        {v.status === 'booked' ? ` ${t.bookedTag}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedVehicle && (
                  <div className="hotel-subtle-box grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 text-xs">
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.brandLbl}:</span>{' '}
                      <span className="font-semibold">{selectedVehicle.brand}</span>
                    </div>
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.categoryLbl}:</span>{' '}
                      <span className="font-semibold">{selectedVehicle.group || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.colorLbl}:</span>{' '}
                      <span className="font-semibold">{selectedVehicle.color || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.yearLbl}:</span>{' '}
                      <span className="font-semibold font-mono-num">{selectedVehicle.modelYear || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.valueLbl}:</span>{' '}
                      <span className="font-semibold font-mono-num">{selectedVehicle.vehicleValue || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[var(--theme-text-muted)]">{t.plateLbl}:</span>{' '}
                      <span className="font-semibold font-mono-num">{selectedVehicle.regNo}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.kmOutLbl}</label>
                    <input
                      type="text"
                      value={kmOut}
                      onChange={(e) => setKmOut(e.target.value)}
                      placeholder={t.kmOutPh}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.kmExtraLbl}</label>
                    <select
                      value={kmExtra}
                      onChange={(e) => setKmExtra(e.target.value)}
                      className="hotel-select w-full px-3 py-2 text-sm font-mono-num"
                    >
                      <option value="">{t.chooseOpt}</option>
                      {kmExtra && !EXTRA_KM_OPTIONS.includes(kmExtra) && (
                        <option value={kmExtra}>{kmExtra}</option>
                      )}
                      {EXTRA_KM_OPTIONS.map((km) => (
                        <option key={km} value={km}>
                          {km} km
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.fuelOutLbl}</label>
                    <ComboSelectInput
                      value={fuelOut}
                      onChange={setFuelOut}
                      options={fuelPresets}
                      placeholder={t.fuelOutPh}
                    />
                  </div>
                </div>
              </div>

              {/* Duration & Payment Card */}
              <div className="card-custom p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--theme-border-soft)]">
                  <h3 className="text-sm font-bold text-[var(--theme-heading)]">{t.sec2Title}</h3>
                  <div className="flex items-center gap-1 p-0.5 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setRentalMode('days')}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                        rentalMode === 'days'
                          ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                          : 'text-[var(--theme-text-muted)]'
                      }`}
                    >
                      {t.modeDays}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRentalMode('hours')}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                        rentalMode === 'hours'
                          ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                          : 'text-[var(--theme-text-muted)]'
                      }`}
                    >
                      {t.modeHours}
                    </button>
                  </div>
                </div>

                {rentalMode === 'days' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.daysCountLbl}</label>
                        <ComboSelectInput
                          type="number"
                          min={1}
                          value={String(durationCount)}
                          onChange={(val) => setDurationCount(Math.max(1, Number(val) || 1))}
                          options={['1', '2', '3', '5', '7', '10', '14', '30']}
                          inputClassName="font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.startDateLbl}</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.endDateLbl}</label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="hotel-input w-full px-3 py-2 text-sm font-mono-num opacity-85"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                          {t.exactTimeLbl}
                        </label>
                        <input
                          type="time"
                          step="1"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          className="hotel-input w-full px-3 text-sm font-mono-num"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                          {t.paymentMethodLbl}
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                          className="hotel-select w-full px-3 text-sm font-semibold"
                        >
                          {(Object.keys(PAYMENT_METHOD_I18N.ar) as PaymentMethod[]).map((m) => (
                            <option key={m} value={m}>
                              {getLocalizedPaymentMethod(m, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.hoursCountLbl}</label>
                      <input
                        type="number"
                        min="1"
                        max="72"
                        value={durationCount}
                        onChange={(e) => setDurationCount(Math.max(1, Number(e.target.value) || 1))}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.startTimeLbl}</label>
                      <input
                        type="time"
                        step="1"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.endTimeLbl}</label>
                      <input
                        type="text"
                        readOnly
                        value={endTime}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num opacity-85"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                      {rentalMode === 'hours' ? t.hourRateLbl : t.dayRateLbl}
                    </label>
                    <AmountCurrencyComboInput
                      amount={unitRate}
                      onAmountChange={setUnitRate}
                      currency={currency}
                      onCurrencyChange={setCurrency}
                      placeholder="0.00"
                      ariaLabel={t.rateCurrencyAria}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.paidAmountLbl}</label>
                    <AmountCurrencyComboInput
                      amount={paidAmount}
                      onAmountChange={setPaidAmount}
                      currency={currency}
                      onCurrencyChange={setCurrency}
                      placeholder="0.00"
                      ariaLabel={t.paidAmountLbl}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.remainingAmountLbl}</label>
                    <div className="hotel-subtle-box h-[40px] box-border flex items-center px-3 text-sm font-mono-num font-bold">
                      {formatMoney(remainingAmount, currency)}
                    </div>
                  </div>
                </div>

                <div className="hotel-subtle-box p-3 flex items-center justify-between text-sm">
                  <span className="font-semibold text-[var(--theme-text-muted)]">{t.totalRentalLbl}</span>
                  <span className="font-bold text-lg font-mono-num">
                    {formatMoney(totalAmount, currency)}
                  </span>
                </div>

                {/* Insurance & Carryover (Unified Single-Control Mode) */}
                <div className="pt-3 border-t border-[var(--theme-border-soft)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--theme-heading)]">
                      {t.trafficInsuranceTitle}
                    </span>
                    {!editingContract && pendingInsuranceRecords.length > 0 && (
                      <div className="flex items-center gap-1 p-0.5 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-lg max-w-full overflow-x-auto">
                        <button
                          type="button"
                          onClick={() => handleSwitchInsuranceSource('new')}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                            insuranceSource === 'new'
                              ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                              : 'text-[var(--theme-text-muted)]'
                          }`}
                        >
                          {t.newDepositBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchInsuranceSource('carry')}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                            insuranceSource === 'carry'
                              ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                              : 'text-[var(--theme-text-muted)]'
                          }`}
                        >
                          {t.carryDepositBtn} ({pendingInsuranceRecords.length})
                        </button>
                      </div>
                    )}
                    {editingContract && carriedFromContractNo && (
                      <span className="text-[11px] font-bold text-[var(--theme-accent-primary)] font-mono-num">
                        {t.carriedFromLbl} #{carriedFromContractNo}
                      </span>
                    )}
                  </div>

                  {insuranceSource === 'carry' && !editingContract && pendingInsuranceRecords.length > 0 ? (
                    <div className="space-y-2">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                          {t.carrySelectLbl}
                        </label>
                        <select
                          value={carryRecordId}
                          onChange={(e) => handleCarryInsurance(e.target.value)}
                          className="hotel-select w-full px-3 py-2 text-xs"
                        >
                          <option value="">{t.carrySelectPh}</option>
                          {pendingInsuranceRecords.map((r) => (
                            <option key={r.id} value={r.id}>
                              {t.contractWord} #{r.contractNo} — {r.lesseeName} ({r.depositAmount} {r.depositCurrency})
                            </option>
                          ))}
                        </select>
                      </div>
                      {carryRecordId && carriedFromContractNo && (
                        <div className="hotel-subtle-box px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[var(--theme-text-muted)]">
                            {t.carryAdoptedLbl} #{carriedFromContractNo}:
                          </span>
                          <span className="font-mono-num font-extrabold text-[var(--theme-accent-primary)]">
                            {formatMoney(Number(insuranceAmount || 0), insuranceCurrency)}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.insuranceAmountLbl}
                      </label>
                      <AmountCurrencyComboInput
                        amount={insuranceAmount}
                        onAmountChange={setInsuranceAmount}
                        currency={insuranceCurrency}
                        onCurrencyChange={setInsuranceCurrency}
                        placeholder="0"
                        ariaLabel={t.insuranceCurrencyAria}
                      />
                    </div>
                  )}

                  <label className="flex items-start gap-2 text-xs font-medium text-[var(--theme-text-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quickClauses}
                      onChange={(e) => handleToggleQuickClauses(e.target.checked)}
                      className="mt-0.5 rounded text-[var(--theme-accent-primary)] shrink-0"
                    />
                    <span>{t.quickClausesLbl}</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.insuranceNoteLbl}
                      </label>
                      <ComboSelectInput
                        value={insuranceNote}
                        onChange={setInsuranceNote}
                        options={insuranceNotePresets}
                        placeholder={t.insuranceNotePh}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.contractNotesLbl}
                      </label>
                      <ComboSelectInput
                        value={contractNotes}
                        onChange={setContractNotes}
                        options={contractNotePresets}
                        placeholder={t.contractNotesPh}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Left Section: Lessee + License + Extra Driver + Guarantor + Photo */}
            <div className="lg:col-span-6 space-y-5 min-w-0">
              <div className="card-custom p-4 sm:p-5 space-y-4">
                <div className="space-y-2.5 pb-3 border-b border-[var(--theme-border-soft)]">
                  <h3 className="text-sm font-bold text-[var(--theme-heading)]">{t.sec3Title}</h3>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                      <UserCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      <select
                        value={selectedCustomerId}
                        onChange={(e) => void handleSelectCrmCustomer(e.target.value)}
                        className="hotel-select px-2.5 text-xs w-full"
                      >
                        <option value="">{t.crmSelectPh}</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.isBlacklisted ? '⛔ ' : ''}
                            {c.fullName} ({c.phone || '—'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <select
                      value=""
                      onChange={(e) => void handleSelectPastClient(e.target.value)}
                      className="hotel-select px-2.5 text-xs flex-1 min-w-[160px]"
                    >
                      <option value="">{t.pastClientsPh}</option>
                      {uniquePastClients.map((c) => (
                        <option key={c.id} value={c.lesseeName}>
                          {c.lesseeName} ({c.phone || c.idNo || t.pastClientTag})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="h-[40px] px-3 text-xs font-semibold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl hover:bg-[var(--theme-surface-tint)] inline-flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.clearBtn}</span>
                    </button>
                  </div>
                </div>

                {selectedCustomer?.isBlacklisted && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-start gap-2.5 text-xs">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-extrabold">
                        {t.blacklistBannerTitle} ({selectedCustomer.fullName})
                      </div>
                      <div className="mt-0.5">
                        {t.reasonLbl} {selectedCustomer.blacklistReason || t.blacklistDefaultReason}
                      </div>
                    </div>
                  </div>
                )}

                {/* Client Photo + Basic Lessee Info */}
                <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-start">
                  <div className="w-28 mx-auto sm:mx-0 shrink-0">
                    <div className="hotel-subtle-box w-28 h-32 overflow-hidden flex items-center justify-center">
                      {clientPhotoPreview ? (
                        <img
                          src={clientPhotoPreview}
                          alt={t.clientPhotoAlt}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[11px] text-[var(--theme-text-muted)] text-center px-2">
                          {t.clientPhotoPh}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1 mt-1.5">
                      <button
                        type="button"
                        onClick={() => setWebcamOpen(true)}
                        className="btn-grad-secondary py-1.5 text-[11px] rounded-md"
                      >
                        <Camera className="w-3 h-3" />
                        {t.cameraBtn}
                      </button>
                      <label className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-md hover:bg-[var(--theme-surface-tint)] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        {t.fileBtn}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleClientFileUpload(e)}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.lesseeFullNameLbl}
                      </label>
                      <input
                        type="text"
                        required
                        value={lesseeName}
                        onChange={(e) => setLesseeName(e.target.value)}
                        className="hotel-input w-full px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.nationalityLbl}</label>
                      <ComboSelectInput
                        value={nationality}
                        onChange={setNationality}
                        options={[...NATIONALITIES]}
                        placeholder={t.nationalityPh}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.idTypeLbl}
                      </label>
                      <ComboSelectInput
                        value={idType}
                        onChange={setIdType}
                        options={[...ID_TYPES]}
                        placeholder={t.idTypePh}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.idNoLbl}</label>
                    <input
                      type="text"
                      value={idNo}
                      onChange={(e) => setIdNo(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.issueDateLbl}</label>
                    <input
                      type="date"
                      value={idIssueDate}
                      onChange={(e) => setIdIssueDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.expireDateLbl}</label>
                    <input
                      type="date"
                      value={idExpireDate}
                      onChange={(e) => setIdExpireDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.addressLbl}</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t.addressPh}
                      className="hotel-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.phoneLbl}</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.phonePh}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.altPhoneLbl}</label>
                    <input
                      type="text"
                      value={altPhone}
                      onChange={(e) => setAltPhone(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                </div>

                {/* Driver License */}
                <div className="pt-3 border-t border-[var(--theme-border-soft)]">
                  <div className="text-xs font-bold mb-2">{t.driverLicenseTitle}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--theme-text-muted)] mb-1">{t.licenseNoLbl}</label>
                      <input
                        type="text"
                        value={licenseNo}
                        onChange={(e) => setLicenseNo(e.target.value)}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--theme-text-muted)] mb-1">{t.issueDateLbl}</label>
                      <input
                        type="date"
                        value={licenseIssueDate}
                        onChange={(e) => setLicenseIssueDate(e.target.value)}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--theme-text-muted)] mb-1">{t.expireDateLbl}</label>
                      <input
                        type="date"
                        value={licenseExpireDate}
                        onChange={(e) => setLicenseExpireDate(e.target.value)}
                        className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                  </div>
                </div>

                {/* Extra Driver */}
                <div className="pt-3 border-t border-[var(--theme-border-soft)]">
                  <div className="text-xs font-bold mb-2">{t.extraDriverTitle}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={extraDriverName}
                      onChange={(e) => setExtraDriverName(e.target.value)}
                      placeholder={t.namePh}
                      className="hotel-input w-full px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={extraDriverLicenseNo}
                      onChange={(e) => setExtraDriverLicenseNo(e.target.value)}
                      placeholder={t.licenseNoLbl}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                    <input
                      type="date"
                      value={extraDriverIssueDate}
                      onChange={(e) => setExtraDriverIssueDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                    <input
                      type="date"
                      value={extraDriverExpireDate}
                      onChange={(e) => setExtraDriverExpireDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                </div>

                {/* Guarantor */}
                <div className="pt-3 border-t border-[var(--theme-border-soft)]">
                  <div className="text-xs font-bold mb-2">{t.guarantorTitle}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 [&>*]:min-w-0">
                    <input
                      type="text"
                      value={guarantorName}
                      onChange={(e) => setGuarantorName(e.target.value)}
                      placeholder={t.guarantorNamePh}
                      className="hotel-input px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={guarantorPhone}
                      onChange={(e) => setGuarantorPhone(e.target.value)}
                      placeholder={t.guarantorPhonePh}
                      className="hotel-input px-3 py-2 text-xs font-mono-num"
                    />
                    <ComboSelectInput
                      value={guarantorRelation}
                      onChange={setGuarantorRelation}
                      options={guarantorRelationPresets}
                      placeholder={t.guarantorRelationPh}
                    />
                    <ComboSelectInput
                      value={guarantorIdType}
                      onChange={setGuarantorIdType}
                      options={[...ID_TYPES]}
                      placeholder={t.guarantorIdTypePh}
                    />
                    <input
                      type="text"
                      value={guarantorIdNo}
                      onChange={(e) => setGuarantorIdNo(e.target.value)}
                      placeholder={t.guarantorIdNoPh}
                      className="hotel-input px-3 py-2 text-xs font-mono-num"
                    />
                    <input
                      type="text"
                      value={guarantorAddress}
                      onChange={(e) => setGuarantorAddress(e.target.value)}
                      placeholder={t.guarantorAddressPh}
                      className="hotel-input px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Actions */}
              <div className="card-custom p-4 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full sm:w-auto h-[42px] px-4 text-xs sm:text-sm font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl hover:bg-[var(--theme-surface-tint)] inline-flex items-center justify-center"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-grad-teal w-full sm:w-auto h-[42px] px-5 text-xs sm:text-sm disabled:opacity-60 justify-center"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {saving
                      ? t.savingBtn
                      : editingContract
                      ? t.saveUpdatePrintBtn
                      : t.createPrintBtn}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: ACTIVE RENTED CARS & RETURN CHECKOUT */}
      {subTab === 'active' && (
        <div className="card-custom overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] text-xs font-semibold text-[var(--theme-text-muted)]">
                <tr>
                  <th className="px-4 py-3">{t.thContractNo}</th>
                  <th className="px-4 py-3">{t.thVehicle}</th>
                  <th className="px-4 py-3">{t.thLessee}</th>
                  <th className="px-4 py-3">{t.thOut}</th>
                  <th className="px-4 py-3">{t.thExpectedReturn}</th>
                  <th className="px-4 py-3">{t.thTotalRemaining}</th>
                  <th className="px-4 py-3">{t.thInsurance}</th>
                  <th className="px-4 py-3 text-end">{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {activeContracts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-[var(--theme-text-muted)]">
                      {t.noActiveCars}
                    </td>
                  </tr>
                ) : (
                  activeContracts.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--theme-surface-light)]">
                      <td className="px-4 py-3 font-bold font-mono-num">
                        #{c.contractNo}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold font-mono-num">{c.regNo}</div>
                        <div className="text-xs text-[var(--theme-text-muted)]">
                          {c.brand} {c.group || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{c.lesseeName}</div>
                        <div className="text-xs text-[var(--theme-text-muted)] font-mono-num">{c.phone || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-num text-[var(--theme-text-muted)]">
                        {c.rentalMode === 'days'
                          ? formatDayDate(c.startDateTime, lang)
                          : formatDateTimeDisplay(c.startDateTime, c.startTime, lang)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-num font-medium">
                        {c.rentalMode === 'days'
                          ? formatDayDate(c.endDateTime, lang)
                          : formatDateTimeDisplay(c.endDateTime, c.endTime, lang)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-num">
                        <div className="font-semibold">
                          {formatMoney(c.totalAmount, c.currency)}
                        </div>
                        <div className="text-[var(--theme-text-muted)]">
                          {t.remainingPrefix} {formatMoney(c.remainingAmount, c.currency)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-num text-[var(--theme-text-muted)]">
                        {c.insuranceAmount
                          ? formatMoney(c.insuranceAmount, c.insuranceCurrency || c.currency)
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReturnModal(c)}
                            className="btn-grad-success px-3 py-1.5 text-xs"
                          >
                            {t.returnActionBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleLoadContractToEdit(c)}
                            className="px-2.5 py-1.5 text-xs font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-lg hover:bg-[var(--theme-surface-tint)]"
                          >
                            {t.editSwapBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintPaymentReceiptData({ contract: c })}
                            className="p-1.5 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg"
                            title={t.paymentReceiptBtn}
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void openPrintForContract(c)}
                            className="p-1.5 text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)] hover:bg-[var(--theme-surface-tint)] rounded-lg"
                            title={t.printContractTitle}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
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

      {/* TAB 3: ARCHIVE */}
      {subTab === 'archive' && (
        <div className="card-custom overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-[var(--theme-border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 opacity-50 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={archiveSearch}
                onChange={(e) => setArchiveSearch(e.target.value)}
                placeholder={t.archiveSearchPh}
                className="hotel-input w-full ps-9 pe-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl w-full sm:w-auto">
              {(
                [
                  { id: 'all', label: t.filterAll },
                  { id: 'active', label: t.filterActive },
                  { id: 'completed', label: t.filterCompleted },
                  { id: 'cancelled', label: t.filterCancelled },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setArchiveStatus(item.id)}
                  className={`px-3 min-h-[36px] text-xs font-bold rounded-lg transition-colors inline-flex items-center justify-center whitespace-nowrap ${
                    archiveStatus === item.id
                      ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                      : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] text-xs font-semibold text-[var(--theme-text-muted)]">
                <tr>
                  <th className="px-4 py-3">{t.thContractNo}</th>
                  <th className="px-4 py-3">{t.thVehicle}</th>
                  <th className="px-4 py-3">{t.thLessee}</th>
                  <th className="px-4 py-3">{t.thDuration}</th>
                  <th className="px-4 py-3">{t.thTotalAmount}</th>
                  <th className="px-4 py-3">{t.thStatus}</th>
                  <th className="px-4 py-3 text-end">{t.thPrint}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {filteredArchive.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-[var(--theme-text-muted)]">
                      {t.noArchiveMatch}
                    </td>
                  </tr>
                ) : (
                  filteredArchive.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--theme-surface-light)]">
                      <td className="px-4 py-3 font-bold font-mono-num">
                        #{c.contractNo}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold font-mono-num">{c.regNo}</span>
                        <span className="mx-1.5 opacity-40">·</span>
                        <span className="text-[var(--theme-text-muted)]">{c.brand}</span>
                      </td>
                      <td className="px-4 py-3">{c.lesseeName}</td>
                      <td className="px-4 py-3 text-xs font-mono-num text-[var(--theme-text-muted)]">
                        {c.durationCount} {c.rentalMode === 'hours' ? t.unitHour : t.unitDay}
                      </td>
                      <td className="px-4 py-3 font-mono-num font-semibold">
                        {formatMoney(c.totalAmount, c.currency)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {c.status === 'active' && (
                          <span className="text-teal-600 dark:text-teal-400">
                            {getLocalizedContractStatus('active', lang)}
                          </span>
                        )}
                        {c.status === 'completed' && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {getLocalizedContractStatus('completed', lang)}
                          </span>
                        )}
                        {c.status === 'cancelled' && (
                          <span className="text-[var(--theme-text-muted)]">
                            {getLocalizedContractStatus('cancelled', lang)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintPaymentReceiptData({ contract: c })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                            title={t.paymentReceiptBtn}
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            {t.paymentReceiptBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => void openPrintForContract(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-lg hover:bg-[var(--theme-surface-tint)]"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            {t.printContractShort}
                          </button>
                          {c.status === 'completed' && (
                            <button
                              type="button"
                              onClick={() =>
                                setPrintReturnData({
                                  contract: c,
                                  reviewDate: addDaysISO(getTodayISO(), 20),
                                })
                              }
                              className="btn-grad-secondary px-2.5 py-1.5 text-xs"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              {t.printReturnReceiptBtn}
                            </button>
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

      {/* Replace Vehicle Modal */}
      {replaceModalOpen && editingContract && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="card-custom p-4 sm:p-6 max-w-md w-full shadow-xl space-y-4 max-h-[94dvh] overflow-y-auto overscroll-contain">
            <h3 className="text-base font-bold text-[var(--theme-heading)]">
              {t.swapModalTitle} #{editingContract.contractNo}
            </h3>
            <p className="text-xs text-[var(--theme-text-muted)]">
              {t.swapModalDesc1} <span className="font-bold text-[var(--theme-text-main)]">{editingContract.regNo}</span> {t.swapModalDesc2}
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.replacementVehicleLbl}</label>
                <select
                  value={replaceTargetId}
                  onChange={(e) => setReplaceTargetId(e.target.value)}
                  className="hotel-select w-full px-3 py-2 text-sm"
                >
                  <option value="">{t.replacementVehiclePh}</option>
                  {availableVehicles
                    .filter((v) => v.status === 'available')
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNo} — {v.brand} {v.group || ''}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.prevVehicleStatusLbl}</label>
                <select
                  value={replaceOldStatus}
                  onChange={(e) => setReplaceOldStatus(e.target.value as 'available' | 'cleaning' | 'maintenance')}
                  className="hotel-select w-full px-3 py-2 text-sm"
                >
                  <option value="available">{t.statusAvailableDirect}</option>
                  <option value="cleaning">{t.statusCleaning}</option>
                  <option value="maintenance">{t.statusMaintenance}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.swapReasonLbl}</label>
                <ComboSelectInput
                  value={replaceReason}
                  onChange={setReplaceReason}
                  options={swapReasonPresets}
                  placeholder={t.swapReasonPh}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReplaceModalOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={!replaceTargetId}
                onClick={handleReplaceVehicleConfirm}
                className="btn-grad-warning px-4 py-2 text-sm disabled:opacity-50"
              >
                {t.confirmSwapBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Checkout Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleCompleteContract}
            className="card-custom p-4 sm:p-6 max-w-xl w-full shadow-xl space-y-4 my-2 sm:my-4 max-h-[94dvh] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--theme-border-soft)]">
              <h3 className="text-sm sm:text-base font-bold text-[var(--theme-heading)]">
                {t.returnModalTitle} #{returnTarget.contractNo}
              </h3>
              <span className="text-xs font-mono-num font-semibold text-[var(--theme-text-muted)] shrink-0">
                {returnTarget.regNo}
              </span>
            </div>

            <div className="hotel-subtle-box grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 text-xs p-3">
              <div>
                <span className="text-[var(--theme-text-muted)]">{t.lesseeLbl}:</span>{' '}
                <span className="font-bold">{returnTarget.lesseeName}</span>
              </div>
              <div>
                <span className="text-[var(--theme-text-muted)]">{t.remainingRentLbl}</span>{' '}
                <span className="font-bold font-mono-num text-rose-600 dark:text-rose-400">
                  {formatMoney(returnTarget.remainingAmount, returnTarget.currency)}
                </span>
              </div>
              <div>
                <span className="text-[var(--theme-text-muted)]">{t.receivedInsuranceLbl}</span>{' '}
                <span className="font-bold font-mono-num">
                  {formatMoney(
                    returnTarget.insuranceAmount,
                    returnTarget.insuranceCurrency || returnTarget.currency
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.actualReturnLbl}
                </label>
                <input
                  type="text"
                  required
                  value={returnForm.actualReturnDateTime}
                  onChange={(e) =>
                    setReturnForm((f) => ({ ...f, actualReturnDateTime: e.target.value }))
                  }
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.postReturnStatusLbl}
                </label>
                <select
                  value={returnForm.nextVehicleStatus}
                  onChange={(e) =>
                    setReturnForm((f) => ({ ...f, nextVehicleStatus: e.target.value as VehicleStatus }))
                  }
                  className="hotel-select w-full px-3 py-2 text-sm"
                >
                  <option value="available">{t.statusAvailableRental}</option>
                  <option value="cleaning">{t.statusCleaning}</option>
                  <option value="maintenance">{t.statusMaintenanceCheck}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.kmInLbl}
                </label>
                <input
                  type="text"
                  value={returnForm.kmIn}
                  onChange={(e) => setReturnForm((f) => ({ ...f, kmIn: e.target.value }))}
                  className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.fuelInLbl}
                </label>
                <ComboSelectInput
                  value={returnForm.fuelIn}
                  onChange={(val) => setReturnForm((f) => ({ ...f, fuelIn: val }))}
                  options={fuelPresets}
                  placeholder={t.fuelInPh}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.paidAtReturnLbl}
                </label>
                <AmountCurrencyComboInput
                  amount={returnForm.paidAtReturn}
                  onAmountChange={(val) => setReturnForm((f) => ({ ...f, paidAtReturn: val }))}
                  currency={returnPaidCurrency}
                  onCurrencyChange={setReturnPaidCurrency}
                  placeholder="0"
                  ariaLabel={t.paidAtReturnLbl}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.extraChargesLbl}
                </label>
                <AmountCurrencyComboInput
                  amount={returnForm.extraCharges}
                  onAmountChange={(val) => setReturnForm((f) => ({ ...f, extraCharges: val }))}
                  currency={returnExtraCurrency}
                  onCurrencyChange={setReturnExtraCurrency}
                  placeholder="0"
                  ariaLabel={t.extraChargesLbl}
                />
              </div>
              {(returnTarget.insuranceAmount || 0) > 0 && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                      {t.insuranceActionLbl} ({settings.depositHoldDays ?? 20} {t.dayUnitShort})
                    </label>
                    <select
                      value={returnForm.depositAction}
                      onChange={(e) =>
                        setReturnForm((f) => ({
                          ...f,
                          depositAction: e.target.value as 'hold' | 'refund_now' | 'deduct_now',
                        }))
                      }
                      className="hotel-select w-full px-3 py-2 text-sm"
                    >
                      <option value="hold">
                        {t.holdActionPrefix} {settings.depositHoldDays ?? 20} {t.holdActionSuffix}
                      </option>
                      <option value="refund_now">{t.refundNowOpt}</option>
                      <option value="deduct_now">{t.deductNowOpt}</option>
                    </select>
                  </div>
                  {returnForm.depositAction === 'deduct_now' && (
                    <div>
                      <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                        {t.deductionAmountLbl}
                      </label>
                      <AmountCurrencyComboInput
                        amount={returnForm.depositDeduction}
                        onAmountChange={(val) => setReturnForm((f) => ({ ...f, depositDeduction: val }))}
                        currency={returnDeductionCurrency}
                        onCurrencyChange={setReturnDeductionCurrency}
                        placeholder="0"
                        ariaLabel={t.deductionAmountLbl}
                      />
                    </div>
                  )}
                </>
              )}
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
                  {t.finesAmountLbl}
                </label>
                <AmountCurrencyComboInput
                  amount={returnForm.finesAmount}
                  onAmountChange={(val) => setReturnForm((f) => ({ ...f, finesAmount: val }))}
                  currency={returnFinesCurrency}
                  onCurrencyChange={setReturnFinesCurrency}
                  placeholder="0"
                  ariaLabel={t.finesAmountLbl}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.receiverNameLbl}</label>
                <input
                  type="text"
                  value={returnForm.receiverName}
                  onChange={(e) => setReturnForm((f) => ({ ...f, receiverName: e.target.value }))}
                  className="hotel-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.damageReportLbl}</label>
                <ComboSelectInput
                  value={returnForm.damageReport}
                  onChange={(val) => setReturnForm((f) => ({ ...f, damageReport: val }))}
                  options={damageReportPresets}
                  placeholder={t.damageReportPh}
                />
              </div>
            </div>

            {returnForm.depositAction === 'hold' && (returnTarget.insuranceAmount || 0) > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {t.holdWarningPrefix} {settings.depositHoldDays ?? 20} {t.holdWarningSuffix}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="px-4 py-2 text-sm font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-grad-success px-5 py-2 text-sm disabled:opacity-60"
              >
                {saving ? t.executingBtn : t.confirmReturnPrintBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Webcam Modal */}
      <WebcamModal
        open={webcamOpen}
        lang={lang}
        onClose={() => setWebcamOpen(false)}
        onCapture={(dataUrl) => {
          void compressDataUrl(dataUrl, 560, 48000).then((compressed) => {
            setClientPhotoPreview(compressed);
            setClientPhotoChanged(true);
          });
        }}
      />

      {/* Print Modals */}
      <PrintModal
        open={!!printContractData}
        lang={lang}
        title={
          printContractData
            ? `${t.printContractTitlePrefix} #${printContractData.contract.contractNo}`
            : ''
        }
        language={printLanguage}
        onLanguageChange={handlePrintLanguageChange}
        includeTerms={printContractData?.includeTerms}
        onIncludeTermsChange={(val) =>
          setPrintContractData((prev) => (prev ? { ...prev, includeTerms: val } : prev))
        }
        trilingualTerms={printContractData?.trilingualTerms}
        onTrilingualTermsChange={(val) =>
          setPrintContractData((prev) => (prev ? { ...prev, trilingualTerms: val } : prev))
        }
        onClose={() => setPrintContractData(null)}
      >
        {printContractData && (
          <PrintableRentalContract
            contract={printContractData.contract}
            settings={settings}
            clientPhotoUrl={printContractData.clientPhotoUrl}
            frontRegUrl={printContractData.frontRegUrl}
            backRegUrl={printContractData.backRegUrl}
            includeTermsPage={printContractData.includeTerms}
            trilingualTerms={printContractData.trilingualTerms}
            language={printLanguage}
          />
        )}
      </PrintModal>

      <PrintModal
        open={!!printReturnData}
        lang={lang}
        title={
          printReturnData
            ? `${t.printReturnTitlePrefix} #${printReturnData.contract.contractNo}`
            : ''
        }
        language={printLanguage}
        onLanguageChange={handlePrintLanguageChange}
        onClose={() => setPrintReturnData(null)}
      >
        {printReturnData && (
          <PrintableReturnReceipt
            contract={printReturnData.contract}
            settings={settings}
            reviewDate={printReturnData.reviewDate}
            language={printLanguage}
          />
        )}
      </PrintModal>

      <PrintModal
        open={!!printPaymentReceiptData}
        lang={lang}
        title={
          printPaymentReceiptData
            ? `${t.paymentReceiptBtn} #${printPaymentReceiptData.contract.contractNo}`
            : ''
        }
        language={printLanguage}
        onLanguageChange={handlePrintLanguageChange}
        onSharePng={
          printPaymentReceiptData
            ? () => handleSharePaymentReceiptPng(printPaymentReceiptData.contract)
            : undefined
        }
        sharePngLabel={CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS[printLanguage].sharePngLabel}
        sharePngBusy={sharingReceiptPng}
        onClose={() => setPrintPaymentReceiptData(null)}
      >
        {printPaymentReceiptData && (
          <PrintableContractPaymentReceipt
            contract={printPaymentReceiptData.contract}
            settings={settings}
            language={printLanguage}
          />
        )}
      </PrintModal>
    </div>
  );
};
