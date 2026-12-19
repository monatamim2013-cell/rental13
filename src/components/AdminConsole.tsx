import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogCategory,
  Currency,
  EmployeeAccount,
  HrEntry,
  HrEntryKind,
  OfficeSettings,
  SessionActor,
  Vehicle,
} from '../types/rental';
import { DEFAULT_CONTRACT_TERMS_TEXT } from '../lib/printTranslations';
import { formatDayDate } from '../lib/dateUtils';
import {
  addEmployeeRecord,
  addHrEntryRecord,
  deleteEmployeeRecord,
  deleteHrEntryRecord,
  formatFirestoreActionError,
  getOfficeShareUrl,
  saveAdminPin,
  savePublicMediaItem,
  syncPublicShowcase,
  updateEmployeeRecord,
  updateOfficeSettings,
} from '../lib/firestoreService';
import {
  buildDeveloperActivationWhatsappUrl,
  type LicenseVerificationResult,
} from '../lib/licensing';
import {
  buildGoogleMapsCoordsUrl,
  compressImageToDataUrl,
  extractCoordsFromMapInput,
  formatMoney,
  isSafeHttpUrl,
  normalizeMapLocationUrl,
} from '../lib/rentalUtils';
import { getLocalizedOfficeName, pickText } from '../lib/i18nViews';
import { verifyPin } from '../lib/crypto';
import { generateQrPngDataUrl, SoundFX } from '../lib/pngExport';
import { AmountCurrencyComboInput } from './ComboSelectInput';
import { ConfirmDialog, SectionBackButton } from './ShellComponents';
import { StaffHrModal } from './StaffHrModal';

const ADMIN_TEXT: Record<AppLanguage, {
  generalManager: string;
  lockTitle: string;
  lockDesc: (name: string) => string;
  unlockBtn: string;
  backToOps: string;
  taxSaved: (v: number) => string;
  taxSaveFail: string;
  empFieldsErr: string;
  empAddFail: string;
  empAdded: (name: string) => string;
  empUpdateFail: string;
  empUpdated: string;
  empDeleteFail: string;
  empDeleted: string;
  pinLengthErr: string;
  pinCurrentErr: string;
  pinUpdateFail: string;
  pinUpdated: string;
  salaryUpdateFail: string;
  salaryUpdated: (name: string, money: string) => string;
  hrAdded: string;
  hrAddFail: string;
  hrDeleteFail: string;
  catAdded: string;
  catAddFail: string;
  voucherFieldsErr: string;
  voucherCreated: string;
  voucherCreateFail: string;
  voucherDeleteFail: string;
  voucherReceiptTitle: string;
  voucherPaymentTitle: string;
  voucherJournalTitle: string;
  voucherNoPrefix: string;
  amountLabel: string;
  dateLabel: string;
  methodLabel: string;
  partyLabel: string;
  descLabel: string;
  byLabel: string;
  logoFail: string;
  carouselMaxErr: string;
  carouselFail: string;
  gpsUnsupported: string;
  gpsSaved: (lat: string, lng: string) => string;
  gpsDenied: string;
  gpsFail: string;
  brandRequiredErr: string;
  brandSaved: string;
  brandSaveFail: string;
  financeReportTitle: string;
  periodSubtitle: (name: string, from: string, to: string) => string;
  totalRevenue: string;
  expensesAndSalaries: string;
  taxLabel: (rate: number) => string;
  netProfit: string;
  financialItemCol: string;
  valueCol: string;
  rentalRevenueRow: string;
  extraReceiptsRow: string;
  maintenanceExpensesRow: string;
  monthlySalariesRow: string;
  staffAdvancesRow: string;
  profitBeforeTaxRow: string;
  taxDeductionRow: (rate: number) => string;
  perfReportTitle: string;
  empCol: string;
  contractsCol: string;
  cashCol: string;
  otherMethodsCol: string;
  totalCollectedCol: string;
  totalRow: string;
  tabs: { brand: string; analytics: string; staff: string; vouchers: string; audit: string };
  consoleTitle: string;
  consoleSubtitle: string;
  devLicenseBtn: string;
  hrBtn: string;
  auditBtn: (count: number) => string;
  previewHeaderTitle: string;
  officeAndLogoTitle: string;
  changeLogo: string;
  uploadLogo: string;
  arHeaderTitle: string;
  arNamePh: string;
  arSubtitlePh: string;
  arAddressPh: string;
  kuHeaderTitle: string;
  enHeaderTitle: string;
  managerNameLabel: string;
  phone1Label: string;
  phone2Label: string;
  cityLabel: string;
  cityPh: string;
  whatsappLabel: string;
  emailLabel: string;
  gpsLabel: string;
  gpsPlaceholder: string;
  gpsTitle: string;
  locatingGps: string;
  pinMyGps: string;
  pinnedCoords: string;
  currencyLabel: string;
  depositHoldDaysLabel: string;
  kmLimitLabel: string;
  taxNumberLabel: string;
  termsSectionLabel: string;
  insertDefaultTermsBtn: string;
  defaultTermsInserted: string;
  aiTranslateTermsBtn: string;
  aiTranslatingBtn: string;
  aiTranslateNoSourceErr: string;
  aiTranslateSuccess: (count: number) => string;
  aiTranslateFail: string;
  clauseUnit: string;
  termsArTitle: string;
  termsArPh: string;
  termsKuTitle: string;
  termsEnTitle: string;
  promoTextsLabel: (n: number) => string;
  promoPh: string;
  addBtn: string;
  carouselImagesLabel: (n: number) => string;
  uploadCarouselBtn: string;
  savingBtn: string;
  saveAllBrandBtn: string;
  licenseStatusTitle: string;
  licenseActive: string;
  licenseInactive: string;
  planLabel: string;
  lifetimeValidity: string;
  expiresAtLabel: (dt: string, days: number | null) => string;
  contactDevToActivate: string;
  whatsappRenewBtn: string;
  devModalBtn: string;
  shareQrTitle: string;
  copiedBtn: string;
  copyLinkBtn: string;
  downloadQrBtn: string;
  gpsQrTitle: string;
  capturingGps: string;
  pinCurrentLocation: string;
  downloadLocationQr: string;
  openMapBtn: string;
  gpsQrEmptyHint: string;
  fromDate: string;
  toDate: string;
  taxRateInputLabel: string;
  saveBtn: string;
  financeSummaryPngBtn: string;
  contractsLabel: string;
  maintShort: string;
  salariesShort: string;
  beforeTaxShort: string;
  staffPerfTitle: (n: number) => string;
  exportingBtn: string;
  exportPerfPngBtn: string;
  noFinanceMoves: string;
  staffAccountsTitle: string;
  openHrBtn: string;
  empNameReq: string;
  empNamePh: string;
  pinReq: string;
  salaryCurrency: (c: string) => string;
  salaryAmountCurrency: string;
  addEmployeeBtn: string;
  nameCol: string;
  salaryCol: string;
  actionCol: string;
  noEmployeesYet: string;
  advanceLeaveBtn: string;
  editTitle: string;
  deleteTitle: string;
  changeAdminPinTitle: string;
  setAdminPinTitle: string;
  currentPinPh: string;
  newPinPh: string;
  updatePinBtn: string;
  activateAdminPinBtn: string;
  createVoucherTitle: string;
  paymentVoucherBtn: string;
  receiptVoucherBtn: string;
  voucherNoPh: string;
  partyReqLabel: string;
  partyPh: string;
  categoryLabel: string;
  amountCurrencyReq: string;
  paymentMethodLabel: string;
  noteLabel: string;
  notePh: string;
  autoPostExpense: string;
  issueVoucherBtn: string;
  customCatsTitle: string;
  customCatPh: string;
  vouchersLogTitle: (n: number) => string;
  voucherNoCol: string;
  typeCol: string;
  partyCol: string;
  pngDeleteCol: string;
  noVouchersYet: string;
  receiptBadge: string;
  paymentBadge: string;
  auditCardTitle: string;
  auditCardDesc: string;
  openAuditCsvBtn: string;
  backupCardTitle: string;
  nextContractNo: string;
  nextBookingNo: string;
  nextPaymentNo: string;
  downloadJsonBtn: string;
  editEmpTitle: (name: string) => string;
  empNameField: string;
  monthlySalaryField: (c: string) => string;
  newPinOptionalField: string;
  cancelBtn: string;
  saveChangesBtn: string;
  deleteEmpTitle: string;
  deleteEmpDesc: (name: string) => string;
  deleteEmpConfirm: string;
  deleteVoucherTitle: string;
  deleteVoucherDesc: (no: string) => string;
  deleteVoucherConfirm: string;
}> = {
  ar: {
    generalManager: 'المدير العام',
    lockTitle: 'لوحة الإدارة محمية',
    lockDesc: (name) => `حسابك (${name}) موظف. أدخل رمز المدير للمتابعة.`,
    unlockBtn: 'فتح برمز المدير',
    backToOps: 'رجوع',
    taxSaved: (v) => `الضريبة: ${v}%`,
    taxSaveFail: 'تعذر الحفظ',
    empFieldsErr: 'أدخل الاسم والرمز',
    empAddFail: 'تعذرت الإضافة',
    empAdded: (name) => `تمت إضافة "${name}"`,
    empUpdateFail: 'تعذر التحديث',
    empUpdated: 'تم التحديث',
    empDeleteFail: 'تعذر الحذف',
    empDeleted: 'تم حذف الموظف',
    pinLengthErr: 'الرمز 4 خانات على الأقل',
    pinCurrentErr: 'الرمز الحالي خطأ',
    pinUpdateFail: 'تعذر التحديث',
    pinUpdated: 'تم تحديث الرمز',
    salaryUpdateFail: 'تعذر الحفظ',
    salaryUpdated: (name, money) => `راتب ${name}: ${money}`,
    hrAdded: 'تم التسجيل',
    hrAddFail: 'تعذر التسجيل',
    hrDeleteFail: 'تعذر الحذف',
    catAdded: 'تمت الإضافة',
    catAddFail: 'تعذرت الإضافة',
    voucherFieldsErr: 'أدخل الجهة والمبلغ',
    voucherCreated: 'تم إصدار السند',
    voucherCreateFail: 'تعذر الإنشاء',
    voucherDeleteFail: 'تعذر الحذف',
    voucherReceiptTitle: 'سند قبض',
    voucherPaymentTitle: 'سند صرف',
    voucherJournalTitle: 'قيد يومية',
    voucherNoPrefix: 'سند #',
    amountLabel: 'المبلغ',
    dateLabel: 'التاريخ',
    methodLabel: 'الطريقة',
    partyLabel: 'الجهة',
    descLabel: 'البيان',
    byLabel: 'بواسطة',
    logoFail: 'تعذر رفع الشعار',
    carouselMaxErr: 'الحد الأقصى 8 صور',
    carouselFail: 'تعذر الرفع',
    gpsUnsupported: 'GPS غير مدعوم',
    gpsSaved: (lat, lng) => `تم تحديد الموقع (${lat}, ${lng})`,
    gpsDenied: 'اسمح بالوصول للموقع',
    gpsFail: 'تعذر تحديد GPS؛ أدخل الإحداثيات يدوياً',
    brandRequiredErr: 'أدخل اسم المكتب والمدير',
    brandSaved: 'تم حفظ الإعدادات',
    brandSaveFail: 'تعذر الحفظ',
    financeReportTitle: 'ملخص الأرباح والضريبة',
    periodSubtitle: (name, from, to) => `${name} · ${from} ← ${to}`,
    totalRevenue: 'الإيرادات',
    expensesAndSalaries: 'المصاريف والرواتب',
    taxLabel: (rate) => `الضريبة (${rate}%)`,
    netProfit: 'صافي الربح',
    financialItemCol: 'البند',
    valueCol: 'القيمة',
    rentalRevenueRow: 'إيرادات الإيجار',
    extraReceiptsRow: 'سندات القبض',
    maintenanceExpensesRow: 'المصاريف والصيانة',
    monthlySalariesRow: 'الرواتب',
    staffAdvancesRow: 'السلف',
    profitBeforeTaxRow: 'الربح قبل الضريبة',
    taxDeductionRow: (rate) => `الضريبة (${rate}%)`,
    perfReportTitle: 'أداء الموظفين',
    empCol: 'الموظف',
    contractsCol: 'العقود',
    cashCol: 'نقدي',
    otherMethodsCol: 'أخرى',
    totalCollectedCol: 'المحصّل',
    totalRow: 'الإجمالي',
    tabs: {
      brand: 'الهوية والباركود',
      analytics: 'الأرباح والضريبة',
      staff: 'إضافة موظفين',
      vouchers: 'السندات والتصنيفات',
      audit: 'الرقابة والنسخ',
    },
    consoleTitle: 'الإدارة والإعدادات',
    consoleSubtitle: 'الهوية، الباركود وإضافة الموظفين',
    devLicenseBtn: 'الترخيص',
    hrBtn: 'الرواتب والسلف',
    auditBtn: (c) => `الرقابة (${c})`,
    previewHeaderTitle: 'معاينة الترويسة (عربي / باديني / إنكليزي)',
    officeAndLogoTitle: 'بيانات المكتب والنظام',
    changeLogo: 'تغيير الشعار',
    uploadLogo: 'رفع الشعار',
    arHeaderTitle: 'الترويسة العربية',
    arNamePh: 'اسم المكتب *',
    arSubtitlePh: 'الوصف',
    arAddressPh: 'العنوان',
    kuHeaderTitle: 'الترويسة البادينية',
    enHeaderTitle: 'الترويسة الإنجليزية',
    managerNameLabel: 'اسم المدير *',
    phone1Label: 'رقم الهاتف 1',
    phone2Label: 'رقم الهاتف 2',
    cityLabel: 'المدينة',
    cityPh: 'دهوك / أربيل',
    whatsappLabel: 'واتساب',
    emailLabel: 'البريد الإلكتروني',
    gpsLabel: 'موقع المكتب (Maps / GPS)',
    gpsPlaceholder: 'رابط Google Maps أو الإحداثيات...',
    gpsTitle: 'تحديد موقع المكتب (GPS)',
    locatingGps: 'تحديد...',
    pinMyGps: 'موقعي GPS',
    pinnedCoords: 'الإحداثيات:',
    currencyLabel: 'العملة',
    depositHoldDaysLabel: 'حجز التأمين (يوم)',
    kmLimitLabel: 'حد الكم/يوم',
    taxNumberLabel: 'الرقم الضريبي',
    termsSectionLabel: 'الشروط الإضافية (3 لغات · كل سطر بند)',
    insertDefaultTermsBtn: 'إدراج الشروط الافتراضية',
    defaultTermsInserted: 'تم إدراج الشروط الافتراضية',
    aiTranslateTermsBtn: 'ترجمة تلقائية للبادينية والإنكليزية',
    aiTranslatingBtn: 'جاري الترجمة...',
    aiTranslateNoSourceErr: 'اكتب الشروط العربية أولاً لترجمتها',
    aiTranslateSuccess: (count) => `تمت ترجمة ${count} بند إلى البادينية والإنكليزية`,
    aiTranslateFail: 'تعذرت الترجمة التلقائية',
    clauseUnit: 'بند',
    termsArTitle: '1. العربية',
    termsArPh: 'اكتب كل بند في سطر...',
    termsKuTitle: '2. کوردی بادینی',
    termsEnTitle: '3. English',
    promoTextsLabel: (n) => `العبارات الترحيبية (${n}/8)`,
    promoPh: 'عبارة ترحيبية...',
    addBtn: 'إضافة',
    carouselImagesLabel: (n) => `صور السلايدر (${n}/8)`,
    uploadCarouselBtn: 'رفع صورة',
    savingBtn: 'جاري...',
    saveAllBrandBtn: 'حفظ الإعدادات',
    licenseStatusTitle: 'حالة الترخيص',
    licenseActive: 'مفعل',
    licenseInactive: 'غير مفعل',
    planLabel: 'الباقة:',
    lifetimeValidity: 'مدى الحياة',
    expiresAtLabel: (dt, days) => `ينتهي: ${dt}${days !== null ? ` (${days} يوم)` : ''}`,
    contactDevToActivate: 'تواصل مع المطور للتفعيل',
    whatsappRenewBtn: 'تجديد (واتساب)',
    devModalBtn: 'التفعيل',
    shareQrTitle: 'رابط وباركود المعرض (QR)',
    copiedBtn: 'تم النسخ',
    copyLinkBtn: 'نسخ الرابط',
    downloadQrBtn: 'تحميل QR',
    gpsQrTitle: 'باركود الموقع (GPS)',
    capturingGps: 'تحديد...',
    pinCurrentLocation: 'تثبيت موقعي',
    downloadLocationQr: 'تحميل باركود الموقع',
    openMapBtn: 'فتح الخريطة',
    gpsQrEmptyHint: 'اضغط «تثبيت موقعي» أو أدخل رابط خرائط Google لتوليد الباركود.',
    fromDate: 'من',
    toDate: 'إلى',
    taxRateInputLabel: 'الضريبة (%)',
    saveBtn: 'حفظ',
    financeSummaryPngBtn: 'تقرير الأرباح PNG',
    contractsLabel: 'عقود:',
    maintShort: 'صيانة:',
    salariesShort: 'رواتب:',
    beforeTaxShort: 'قبل الضريبة:',
    staffPerfTitle: (n) => `أداء الموظفين (${n})`,
    exportingBtn: 'جاري...',
    exportPerfPngBtn: 'تصدير الأداء PNG',
    noFinanceMoves: 'لا توجد حركات مالية.',
    staffAccountsTitle: 'الموظفون وأرقام PIN',
    openHrBtn: 'الرواتب والإجازات',
    empNameReq: 'الاسم *',
    empNamePh: 'أحمد علي',
    pinReq: 'PIN *',
    salaryCurrency: (c) => `الراتب (${c})`,
    salaryAmountCurrency: 'الراتب والعملة',
    addEmployeeBtn: 'إضافة',
    nameCol: 'الاسم',
    salaryCol: 'الراتب',
    actionCol: 'إجراء',
    noEmployeesYet: 'لا يوجد موظفون',
    advanceLeaveBtn: 'سلفة/إجازة',
    editTitle: 'تعديل',
    deleteTitle: 'حذف',
    changeAdminPinTitle: 'تغيير رمز المدير',
    setAdminPinTitle: 'تعيين رمز المدير',
    currentPinPh: 'الرمز الحالي',
    newPinPh: 'الرمز الجديد (4+)',
    updatePinBtn: 'تحديث الرمز',
    activateAdminPinBtn: 'تفعيل الرمز',
    createVoucherTitle: 'إصدار سند',
    paymentVoucherBtn: 'سند صرف',
    receiptVoucherBtn: 'سند قبض',
    voucherNoPh: 'رقم السند',
    partyReqLabel: 'الجهة *',
    partyPh: 'اسم الجهة أو المستفيد',
    categoryLabel: 'التصنيف',
    amountCurrencyReq: 'المبلغ والعملة *',
    paymentMethodLabel: 'الطريقة',
    noteLabel: 'البيان',
    notePh: 'البيان / الملاحظة...',
    autoPostExpense: 'ترحيل للمصاريف تلقائياً',
    issueVoucherBtn: 'إصدار السند',
    customCatsTitle: 'تصنيفات مخصصة',
    customCatPh: 'وقود، صيانة...',
    vouchersLogTitle: (n) => `السندات (${n})`,
    voucherNoCol: 'السند',
    typeCol: 'النوع',
    partyCol: 'الجهة',
    pngDeleteCol: 'إجراء',
    noVouchersYet: 'لا توجد سندات',
    receiptBadge: 'قبض',
    paymentBadge: 'صرف',
    auditCardTitle: 'سجل الرقابة',
    auditCardDesc: 'توثيق كافة العقود والتعديلات والغرامات والسندات بالوقت واسم الموظف.',
    openAuditCsvBtn: 'سجل الرقابة / CSV',
    backupCardTitle: 'النسخ والتسلسل',
    nextContractNo: 'العقد القادم:',
    nextBookingNo: 'الحجز القادم:',
    nextPaymentNo: 'الإيصال القادم:',
    downloadJsonBtn: 'نسخة احتياطية JSON',
    editEmpTitle: (name) => `تعديل: ${name}`,
    empNameField: 'الاسم',
    monthlySalaryField: (c) => `الراتب (${c})`,
    newPinOptionalField: 'PIN جديد (اختياري)',
    cancelBtn: 'إلغاء',
    saveChangesBtn: 'حفظ',
    deleteEmpTitle: 'حذف موظف',
    deleteEmpDesc: (name) => `حذف حساب "${name}"؟`,
    deleteEmpConfirm: 'حذف',
    deleteVoucherTitle: 'حذف السند',
    deleteVoucherDesc: (no) => `حذف السند #${no}؟`,
    deleteVoucherConfirm: 'حذف',
  },
  ku: {
    generalManager: 'ڕێڤەبەرێ گشتى',
    lockTitle: 'پانێلا ڕێڤەبەرى پاراستيە',
    lockDesc: (name) => `هەژمارا تە (${name}) كارمەندە. كۆدێ ڕێڤەبەرى بنڤيسە.`,
    unlockBtn: 'ڤەكرن ب كۆدى',
    backToOps: 'ڤەگەڕيان',
    taxSaved: (v) => `باج: ${v}%`,
    taxSaveFail: 'نەهاتە پاراستن',
    empFieldsErr: 'ناڤ و كۆد بنڤيسە',
    empAddFail: 'زێدە نەبوو',
    empAdded: (name) => `"${name}" هاتە زێدەكرن`,
    empUpdateFail: 'نەهاتە نووكرن',
    empUpdated: 'هاتە نووكرن',
    empDeleteFail: 'نەهاتە ژێبرن',
    empDeleted: 'هاتە ژێبرن',
    pinLengthErr: 'PIN كێمتر ژ 4 ژماران نەبيت',
    pinCurrentErr: 'كۆدێ نوكە خەلەتە',
    pinUpdateFail: 'نەهاتە نووكرن',
    pinUpdated: 'كۆد هاتە نووكرن',
    salaryUpdateFail: 'نەهاتە پاراستن',
    salaryUpdated: (name, money) => `مووچێ ${name}: ${money}`,
    hrAdded: 'هاتە تۆماركرن',
    hrAddFail: 'تۆمار نەبوو',
    hrDeleteFail: 'نەهاتە ژێبرن',
    catAdded: 'هاتە زێدەكرن',
    catAddFail: 'زێدە نەبوو',
    voucherFieldsErr: 'لايەن و كوژم بنڤيسە',
    voucherCreated: 'پسوولە هاتە دروستكرن',
    voucherCreateFail: 'دروست نەبوو',
    voucherDeleteFail: 'نەهاتە ژێبرن',
    voucherReceiptTitle: 'پسوولەيا وەرگرتنێ',
    voucherPaymentTitle: 'پسوولەيا خەرجكرنێ',
    voucherJournalTitle: 'قەيدا ڕۆژانە',
    voucherNoPrefix: 'پسوولە #',
    amountLabel: 'كوژم',
    dateLabel: 'بەروار',
    methodLabel: 'ڕێك',
    partyLabel: 'لايەن',
    descLabel: 'وەسف',
    byLabel: 'ژ لايێ',
    logoFail: 'لۆگۆ بارنەبوو',
    carouselMaxErr: 'هەرى زۆر 8 وێنە',
    carouselFail: 'بارنەبوو',
    gpsUnsupported: 'GPS پشتەڤان نينە',
    gpsSaved: (lat, lng) => `جهـ هاتە تۆماركرن (${lat}, ${lng})`,
    gpsDenied: 'ڕێ بدە GPS',
    gpsFail: 'GPS نەهاتە گرتن؛ ب دەست بنڤيسە',
    brandRequiredErr: 'ناڤێ نڤێسینگەهـ و ڕێڤەبەرى بنڤيسە',
    brandSaved: 'ڕێكخستن هاتنە پاراستن',
    brandSaveFail: 'نەهاتە پاراستن',
    financeReportTitle: 'پوختەيا قازانج و باجێ',
    periodSubtitle: (name, from, to) => `${name} · ${from} ← ${to}`,
    totalRevenue: 'داهات',
    expensesAndSalaries: 'خەرجى و مووچە',
    taxLabel: (rate) => `باج (${rate}%)`,
    netProfit: 'قازانجێ صافى',
    financialItemCol: 'بڕگە',
    valueCol: 'بها',
    rentalRevenueRow: 'داهاتێ كرێيان',
    extraReceiptsRow: 'پسوولێن وەرگرتنێ',
    maintenanceExpensesRow: 'خەرجى و صيانە',
    monthlySalariesRow: 'مووچە',
    staffAdvancesRow: 'پێشەكى',
    profitBeforeTaxRow: 'قازانج بەرى باجێ',
    taxDeductionRow: (rate) => `باج (${rate}%)`,
    perfReportTitle: 'كارێ كارمەندان',
    empCol: 'كارمەند',
    contractsCol: 'گرێبەست',
    cashCol: 'كاش',
    otherMethodsCol: 'يێن دى',
    totalCollectedCol: 'كۆمكرى',
    totalRow: 'كۆم',
    tabs: {
      brand: 'ناسنامە و باركۆد',
      analytics: 'قازانج و باج',
      staff: 'زێدەكرنا كارمەندان',
      vouchers: 'پسوولە و جۆر',
      audit: 'چاڤدێرى و پاشكەفت',
    },
    consoleTitle: 'ڕێڤەبەرى و ڕێكخستن',
    consoleSubtitle: 'تەرويسە، باركۆد و زێدەكرنا كارمەندان',
    devLicenseBtn: 'مۆڵەت',
    hrBtn: 'مووچە و پێشەكى',
    auditBtn: (c) => `چاڤدێرى (${c})`,
    previewHeaderTitle: 'پێشديتنا تەرويسەيێ (عەرەبى / بادينى / ئينگليزى)',
    officeAndLogoTitle: 'زانياريێن نڤێسینگەهـ و سيستەمى',
    changeLogo: 'گوهۆڕينا لۆگۆيێ',
    uploadLogo: 'باركرنا لۆگۆيێ',
    arHeaderTitle: 'تەرويسەيا عەرەبى',
    arNamePh: 'ناڤێ نڤێسینگەهێ *',
    arSubtitlePh: 'وەسف',
    arAddressPh: 'ناڤونيشان',
    kuHeaderTitle: 'تەرويسەيا بادينى',
    enHeaderTitle: 'تەرويسەيا ئينگليزى',
    managerNameLabel: 'ناڤێ ڕێڤەبەرى *',
    phone1Label: 'ژمارا تەلەفۆنا 1',
    phone2Label: 'ژمارا تەلەفۆنا 2',
    cityLabel: 'باژێڕ',
    cityPh: 'دهۆك / هەولێر',
    whatsappLabel: 'واتساب',
    emailLabel: 'ئيمەيل',
    gpsLabel: 'جهێ نڤێسینگەهێ (Maps / GPS)',
    gpsPlaceholder: 'لينكێ Google Maps يان پۆت...',
    gpsTitle: 'گرتنا GPS',
    locatingGps: 'دەستنيشانكرن...',
    pinMyGps: 'جهێ من GPS',
    pinnedCoords: 'پۆت:',
    currencyLabel: 'دراڤ',
    depositHoldDaysLabel: 'گرتنا تەئمينێ (ڕۆژ)',
    kmLimitLabel: 'سنورێ كیلۆمەتر/ڕۆژ',
    taxNumberLabel: 'ژمارا باجێ',
    termsSectionLabel: 'مەرجێن زێدە (3 زمان · هەر ڕێزەك خاڵەكە)',
    insertDefaultTermsBtn: 'ئێخستنا مەرجێن بنەڕەتى',
    defaultTermsInserted: 'مەرج هاتنە زێدەكرن',
    aiTranslateTermsBtn: 'وەرگێڕانا ئۆتۆماتيكى (بادينى / ئينگليزى)',
    aiTranslatingBtn: 'وەرگێڕان...',
    aiTranslateNoSourceErr: 'بەرى هینگێ مەرجێن عەرەبى بنڤيسە',
    aiTranslateSuccess: (count) => `${count} خاڵ هاتنە وەرگێڕان بۆ بادينى و ئينگليزى`,
    aiTranslateFail: 'وەرگێڕان سەرنەكەفت',
    clauseUnit: 'خاڵ',
    termsArTitle: '1. عەرەبى',
    termsArPh: 'هەر خاڵەك د ڕێزەكێ دا...',
    termsKuTitle: '2. كوردى بادينى',
    termsEnTitle: '3. English',
    promoTextsLabel: (n) => `ڕستێن پێشوازيێ (${n}/8)`,
    promoPh: 'ڕستەكا پێشوازيێ...',
    addBtn: 'زێدەكرن',
    carouselImagesLabel: (n) => `وێنێن سلايدەرى (${n}/8)`,
    uploadCarouselBtn: 'باركرنا وێنەى',
    savingBtn: 'تۆماردبيت...',
    saveAllBrandBtn: 'پاشكەفتكرنا ڕێكخستنان',
    licenseStatusTitle: 'ڕەوشا مۆڵەتێ',
    licenseActive: 'چالاكە',
    licenseInactive: 'نەچالاكە',
    planLabel: 'پاكێج:',
    lifetimeValidity: 'هەتا هەتا',
    expiresAtLabel: (dt, days) => `دوماهى: ${dt}${days !== null ? ` (${days} ڕۆژ)` : ''}`,
    contactDevToActivate: 'پەيوەنديێ ب گەشەپێدەرى بكە',
    whatsappRenewBtn: 'نووكرن (واتساب)',
    devModalBtn: 'چالاككرن',
    shareQrTitle: 'لينك و باركۆدێ پێشانگەهێ (QR)',
    copiedBtn: 'هاتە كۆپيكرن',
    copyLinkBtn: 'كۆپيكرنا لينكى',
    downloadQrBtn: 'داگرتنا QR',
    gpsQrTitle: 'باركۆدێ جهى (GPS)',
    capturingGps: 'تۆماردبيت...',
    pinCurrentLocation: 'جێگيركرنا جهى',
    downloadLocationQr: 'داگرتنا باركۆدێ جهى',
    openMapBtn: 'نەخشە',
    gpsQrEmptyHint: 'ل سەر «جێگيركرنا جهى» كليك بكە يان لينكێ Google Maps بنڤيسە.',
    fromDate: 'ژ',
    toDate: 'هەتا',
    taxRateInputLabel: 'باج (%)',
    saveBtn: 'پاشكەفت',
    financeSummaryPngBtn: 'پوختەيا قازانجان PNG',
    contractsLabel: 'گرێبەست:',
    maintShort: 'صيانە:',
    salariesShort: 'مووچە:',
    beforeTaxShort: 'بەرى باجێ:',
    staffPerfTitle: (n) => `كارێ كارمەندان (${n})`,
    exportingBtn: 'تۆماردبيت...',
    exportPerfPngBtn: 'هەناردە PNG',
    noFinanceMoves: 'چو لڤينێن دارايى نينن.',
    staffAccountsTitle: 'كارمەند و كۆدێن PIN',
    openHrBtn: 'مووچە و مۆڵەت',
    empNameReq: 'ناڤ *',
    empNamePh: 'ئەحمەد عەلى',
    pinReq: 'PIN *',
    salaryCurrency: (c) => `مووچە (${c})`,
    salaryAmountCurrency: 'مووچە و دراڤ',
    addEmployeeBtn: 'زێدەكرن',
    nameCol: 'ناڤ',
    salaryCol: 'مووچە',
    actionCol: 'كار',
    noEmployeesYet: 'چو كارمەند نينن',
    advanceLeaveBtn: 'پێشەكى/مۆڵەت',
    editTitle: 'گوهۆڕين',
    deleteTitle: 'ژێبرن',
    changeAdminPinTitle: 'گوهۆڕينا كۆدێ ڕێڤەبەرى',
    setAdminPinTitle: 'دانانا كۆدێ ڕێڤەبەرى',
    currentPinPh: 'كۆدێ نوكە',
    newPinPh: 'كۆدێ نوو (4+)',
    updatePinBtn: 'نووكرن',
    activateAdminPinBtn: 'چالاككرن',
    createVoucherTitle: 'دروستكرنا پسوولەيێ',
    paymentVoucherBtn: 'پسوولەيا خەرجكرنێ',
    receiptVoucherBtn: 'پسوولەيا وەرگرتنێ',
    voucherNoPh: 'ژمارە',
    partyReqLabel: 'لايەن *',
    partyPh: 'ناڤێ لايەنى',
    categoryLabel: 'جۆر',
    amountCurrencyReq: 'كوژم و دراڤ *',
    paymentMethodLabel: 'ڕێك',
    noteLabel: 'ڕوونكرن',
    notePh: 'تێبينى / وەسف...',
    autoPostExpense: 'تۆماركرن د خەرجيان دا',
    issueVoucherBtn: 'دروستكرنا پسوولەيێ',
    customCatsTitle: 'جۆرێن تايبەت',
    customCatPh: 'بەنزين، صيانە...',
    vouchersLogTitle: (n) => `پسوولە (${n})`,
    voucherNoCol: 'ژمارە',
    typeCol: 'جۆر',
    partyCol: 'لايەن',
    pngDeleteCol: 'كار',
    noVouchersYet: 'چو پسوولە نينن',
    receiptBadge: 'وەرگرتن',
    paymentBadge: 'خەرجكرن',
    auditCardTitle: 'تۆمارا چاڤدێريێ',
    auditCardDesc: 'تۆماركرنا هەمى گرێبەست و گوهۆڕين و غەرامە و پسوولان دگەل دەم و ناڤى.',
    openAuditCsvBtn: 'چاڤدێرى / CSV',
    backupCardTitle: 'پاشكەفت و زنجيرە',
    nextContractNo: 'گرێبەستا بهێت:',
    nextBookingNo: 'حەجزا بهێت:',
    nextPaymentNo: 'پسوولەيا بهێت:',
    downloadJsonBtn: 'پاشكەفتا تەمام JSON',
    editEmpTitle: (name) => `گوهۆڕين: ${name}`,
    empNameField: 'ناڤ',
    monthlySalaryField: (c) => `مووچە (${c})`,
    newPinOptionalField: 'PIN نوو (بژاردە)',
    cancelBtn: 'هەلوەشاندن',
    saveChangesBtn: 'پاشكەفت',
    deleteEmpTitle: 'ژێبرنا كارمەندى',
    deleteEmpDesc: (name) => `ژێبرنا "${name}"؟`,
    deleteEmpConfirm: 'ژێبرن',
    deleteVoucherTitle: 'ژێبرنا پسوولەيێ',
    deleteVoucherDesc: (no) => `ژێبرنا پسوولەيا #${no}؟`,
    deleteVoucherConfirm: 'ژێبرن',
  },
  en: {
    generalManager: 'General Manager',
    lockTitle: 'Admin Console Protected',
    lockDesc: (name) => `Signed in as ${name}. Enter Manager PIN to continue.`,
    unlockBtn: 'Unlock (PIN)',
    backToOps: 'Back',
    taxSaved: (v) => `Tax: ${v}%`,
    taxSaveFail: 'Save failed',
    empFieldsErr: 'Enter name and PIN',
    empAddFail: 'Add failed',
    empAdded: (name) => `Added "${name}"`,
    empUpdateFail: 'Update failed',
    empUpdated: 'Updated',
    empDeleteFail: 'Delete failed',
    empDeleted: 'Staff deleted',
    pinLengthErr: 'PIN min 4 chars',
    pinCurrentErr: 'Wrong current PIN',
    pinUpdateFail: 'Update failed',
    pinUpdated: 'PIN updated',
    salaryUpdateFail: 'Save failed',
    salaryUpdated: (name, money) => `${name}: ${money}`,
    hrAdded: 'Recorded',
    hrAddFail: 'Record failed',
    hrDeleteFail: 'Delete failed',
    catAdded: 'Category added',
    catAddFail: 'Add failed',
    voucherFieldsErr: 'Enter party and amount',
    voucherCreated: 'Voucher issued',
    voucherCreateFail: 'Create failed',
    voucherDeleteFail: 'Delete failed',
    voucherReceiptTitle: 'Receipt Voucher',
    voucherPaymentTitle: 'Payment Voucher',
    voucherJournalTitle: 'Journal Entry',
    voucherNoPrefix: 'Voucher #',
    amountLabel: 'Amount',
    dateLabel: 'Date',
    methodLabel: 'Method',
    partyLabel: 'Party',
    descLabel: 'Note',
    byLabel: 'By',
    logoFail: 'Logo upload failed',
    carouselMaxErr: 'Max 8 images',
    carouselFail: 'Upload failed',
    gpsUnsupported: 'GPS not supported',
    gpsSaved: (lat, lng) => `Location pinned (${lat}, ${lng})`,
    gpsDenied: 'Allow location access',
    gpsFail: 'GPS failed; enter coordinates manually',
    brandRequiredErr: 'Enter office & manager name',
    brandSaved: 'Settings saved',
    brandSaveFail: 'Save failed',
    financeReportTitle: 'Profit & Tax Summary',
    periodSubtitle: (name, from, to) => `${name} · ${from} → ${to}`,
    totalRevenue: 'Revenue',
    expensesAndSalaries: 'Expenses & Payroll',
    taxLabel: (rate) => `Tax (${rate}%)`,
    netProfit: 'Net Profit',
    financialItemCol: 'Item',
    valueCol: 'Value',
    rentalRevenueRow: 'Rental Revenue',
    extraReceiptsRow: 'Extra Receipts',
    maintenanceExpensesRow: 'Expenses & Maint.',
    monthlySalariesRow: 'Salaries',
    staffAdvancesRow: 'Advances',
    profitBeforeTaxRow: 'Before Tax',
    taxDeductionRow: (rate) => `Tax (${rate}%)`,
    perfReportTitle: 'Staff Performance',
    empCol: 'Staff',
    contractsCol: 'Contracts',
    cashCol: 'Cash',
    otherMethodsCol: 'Other',
    totalCollectedCol: 'Collected',
    totalRow: 'Total',
    tabs: {
      brand: 'Brand & QR',
      analytics: 'Profit & Tax',
      staff: 'Add Staff',
      vouchers: 'Vouchers',
      audit: 'Audit & Backup',
    },
    consoleTitle: 'Admin & Settings',
    consoleSubtitle: 'Branding, QR codes & adding staff',
    devLicenseBtn: 'License',
    hrBtn: 'HR & Payroll',
    auditBtn: (c) => `Audit (${c})`,
    previewHeaderTitle: 'Print Header Preview (AR / KU / EN)',
    officeAndLogoTitle: 'Office & System Settings',
    changeLogo: 'Change Logo',
    uploadLogo: 'Upload Logo',
    arHeaderTitle: 'Arabic Header',
    arNamePh: 'Office Name *',
    arSubtitlePh: 'Subtitle',
    arAddressPh: 'Address',
    kuHeaderTitle: 'Kurdish Badini Header',
    enHeaderTitle: 'English Header',
    managerNameLabel: 'Manager Name *',
    phone1Label: 'Phone 1',
    phone2Label: 'Phone 2',
    cityLabel: 'City',
    cityPh: 'Duhok / Erbil',
    whatsappLabel: 'WhatsApp',
    emailLabel: 'Email',
    gpsLabel: 'Office Map (Maps / GPS)',
    gpsPlaceholder: 'Google Maps URL or coordinates...',
    gpsTitle: 'Capture GPS location',
    locatingGps: 'Locating...',
    pinMyGps: 'Pin GPS',
    pinnedCoords: 'Coords:',
    currencyLabel: 'Currency',
    depositHoldDaysLabel: 'Deposit Hold (Days)',
    kmLimitLabel: 'Daily KM Limit',
    taxNumberLabel: 'Tax ID',
    termsSectionLabel: 'Additional Terms (3 Languages · 1 line per clause)',
    insertDefaultTermsBtn: 'Insert Default Terms',
    defaultTermsInserted: 'Default terms inserted',
    aiTranslateTermsBtn: 'Auto-Translate (KU & EN)',
    aiTranslatingBtn: 'Translating...',
    aiTranslateNoSourceErr: 'Enter Arabic terms first to translate',
    aiTranslateSuccess: (count) => `Translated ${count} clauses to Badini & English`,
    aiTranslateFail: 'Auto-translation failed',
    clauseUnit: 'clauses',
    termsArTitle: '1. Arabic',
    termsArPh: 'One clause per line...',
    termsKuTitle: '2. Kurdish Badini',
    termsEnTitle: '3. English',
    promoTextsLabel: (n) => `Promo Phrases (${n}/8)`,
    promoPh: 'Add phrase...',
    addBtn: 'Add',
    carouselImagesLabel: (n) => `Slider Images (${n}/8)`,
    uploadCarouselBtn: 'Upload Image',
    savingBtn: 'Saving...',
    saveAllBrandBtn: 'Save Settings',
    licenseStatusTitle: 'License',
    licenseActive: 'Active',
    licenseInactive: 'Inactive',
    planLabel: 'Plan:',
    lifetimeValidity: 'Lifetime',
    expiresAtLabel: (dt, days) => `Expires: ${dt}${days !== null ? ` (${days}d)` : ''}`,
    contactDevToActivate: 'Contact developer to activate',
    whatsappRenewBtn: 'Renew (WhatsApp)',
    devModalBtn: 'Activate',
    shareQrTitle: 'Showcase Link & QR',
    copiedBtn: 'Copied',
    copyLinkBtn: 'Copy Link',
    downloadQrBtn: 'Download QR',
    gpsQrTitle: 'Location QR (GPS)',
    capturingGps: 'Locating...',
    pinCurrentLocation: 'Pin Location',
    downloadLocationQr: 'Download Location QR',
    openMapBtn: 'Open Map',
    gpsQrEmptyHint: 'Tap "Pin Location" or paste a Google Maps URL to generate QR.',
    fromDate: 'From',
    toDate: 'To',
    taxRateInputLabel: 'Tax (%)',
    saveBtn: 'Save',
    financeSummaryPngBtn: 'Profit PNG',
    contractsLabel: 'Contracts:',
    maintShort: 'Maint.:',
    salariesShort: 'Payroll:',
    beforeTaxShort: 'Pre-Tax:',
    staffPerfTitle: (n) => `Staff Performance (${n})`,
    exportingBtn: 'Exporting...',
    exportPerfPngBtn: 'Export PNG',
    noFinanceMoves: 'No records in period.',
    staffAccountsTitle: 'Staff Accounts & PINs',
    openHrBtn: 'Payroll & Leaves',
    empNameReq: 'Name *',
    empNamePh: 'Ahmed Ali',
    pinReq: 'PIN *',
    salaryCurrency: (c) => `Salary (${c})`,
    salaryAmountCurrency: 'Salary & Currency',
    addEmployeeBtn: 'Add',
    nameCol: 'Name',
    salaryCol: 'Salary',
    actionCol: 'Action',
    noEmployeesYet: 'No staff yet',
    advanceLeaveBtn: 'Advance/Leave',
    editTitle: 'Edit',
    deleteTitle: 'Delete',
    changeAdminPinTitle: 'Change Admin PIN',
    setAdminPinTitle: 'Set Admin PIN',
    currentPinPh: 'Current PIN',
    newPinPh: 'New PIN (4+)',
    updatePinBtn: 'Update PIN',
    activateAdminPinBtn: 'Enable PIN',
    createVoucherTitle: 'Issue Voucher',
    paymentVoucherBtn: 'Payment',
    receiptVoucherBtn: 'Receipt',
    voucherNoPh: 'Voucher #',
    partyReqLabel: 'Party *',
    partyPh: 'Party / recipient name',
    categoryLabel: 'Category',
    amountCurrencyReq: 'Amount & Currency *',
    paymentMethodLabel: 'Method',
    noteLabel: 'Note',
    notePh: 'Note / details...',
    autoPostExpense: 'Post to expenses ledger',
    issueVoucherBtn: 'Issue Voucher',
    customCatsTitle: 'Custom Categories',
    customCatPh: 'Fuel, Maint...',
    vouchersLogTitle: (n) => `Vouchers (${n})`,
    voucherNoCol: 'Voucher #',
    typeCol: 'Type',
    partyCol: 'Party',
    pngDeleteCol: 'Action',
    noVouchersYet: 'No vouchers',
    receiptBadge: 'Receipt',
    paymentBadge: 'Payment',
    auditCardTitle: 'Audit Log',
    auditCardDesc: 'Logs all contracts, edits, swaps, fines & vouchers with timestamps and staff names.',
    openAuditCsvBtn: 'Audit Log / CSV',
    backupCardTitle: 'Backup & Numbering',
    nextContractNo: 'Next Contract:',
    nextBookingNo: 'Next Booking:',
    nextPaymentNo: 'Next Receipt:',
    downloadJsonBtn: 'Download JSON Backup',
    editEmpTitle: (name) => `Edit: ${name}`,
    empNameField: 'Name',
    monthlySalaryField: (c) => `Salary (${c})`,
    newPinOptionalField: 'New PIN (optional)',
    cancelBtn: 'Cancel',
    saveChangesBtn: 'Save',
    deleteEmpTitle: 'Delete Staff',
    deleteEmpDesc: (name) => `Delete "${name}"?`,
    deleteEmpConfirm: 'Delete',
    deleteVoucherTitle: 'Delete Voucher',
    deleteVoucherDesc: (no) => `Delete voucher #${no}?`,
    deleteVoucherConfirm: 'Delete',
  },
};

interface AdminConsoleProps {
  uid: string;
  userEmail?: string | null;
  office: OfficeSettings;
  vehicles: Vehicle[];
  employees: EmployeeAccount[];
  hrEntries: HrEntry[];
  actor: SessionActor;
  hasAdminPin: boolean;
  adminPinHash: string;
  lang: AppLanguage;
  isDeveloperMode?: boolean;
  licenseVerification?: LicenseVerificationResult | null;
  onOpenDeveloperLicense?: () => void;
  onRequestAdminUnlock: () => void;
  onAdminPinUpdated: (newHash: string) => void;
  onBackToDashboard: () => void;
  onRefreshWorkspace: () => Promise<void>;
  onRecordAudit?: (
    category: AuditLogCategory,
    action: string,
    target: string,
    details: string
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'brand' | 'staff';

function splitOfficePhones(raw?: string): { first: string; second: string } {
  const parts = String(raw || '')
    .split(/\s*[\/|,،\n]+\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    first: parts[0] || '',
    second: parts[1] || '',
  };
}

function triggerDataUrlDownload(dataUrl: string, fileName: string) {
  if (!dataUrl || typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function AdminConsole({
  uid,
  userEmail,
  office,
  vehicles,
  employees,
  hrEntries,
  actor,
  hasAdminPin,
  adminPinHash,
  lang,
  isDeveloperMode = false,
  licenseVerification,
  onOpenDeveloperLicense,
  onRequestAdminUnlock,
  onAdminPinUpdated,
  onBackToDashboard,
  onRefreshWorkspace,
  onRecordAudit,
  onNotify,
}: AdminConsoleProps) {
  const t = pickText(lang, ADMIN_TEXT);
  const currency = office.currency || '$';
  const [activeTab, setActiveTab] = useState<AdminTab>('brand');
  const [busy, setBusy] = useState(false);

  // Staff & PIN
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpPin, setNewEmpPin] = useState('');
  const [newEmpSalary, setNewEmpSalary] = useState('0');
  const [newEmpSalaryCurrency, setNewEmpSalaryCurrency] = useState<Currency>(currency);
  const [editEmp, setEditEmp] = useState<{
    emp: EmployeeAccount;
    name: string;
    pin: string;
    salary: string;
    salaryCurrency: Currency;
  } | null>(null);
  const [deleteEmpTarget, setDeleteEmpTarget] = useState<EmployeeAccount | null>(null);

  const [currAdminPin, setCurrAdminPin] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');

  // HR modal
  const [hrModalOpen, setHrModalOpen] = useState(false);
  const [hrInitialEmp, setHrInitialEmp] = useState<string | undefined>(undefined);

  // Trilingual Brand + Storefront + Print Header
  const [officeNameAr, setOfficeNameAr] = useState(office.officeNameAr || '');
  const [officeSubtitleAr, setOfficeSubtitleAr] = useState(office.officeSubtitleAr || '');
  const [officeAddressAr, setOfficeAddressAr] = useState(office.officeAddressAr || '');
  const [officeNameKu, setOfficeNameKu] = useState(office.officeNameKu || '');
  const [officeSubtitleKu, setOfficeSubtitleKu] = useState(office.officeSubtitleKu || '');
  const [officeAddressKu, setOfficeAddressKu] = useState(office.officeAddressKu || '');
  const [officeNameEn, setOfficeNameEn] = useState(office.officeNameEn || '');
  const [officeSubtitleEn, setOfficeSubtitleEn] = useState(office.officeSubtitleEn || '');
  const [officeAddressEn, setOfficeAddressEn] = useState(office.officeAddressEn || '');
  const [phone1, setPhone1] = useState(() => splitOfficePhones(office.phones).first);
  const [phone2Num, setPhone2Num] = useState(() => splitOfficePhones(office.phones).second);
  const [whatsapp, setWhatsapp] = useState(office.phone2 || '');
  const [city, setCity] = useState(office.city || '');
  const [email, setEmail] = useState(office.email || '');
  const [mapUrl, setMapUrl] = useState(office.mapUrl || '');
  const [websiteUrl, setWebsiteUrl] = useState(office.websiteUrl || getOfficeShareUrl(uid));
  const [managerName, setManagerName] = useState(office.managerName || '');
  const [taxNumber, setTaxNumber] = useState(office.taxNumber || '');
  const [currencyDraft, setCurrencyDraft] = useState<Currency>(office.currency || '$');
  const [depositHoldDays, setDepositHoldDays] = useState(office.depositHoldDays ?? 20);
  const [defaultKmLimitPerDay, setDefaultKmLimitPerDay] = useState(
    office.defaultKmLimitPerDay ?? 250
  );
  const [contractTerms, setContractTerms] = useState(office.contractTerms || '');
  const [contractTermsKu, setContractTermsKu] = useState(office.contractTermsKu || '');
  const [contractTermsEn, setContractTermsEn] = useState(office.contractTermsEn || '');
  const [logoUrl, setLogoUrl] = useState(office.logoUrl || '');
  const [logoMediaId, setLogoMediaId] = useState(office.logoMediaId || '');
  const [carouselTexts, setCarouselTexts] = useState<string[]>(office.carouselTexts || []);
  const [newPhrase, setNewPhrase] = useState('');
  const [carouselItems, setCarouselItems] = useState<{ mediaId: string; url: string }[]>(() => {
    const ids = office.carouselMediaIds || [];
    const urls = office.carouselImages || [];
    return ids.map((id, i) => ({ mediaId: id, url: urls[i] || '' })).filter((x) => x.url);
  });

  const officeShareUrl = getOfficeShareUrl(uid);
  const [shareLinkQr, setShareLinkQr] = useState('');
  const [locationQr, setLocationQr] = useState('');
  const [locatingGps, setLocatingGps] = useState(false);
  const [translatingTerms, setTranslatingTerms] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const normalizedMapUrl = useMemo(() => normalizeMapLocationUrl(mapUrl), [mapUrl]);
  const parsedCoords = useMemo(() => extractCoordsFromMapInput(mapUrl), [mapUrl]);

  useEffect(() => {
    setOfficeNameAr(office.officeNameAr || '');
    setOfficeSubtitleAr(office.officeSubtitleAr || '');
    setOfficeAddressAr(office.officeAddressAr || '');
    setOfficeNameKu(office.officeNameKu || '');
    setOfficeSubtitleKu(office.officeSubtitleKu || '');
    setOfficeAddressKu(office.officeAddressKu || '');
    setOfficeNameEn(office.officeNameEn || '');
    setOfficeSubtitleEn(office.officeSubtitleEn || '');
    setOfficeAddressEn(office.officeAddressEn || '');
    const split = splitOfficePhones(office.phones);
    setPhone1(split.first);
    setPhone2Num(split.second);
    setWhatsapp(office.phone2 || '');
    setCity(office.city || '');
    setEmail(office.email || '');
    setMapUrl(office.mapUrl || '');
    setWebsiteUrl(office.websiteUrl || getOfficeShareUrl(uid));
    setManagerName(office.managerName || '');
    setTaxNumber(office.taxNumber || '');
    setCurrencyDraft(office.currency || '$');
    setNewEmpSalaryCurrency(office.currency || '$');
    setDepositHoldDays(office.depositHoldDays ?? 20);
    setDefaultKmLimitPerDay(office.defaultKmLimitPerDay ?? 250);
    setContractTerms(office.contractTerms || '');
    setContractTermsKu(office.contractTermsKu || '');
    setContractTermsEn(office.contractTermsEn || '');
    setLogoUrl(office.logoUrl || '');
    setLogoMediaId(office.logoMediaId || '');
    setCarouselTexts(office.carouselTexts || []);
    const ids = office.carouselMediaIds || [];
    const urls = office.carouselImages || [];
    setCarouselItems(ids.map((id, i) => ({ mediaId: id, url: urls[i] || '' })).filter((x) => x.url));
  }, [office, uid]);

  useEffect(() => {
    let active = true;
    generateQrPngDataUrl(officeShareUrl, 340, { icon: 'link', subLabel: 'RTM' }).then((url) => {
      if (active) setShareLinkQr(url);
    });
    return () => {
      active = false;
    };
  }, [officeShareUrl]);

  useEffect(() => {
    let active = true;
    if (isSafeHttpUrl(normalizedMapUrl)) {
      generateQrPngDataUrl(normalizedMapUrl, 340, { icon: 'location', subLabel: 'GPS' }).then((url) => {
        if (active) setLocationQr(url);
      });
    } else {
      setLocationQr('');
    }
    return () => {
      active = false;
    };
  }, [normalizedMapUrl]);

  if (actor.role !== 'ADMIN') {
    return (
      <div className="card-custom p-6 sm:p-10 text-center max-w-lg mx-auto space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="font-display text-lg font-extrabold">{t.lockTitle}</h3>
        <p className="text-sm opacity-80">{t.lockDesc(actor.name)}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onRequestAdminUnlock}
            className="btn-grad-primary px-6 py-2.5 text-sm font-extrabold"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.unlockBtn}</span>
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-4 py-2.5 rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold"
          >
            {t.backToOps}
          </button>
        </div>
      </div>
    );
  }

  // Handlers
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim() || !newEmpPin.trim()) {
      onNotify(t.empFieldsErr, 'error');
      return;
    }
    setBusy(true);
    try {
      const created = await addEmployeeRecord(
        uid,
        newEmpName.trim(),
        newEmpPin.trim(),
        Math.max(0, Math.round(Number(newEmpSalary || 0))),
        newEmpSalaryCurrency
      );
      await onRecordAudit?.(
        'hr',
        'إضافة موظف',
        created.name,
        `راتب: ${formatMoney(created.salary, created.salaryCurrency || newEmpSalaryCurrency)}`
      );
      await onRefreshWorkspace();
      setNewEmpName('');
      setNewEmpPin('');
      setNewEmpSalary('0');
      setNewEmpSalaryCurrency(currency);
      SoundFX.playSuccess();
      onNotify(t.empAdded(created.name));
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.empAddFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmp || !editEmp.name.trim()) return;
    setBusy(true);
    try {
      const cleanSalary = Math.max(0, Math.round(Number(editEmp.salary || 0)));
      await updateEmployeeRecord(uid, editEmp.emp.id, {
        name: editEmp.name.trim(),
        salary: cleanSalary,
        salaryCurrency: editEmp.salaryCurrency,
        newPin: editEmp.pin.trim() || undefined,
        existingPinHash: editEmp.emp.pinHash,
      });
      await onRecordAudit?.(
        'hr',
        'تعديل بيانات موظف',
        editEmp.name.trim(),
        `الراتب: ${formatMoney(cleanSalary, editEmp.salaryCurrency)}`
      );
      await onRefreshWorkspace();
      setEditEmp(null);
      SoundFX.playSuccess();
      onNotify(t.empUpdated);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.empUpdateFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteEmployee = async () => {
    if (!deleteEmpTarget) return;
    setBusy(true);
    try {
      await deleteEmployeeRecord(uid, deleteEmpTarget.id);
      await onRecordAudit?.('hr', 'حذف موظف', deleteEmpTarget.name, '');
      await onRefreshWorkspace();
      setDeleteEmpTarget(null);
      SoundFX.playSuccess();
      onNotify(t.empDeleted);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.empDeleteFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminPin.trim() || newAdminPin.trim().length < 4) {
      onNotify(t.pinLengthErr, 'error');
      return;
    }
    if (hasAdminPin) {
      const ok = adminPinHash ? await verifyPin(adminPinHash, currAdminPin.trim()) : false;
      if (!ok) {
        onNotify(t.pinCurrentErr, 'error');
        return;
      }
    }
    setBusy(true);
    try {
      const nextHash = await saveAdminPin(uid, newAdminPin.trim());
      onAdminPinUpdated(nextHash);
      await onRecordAudit?.('admin', 'تغيير رمز PIN للإدارة', actor.name, '');
      setCurrAdminPin('');
      setNewAdminPin('');
      SoundFX.playSuccess();
      onNotify(t.pinUpdated);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.pinUpdateFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSalaryFromHr = async (
    empId: string,
    name: string,
    salary: number,
    salaryCurrency: Currency
  ) => {
    const emp = employees.find((x) => x.id === empId);
    setBusy(true);
    try {
      await updateEmployeeRecord(uid, empId, {
        name,
        salary,
        salaryCurrency,
        existingPinHash: emp?.pinHash,
      });
      await onRecordAudit?.('hr', 'تحديث راتب موظف', name, formatMoney(salary, salaryCurrency));
      await onRefreshWorkspace();
      SoundFX.playSuccess();
      onNotify(t.salaryUpdated(name, formatMoney(salary, salaryCurrency)));
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.salaryUpdateFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddHrEntry = async (payload: {
    employeeId: string;
    employeeName: string;
    kind: HrEntryKind;
    amount: number;
    currency?: Currency;
    entryDate: string;
    note: string;
  }): Promise<boolean> => {
    setBusy(true);
    try {
      await addHrEntryRecord(uid, {
        employeeId: payload.employeeId,
        employeeName: payload.employeeName,
        kind: payload.kind,
        amount: payload.amount,
        currency: payload.currency || currency,
        entryDate: payload.entryDate,
        note: payload.note,
        recordedBy: actor.name,
      });
      await onRecordAudit?.('hr', `حركة موظف (${payload.kind})`, payload.employeeName, payload.note || String(payload.amount));
      await onRefreshWorkspace();
      SoundFX.playSuccess();
      onNotify(t.hrAdded);
      return true;
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.hrAddFail), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteHrEntry = async (entryId: string) => {
    setBusy(true);
    try {
      await deleteHrEntryRecord(uid, entryId);
      await onRefreshWorkspace();
      SoundFX.playSuccess();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.hrDeleteFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleLogoUpload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 28000);
      const id = await savePublicMediaItem(uid, 'logo', dataUrl);
      setLogoUrl(dataUrl);
      setLogoMediaId(id);
      SoundFX.playSuccess();
    } catch {
      onNotify(t.logoFail, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCarouselImage = async (file?: File) => {
    if (!file) return;
    if (carouselItems.length >= 8) {
      onNotify(t.carouselMaxErr, 'error');
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1440, 240000);
      const mediaId = await savePublicMediaItem(uid, 'carousel', dataUrl);
      setCarouselItems((prev) => [...prev, { mediaId, url: dataUrl }]);
      SoundFX.playSuccess();
    } catch {
      onNotify(t.carouselFail, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify(t.gpsUnsupported, 'error');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const gMapsUrl = buildGoogleMapsCoordsUrl(lat, lng);
        setMapUrl(gMapsUrl);
        try {
          const updatedOffice = await updateOfficeSettings(
            uid,
            { mapUrl: gMapsUrl },
            office
          );
          await syncPublicShowcase(uid, updatedOffice, vehicles);
          await onRefreshWorkspace();
          await onRecordAudit?.('admin', 'تثبيت إحداثيات الموقع GPS', `${lat}, ${lng}`, gMapsUrl);
          SoundFX.playSuccess();
          onNotify(t.gpsSaved(lat, lng));
        } catch (err) {
          onNotify(formatFirestoreActionError(err, t.brandSaveFail), 'error');
        } finally {
          setLocatingGps(false);
        }
      },
      (err) => {
        setLocatingGps(false);
        onNotify(err.code === 1 ? t.gpsDenied : t.gpsFail, 'error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSaveBrandSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officeNameAr.trim() || !managerName.trim()) {
      onNotify(t.brandRequiredErr, 'error');
      return;
    }
    const cleanMapUrl = normalizeMapLocationUrl(mapUrl);
    if (cleanMapUrl !== mapUrl) {
      setMapUrl(cleanMapUrl);
    }
    setBusy(true);
    try {
      const updatedOffice = await updateOfficeSettings(
        uid,
        {
          officeNameAr: officeNameAr.trim(),
          officeSubtitleAr: officeSubtitleAr.trim(),
          officeAddressAr: officeAddressAr.trim(),
          officeNameKu: officeNameKu.trim(),
          officeSubtitleKu: officeSubtitleKu.trim(),
          officeAddressKu: officeAddressKu.trim(),
          officeNameEn: officeNameEn.trim(),
          officeSubtitleEn: officeSubtitleEn.trim(),
          officeAddressEn: officeAddressEn.trim(),
          phones: [phone1.trim(), phone2Num.trim()].filter(Boolean).join(' / '),
          phone2: whatsapp.trim(),
          city: city.trim(),
          email: email.trim(),
          mapUrl: isSafeHttpUrl(cleanMapUrl) ? cleanMapUrl : '',
          websiteUrl: websiteUrl.trim() || officeShareUrl,
          managerName: managerName.trim(),
          taxNumber: taxNumber.trim(),
          currency: currencyDraft,
          depositHoldDays: Math.max(0, Math.round(Number(depositHoldDays || 20))),
          defaultKmLimitPerDay: Math.max(0, Math.round(Number(defaultKmLimitPerDay || 250))),
          contractTerms: contractTerms.trim().slice(0, 3000),
          contractTermsKu: contractTermsKu.trim().slice(0, 3000),
          contractTermsEn: contractTermsEn.trim().slice(0, 3000),
          logoMediaId: logoMediaId || undefined,
          logoUrl: logoUrl || undefined,
          carouselTexts,
          carouselMediaIds: carouselItems.map((c) => c.mediaId),
          carouselImages: carouselItems.map((c) => c.url),
          officeBarcode: officeShareUrl,
        },
        office
      );
      await syncPublicShowcase(uid, updatedOffice, vehicles);
      await onRecordAudit?.('admin', 'تحديث هوية المكتب والترويسة', updatedOffice.officeNameAr, '');
      await onRefreshWorkspace();
      SoundFX.playSuccess();
      onNotify(t.brandSaved);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.brandSaveFail), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAiTranslateTerms = async () => {
    const lines = contractTerms
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      onNotify(t.aiTranslateNoSourceErr, 'error');
      return;
    }
    setTranslatingTerms(true);
    try {
      const resp = await fetch('/api/translate-terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        translations?: Array<{ index: number; ku: string; en: string }>;
        error?: string;
      };
      if (!resp.ok || !Array.isArray(payload.translations)) {
        throw new Error(payload.error || t.aiTranslateFail);
      }
      const sorted = [...payload.translations].sort((a, b) => a.index - b.index);
      const kuText = sorted.map((item) => item.ku?.trim() || '').filter(Boolean).join('\n');
      const enText = sorted.map((item) => item.en?.trim() || '').filter(Boolean).join('\n');
      if (kuText) setContractTermsKu(kuText.slice(0, 3000));
      if (enText) setContractTermsEn(enText.slice(0, 3000));
      SoundFX.playSuccess();
      onNotify(t.aiTranslateSuccess(sorted.length));
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t.aiTranslateFail;
      onNotify(msg, 'error');
    } finally {
      setTranslatingTerms(false);
    }
  };

  const adminTabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'brand', label: t.tabs.brand, icon: QrCode },
    { id: 'staff', label: t.tabs.staff, icon: Users },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="card-custom p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl btn-grad-primary flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold">{t.consoleTitle}</h2>
            <p className="text-xs opacity-75">{t.consoleSubtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          {isDeveloperMode && onOpenDeveloperLicense && (
            <button
              type="button"
              onClick={onOpenDeveloperLicense}
              className="btn-grad-admin h-[40px] px-3.5 text-xs font-extrabold whitespace-nowrap justify-center"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t.devLicenseBtn}</span>
            </button>
          )}
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="grid grid-cols-2 sm:inline-flex gap-2 w-full sm:w-auto">
        {adminTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 sm:px-4 min-h-[42px] rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all text-center ${
                active
                  ? 'btn-grad-primary text-white shadow-md'
                  : 'bg-[var(--app-surface)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)] hover:border-[var(--theme-border-accent)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BRAND, TRILINGUAL PRINT HEADER, QRs & CAROUSEL */}
      {activeTab === 'brand' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5 min-w-0">
            {/* Live Trilingual Print Header Preview */}
            <div className="card-custom p-4 space-y-2.5">
              <div className="text-xs font-extrabold opacity-75">{t.previewHeaderTitle}</div>
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[540px] border-2 border-black grid grid-cols-12 text-center items-stretch bg-white text-black rounded-lg overflow-hidden">
                  <div className="col-span-4 border-l-2 border-black p-2.5 flex flex-col justify-center text-[11px] leading-snug">
                    <div className="font-bold text-sm">{officeNameKu || officeNameAr}</div>
                    {officeSubtitleKu && <div>{officeSubtitleKu}</div>}
                    {officeAddressKu && <div>{officeAddressKu}</div>}
                    {(phone1.trim() || phone2Num.trim()) && (
                      <div className="font-mono-num mt-0.5">
                        {[phone1.trim(), phone2Num.trim()].filter(Boolean).join(' / ')}
                      </div>
                    )}
                  </div>
                  <div className="col-span-4 border-l-2 border-black p-2.5 flex flex-col justify-center items-center">
                    <div className="text-red-700 font-bold text-lg tracking-tight leading-none">
                      {officeNameEn || 'rTm Rent A Car'}
                    </div>
                    {officeSubtitleEn && (
                      <div className="text-red-700 font-semibold text-xs mt-1">{officeSubtitleEn}</div>
                    )}
                    {officeAddressEn && <div className="text-[11px] mt-1">{officeAddressEn}</div>}
                  </div>
                  <div className="col-span-4 p-2.5 flex flex-col justify-center text-[11px] leading-snug">
                    <div className="font-bold text-sm">{officeNameAr}</div>
                    {officeSubtitleAr && <div>{officeSubtitleAr}</div>}
                    {officeAddressAr && <div>{officeAddressAr}</div>}
                    {(phone1.trim() || phone2Num.trim()) && (
                      <div className="font-mono-num mt-0.5">
                        {[phone1.trim(), phone2Num.trim()].filter(Boolean).join(' / ')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveBrandSettings} className="card-custom p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border-soft)] pb-3">
                <div className="flex items-center gap-2 font-display text-base font-extrabold">
                  <Building2 className="w-5 h-5 text-[var(--theme-accent-primary)]" />
                  <span>{t.officeAndLogoTitle}</span>
                </div>
                <div className="flex items-center gap-2">
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt={officeNameAr}
                      className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-[var(--theme-border-accent)]"
                    />
                  )}
                  <label className="btn-grad-info px-3 py-1.5 text-xs cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{logoUrl ? t.changeLogo : t.uploadLogo}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleLogoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('');
                        setLogoMediaId('');
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Trilingual headers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                <div className="space-y-2 p-3 rounded-xl bg-[var(--app-surface-muted)]">
                  <div className="text-xs font-extrabold">{t.arHeaderTitle}</div>
                  <input
                    required
                    type="text"
                    value={officeNameAr}
                    onChange={(e) => setOfficeNameAr(e.target.value)}
                    placeholder={t.arNamePh}
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeSubtitleAr}
                    onChange={(e) => setOfficeSubtitleAr(e.target.value)}
                    placeholder={t.arSubtitlePh}
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeAddressAr}
                    onChange={(e) => setOfficeAddressAr(e.target.value)}
                    placeholder={t.arAddressPh}
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                </div>

                <div className="space-y-2 p-3 rounded-xl bg-[var(--app-surface-muted)]">
                  <div className="text-xs font-extrabold">{t.kuHeaderTitle}</div>
                  <input
                    type="text"
                    value={officeNameKu}
                    onChange={(e) => setOfficeNameKu(e.target.value)}
                    placeholder="ناڤێ نڤێسینگەهێ"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeSubtitleKu}
                    onChange={(e) => setOfficeSubtitleKu(e.target.value)}
                    placeholder="وەسفێ كورت"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeAddressKu}
                    onChange={(e) => setOfficeAddressKu(e.target.value)}
                    placeholder="ناونیشان"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                </div>

                <div className="space-y-2 p-3 rounded-xl bg-[var(--app-surface-muted)]" dir="ltr">
                  <div className="text-xs font-extrabold text-start">{t.enHeaderTitle}</div>
                  <input
                    type="text"
                    value={officeNameEn}
                    onChange={(e) => setOfficeNameEn(e.target.value)}
                    placeholder="Office Name (EN)"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeSubtitleEn}
                    onChange={(e) => setOfficeSubtitleEn(e.target.value)}
                    placeholder="Subtitle (EN)"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={officeAddressEn}
                    onChange={(e) => setOfficeAddressEn(e.target.value)}
                    placeholder="Address (EN)"
                    className="hotel-input w-full px-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 [&>div]:min-w-0">
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.managerNameLabel}</label>
                  <input
                    required
                    type="text"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    className="hotel-input w-full px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.emailLabel}</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.phone1Label}</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone1}
                    onChange={(e) => setPhone1(e.target.value)}
                    placeholder="0750XXXXXXX"
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.phone2Label}</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone2Num}
                    onChange={(e) => setPhone2Num(e.target.value)}
                    placeholder="0770XXXXXXX"
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.whatsappLabel}</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="00964750XXXXXXX"
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 [&>div]:min-w-0">
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.depositHoldDaysLabel}</label>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={depositHoldDays}
                    onChange={(e) => setDepositHoldDays(Number(e.target.value))}
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.kmLimitLabel}</label>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={defaultKmLimitPerDay}
                    onChange={(e) => setDefaultKmLimitPerDay(Number(e.target.value))}
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{t.taxNumberLabel}</label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    className="hotel-input w-full px-3 text-xs font-mono-num"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-extrabold text-[var(--theme-heading)]">
                    {t.termsSectionLabel}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={translatingTerms}
                      onClick={() => void handleAiTranslateTerms()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold btn-grad-info disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{translatingTerms ? t.aiTranslatingBtn : t.aiTranslateTermsBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setContractTerms(DEFAULT_CONTRACT_TERMS_TEXT.ar);
                        setContractTermsKu(DEFAULT_CONTRACT_TERMS_TEXT.ku);
                        setContractTermsEn(DEFAULT_CONTRACT_TERMS_TEXT.en);
                        onNotify(t.defaultTermsInserted);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)] border border-[var(--theme-border-accent)] hover:opacity-90"
                    >
                      {t.insertDefaultTermsBtn}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[var(--theme-heading)]">{t.termsArTitle}</span>
                      <span className="font-mono-num opacity-70">
                        {contractTerms.split(/\r?\n/).filter((l) => l.trim()).length} {t.clauseUnit} · {contractTerms.length}/3000
                      </span>
                    </div>
                    <textarea
                      rows={6}
                      dir="rtl"
                      maxLength={3000}
                      value={contractTerms}
                      onChange={(e) => setContractTerms(e.target.value)}
                      placeholder={t.termsArPh}
                      className="hotel-input w-full px-3 py-2 text-xs leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[var(--theme-heading)]">{t.termsKuTitle}</span>
                      <span className="font-mono-num opacity-70">
                        {contractTermsKu.split(/\r?\n/).filter((l) => l.trim()).length} {t.clauseUnit} · {contractTermsKu.length}/3000
                      </span>
                    </div>
                    <textarea
                      rows={6}
                      dir="rtl"
                      maxLength={3000}
                      value={contractTermsKu}
                      onChange={(e) => setContractTermsKu(e.target.value)}
                      placeholder="هەر مەرجەکێ ب کوردی د ڕێزەکا جودا دا بنڤیسە..."
                      className="hotel-input w-full px-3 py-2 text-xs leading-relaxed font-kurdish"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[var(--theme-heading)]">{t.termsEnTitle}</span>
                      <span className="font-mono-num opacity-70">
                        {contractTermsEn.split(/\r?\n/).filter((l) => l.trim()).length} {t.clauseUnit} · {contractTermsEn.length}/3000
                      </span>
                    </div>
                    <textarea
                      rows={6}
                      dir="ltr"
                      maxLength={3000}
                      value={contractTermsEn}
                      onChange={(e) => setContractTermsEn(e.target.value)}
                      placeholder="Write each English clause on a separate line..."
                      className="hotel-input w-full px-3 py-2 text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Promotional Carousel Texts */}
              <div className="pt-2 border-t border-[var(--theme-border-soft)] space-y-2">
                <label className="block text-xs font-bold">
                  {t.promoTextsLabel(carouselTexts.length)}
                </label>
                <div className="flex gap-2 min-w-0">
                  <input
                    type="text"
                    value={newPhrase}
                    onChange={(e) => setNewPhrase(e.target.value)}
                    placeholder={t.promoPh}
                    className="hotel-input flex-1 min-w-0 px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newPhrase.trim() || carouselTexts.length >= 8) return;
                      setCarouselTexts((prev) => [...prev, newPhrase.trim()]);
                      setNewPhrase('');
                    }}
                    className="btn-grad-info px-3 py-2 text-xs font-bold shrink-0"
                  >
                    {t.addBtn}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {carouselTexts.map((txt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--app-surface-muted)] text-xs min-w-0"
                    >
                      <span className="truncate flex-1 min-w-0">{txt}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselTexts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-500 hover:opacity-80 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Carousel Images */}
              <div className="pt-2 border-t border-[var(--theme-border-soft)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold">
                    {t.carouselImagesLabel(carouselItems.length)}
                  </label>
                  <label className="btn-grad-secondary px-3 py-1.5 text-xs cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{t.uploadCarouselBtn}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleAddCarouselImage(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {carouselItems.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {carouselItems.map((item, idx) => (
                      <div key={item.mediaId || idx} className="relative rounded-lg overflow-hidden border bg-slate-950/90">
                        <img src={item.url} alt="" className="w-full h-20 object-contain object-center p-0.5" />
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 left-1 p-0.5 rounded bg-black/70 text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-grad-primary w-full py-2.5 text-sm font-extrabold"
              >
                <Save className="w-4 h-4" />
                <span>{busy ? t.savingBtn : t.saveAllBrandBtn}</span>
              </button>
            </form>
          </div>

          {/* Right Column: License Status + Share Link QR + Map Location QR */}
          <div className="lg:col-span-5 space-y-5 min-w-0">
            {licenseVerification && (
              <div className="card-custom p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold">
                    <ShieldCheck className="w-5 h-5 text-emerald-500" />
                    <span>{t.licenseStatusTitle}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold ${
                      licenseVerification.valid
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {licenseVerification.valid ? t.licenseActive : t.licenseInactive}
                  </span>
                </div>
                <div className="text-xs space-y-1 opacity-85">
                  <div className="font-mono-num">
                    {licenseVerification.valid && !licenseVerification.expiresAt
                      ? t.lifetimeValidity
                      : licenseVerification.expiresAt
                        ? t.expiresAtLabel(
                            formatDayDate(licenseVerification.expiresAt, lang),
                            licenseVerification.daysRemaining
                          )
                        : licenseVerification.message || t.contactDevToActivate}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={buildDeveloperActivationWhatsappUrl({
                      uid,
                      email: userEmail,
                      officeName: getLocalizedOfficeName(office, lang, officeNameAr || office.officeNameAr),
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-grad-success px-3.5 py-1.5 text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t.whatsappRenewBtn}</span>
                  </a>
                  {isDeveloperMode && onOpenDeveloperLicense && (
                    <button
                      type="button"
                      onClick={onOpenDeveloperLicense}
                      className="btn-grad-admin px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>{t.devModalBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="card-custom p-5 space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 font-display text-base font-extrabold">
                <Link2 className="w-5 h-5 text-[var(--theme-accent-primary)]" />
                <span>{t.shareQrTitle}</span>
              </div>
              <div
                dir="ltr"
                className="p-2.5 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] text-[11px] font-mono-num break-all"
              >
                {officeShareUrl}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(officeShareUrl).then(() => {
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    });
                  }}
                  className="btn-grad-secondary px-3 py-1.5 text-xs font-bold"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? t.copiedBtn : t.copyLinkBtn}</span>
                </button>
                {shareLinkQr && (
                  <button
                    type="button"
                    onClick={() => triggerDataUrlDownload(shareLinkQr, `office-showcase-qr.png`)}
                    className="btn-grad-info px-3 py-1.5 text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.downloadQrBtn}</span>
                  </button>
                )}
              </div>
              {shareLinkQr && (
                <div className="inline-block p-3 bg-white rounded-2xl border shadow-xs">
                  <img src={shareLinkQr} alt="QR Link" className="w-44 h-44 mx-auto" />
                </div>
              )}
            </div>

            <div className="card-custom p-5 space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 font-display text-base font-extrabold">
                <MapPin className="w-5 h-5 text-rose-500" />
                <span>{t.gpsQrTitle}</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={locatingGps}
                  onClick={handleCaptureGpsLocation}
                  className="btn-grad-danger px-3.5 py-1.5 text-xs font-bold"
                >
                  <Crosshair className={`w-3.5 h-3.5 ${locatingGps ? 'animate-spin' : ''}`} />
                  <span>{locatingGps ? t.capturingGps : t.pinCurrentLocation}</span>
                </button>
                {locationQr && (
                  <button
                    type="button"
                    onClick={() => triggerDataUrlDownload(locationQr, `office-location-qr.png`)}
                    className="btn-grad-info px-3.5 py-1.5 text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.downloadLocationQr}</span>
                  </button>
                )}
                {isSafeHttpUrl(normalizedMapUrl) && (
                  <a
                    href={normalizedMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-grad-secondary px-3.5 py-1.5 text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.openMapBtn}</span>
                  </a>
                )}
              </div>
              {parsedCoords && (
                <div className="text-[11px] font-mono-num opacity-75">
                  GPS: {parsedCoords.lat}, {parsedCoords.lng}
                </div>
              )}
              {locationQr ? (
                <div className="inline-block p-3 bg-white rounded-2xl border shadow-xs">
                  <img src={locationQr} alt="Location QR" className="w-44 h-44 mx-auto" />
                </div>
              ) : (
                <div className="py-6 text-xs opacity-65 leading-relaxed">{t.gpsQrEmptyHint}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STAFF, PINS & HR */}
      {activeTab === 'staff' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="card-custom p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold flex items-center gap-2">
                  <Users className="w-5 h-5 text-[var(--theme-accent-primary)]" />
                  <span>{t.staffAccountsTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setHrInitialEmp(undefined);
                    setHrModalOpen(true);
                  }}
                  className="btn-grad-info px-3 py-1.5 text-xs font-bold"
                >
                  {t.openHrBtn}
                </button>
              </div>

              <form onSubmit={handleAddEmployee} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end [&>div]:min-w-0">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold opacity-75 mb-1">{t.empNameReq}</label>
                  <input
                    type="text"
                    required
                    value={newEmpName}
                    onChange={(e) => setNewEmpName(e.target.value)}
                    placeholder={t.empNamePh}
                    className="hotel-input w-full px-3 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold opacity-75 mb-1">{t.pinReq}</label>
                  <input
                    type="password"
                    required
                    value={newEmpPin}
                    onChange={(e) => setNewEmpPin(e.target.value)}
                    placeholder="••••"
                    className="hotel-input w-full px-3 text-xs text-center font-mono-num"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold opacity-75 mb-1">
                    {t.salaryAmountCurrency}
                  </label>
                  <AmountCurrencyComboInput
                    amount={newEmpSalary}
                    onAmountChange={setNewEmpSalary}
                    currency={newEmpSalaryCurrency}
                    onCurrencyChange={setNewEmpSalaryCurrency}
                    min={0}
                    placeholder="0"
                    ariaLabel={t.salaryAmountCurrency}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-grad-primary w-full h-[40px] px-3 text-xs font-extrabold justify-center whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>{t.addEmployeeBtn}</span>
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[var(--theme-border-soft)]">
                <table className="w-full text-xs sm:text-sm text-center">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)]">
                    <tr>
                      <th className="py-2.5 px-3 text-start">{t.nameCol}</th>
                      <th className="py-2.5 px-3">{t.salaryCol}</th>
                      <th className="py-2.5 px-3">{t.actionCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {employees.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-6 opacity-65">
                          {t.noEmployeesYet}
                        </td>
                      </tr>
                    ) : (
                      employees.map((emp) => (
                        <tr key={emp.id}>
                          <td className="py-2.5 px-3 text-start font-extrabold">{emp.name}</td>
                          <td className="py-2.5 px-3 font-mono-num font-bold">
                            {formatMoney(emp.salary, emp.salaryCurrency || currency)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setHrInitialEmp(emp.name);
                                  setHrModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[11px] font-bold"
                              >
                                {t.advanceLeaveBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditEmp({
                                    emp,
                                    name: emp.name,
                                    pin: '',
                                    salary: String(emp.salary || 0),
                                    salaryCurrency: emp.salaryCurrency || currency,
                                  })
                                }
                                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                                title={t.editTitle}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteEmpTarget(emp)}
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                                title={t.deleteTitle}
                              >
                                <Trash2 className="w-4 h-4" />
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
          </div>

          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleChangeAdminPin} className="card-custom p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-500" />
                <span>{hasAdminPin ? t.changeAdminPinTitle : t.setAdminPinTitle}</span>
              </h3>
              {hasAdminPin && (
                <input
                  type="password"
                  value={currAdminPin}
                  onChange={(e) => setCurrAdminPin(e.target.value)}
                  placeholder={t.currentPinPh}
                  className="hotel-input w-full px-3 text-xs font-mono-num"
                />
              )}
              <input
                type="password"
                value={newAdminPin}
                onChange={(e) => setNewAdminPin(e.target.value)}
                placeholder={t.newPinPh}
                className="hotel-input w-full px-3 text-xs font-mono-num"
              />
              <button
                type="submit"
                disabled={busy}
                className="btn-grad-primary w-full py-2 text-xs font-extrabold"
              >
                {hasAdminPin ? t.updatePinBtn : t.activateAdminPinBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editEmp && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-2.5 sm:p-4 overflow-y-auto"
          onClick={() => setEditEmp(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEditEmployee}
            className="card-custom max-w-md w-full p-4 sm:p-5 space-y-4 shadow-2xl max-h-[94dvh] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-3">
              <h4 className="font-display font-extrabold text-sm">
                {t.editEmpTitle(editEmp.emp.name)}
              </h4>
              <button
                type="button"
                onClick={() => setEditEmp(null)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold mb-1">{t.empNameField}</label>
                <input
                  type="text"
                  required
                  value={editEmp.name}
                  onChange={(e) => setEditEmp({ ...editEmp, name: e.target.value })}
                  className="hotel-input w-full px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">
                  {t.salaryAmountCurrency}
                </label>
                <AmountCurrencyComboInput
                  amount={editEmp.salary}
                  onAmountChange={(val) => setEditEmp({ ...editEmp, salary: val })}
                  currency={editEmp.salaryCurrency}
                  onCurrencyChange={(c) => setEditEmp({ ...editEmp, salaryCurrency: c })}
                  min={0}
                  placeholder="0"
                  ariaLabel={t.salaryAmountCurrency}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">{t.newPinOptionalField}</label>
                <input
                  type="password"
                  value={editEmp.pin}
                  onChange={(e) => setEditEmp({ ...editEmp, pin: e.target.value })}
                  placeholder="••••"
                  className="hotel-input w-full px-3 text-xs font-mono-num"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditEmp(null)}
                className="px-4 py-2 rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold"
              >
                {t.cancelBtn}
              </button>
              <button type="submit" disabled={busy} className="btn-grad-primary px-5 py-2 text-xs font-bold">
                {t.saveChangesBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      <StaffHrModal
        open={hrModalOpen}
        office={office}
        employees={employees}
        hrEntries={hrEntries}
        initialEmployeeName={hrInitialEmp}
        lang={lang}
        busy={busy}
        onSaveSalary={handleSaveSalaryFromHr}
        onAddHrEntry={handleAddHrEntry}
        onDeleteHrEntry={handleDeleteHrEntry}
        onNotify={onNotify}
        onClose={() => setHrModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteEmpTarget)}
        title={t.deleteEmpTitle}
        description={t.deleteEmpDesc(deleteEmpTarget?.name || '')}
        confirmLabel={t.deleteEmpConfirm}
        lang={lang}
        tone="danger"
        busy={busy}
        onConfirm={() => void handleConfirmDeleteEmployee()}
        onCancel={() => setDeleteEmpTarget(null)}
      />
    </div>
  );
}
