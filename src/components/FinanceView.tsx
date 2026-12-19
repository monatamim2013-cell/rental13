import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CarFront,
  Database,
  Download,
  FileSpreadsheet,
  Lock,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Tags,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogCategory,
  AuditLogRecord,
  Booking,
  Contract,
  Currency,
  EmployeeAccount,
  Expense,
  HrEntry,
  OfficeSettings,
  Payment,
  PaymentMethod,
  SessionActor,
  TrafficFine,
  Vehicle,
  VoucherKind,
  VoucherRecord,
} from '../types/rental';
import {
  formatMoney,
  getVehicleDisplayTitle,
  todayIsoDate,
} from '../lib/rentalUtils';
import { formatDayDate } from '../lib/dateUtils';
import { computeFleetAccountingReport } from '../lib/accountingEngine';
import {
  EXPENSE_CATEGORY_I18N,
  getLocalizedAuditCategory,
  getLocalizedExpenseCategory,
  getLocalizedOfficeName,
  getLocalizedPaymentKind,
  getLocalizedPaymentMethod,
  PAYMENT_METHOD_I18N,
  pickText,
} from '../lib/i18nViews';
import {
  createVoucherRecord,
  deleteExpenseRecord,
  deletePaymentRecord,
  deleteVoucherRecord,
  formatFirestoreActionError,
  saveExpenseRecord,
  updateOfficeSettings,
} from '../lib/firestoreService';
import { isOfflineNetworkError } from '../lib/firebase';
import { createOutboxOpId, enqueueOutboxOperation } from '../lib/offlineSyncEngine';
import { printElementA4 } from '../lib/printAndShare';
import { captureTableReportToPngAndShare, SoundFX } from '../lib/pngExport';
import { getLangDir } from '../lib/uiI18n';
import { ConfirmDialog, SectionBackButton } from './ShellComponents';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { SingleVehicleReportBody, VEHICLE_REPORT_TEXT } from './SingleVehicleReportBody';
import { AdminAuditModal } from './AdminAuditModal';

const EXPENSE_TITLE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'تبديل زيت وفلاتر',
    'تبديل إطارات',
    'صيانة دورية',
    'غسيل وتلميع',
    'إصلاح التكييف',
    'فحص كمبيوتر',
    'إيجار المكتب',
    'فواتير كهرباء وماء',
    'تأمين وتجديد سنوية',
  ],
  ku: [
    'گوهۆڕينا ڕۆن و فلتەران',
    'گوهۆڕينا تايەران',
    'صيانا دەورى',
    'شويشتن و پۆڵيش',
    'چێكرنا تەبريدێ',
    'فحصا كۆمپيوتەرى',
    'كرێيا نڤێسینگەهێ',
    'پسوولێن كارەب و ئاڤێ',
    'تەئمين و نووكرنا سالنامێ',
  ],
  en: [
    'Oil & Filter Change',
    'Tire Replacement',
    'Routine Maintenance',
    'Wash & Detailing',
    'A/C Repair',
    'Computer Diagnostics',
    'Office Rent',
    'Electricity & Water Bills',
    'Insurance & Registration Renewal',
  ],
};

const EXPENSE_VENDOR_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'مركز الصيانة الرئيسي',
    'كراج الوكالة',
    'محطة الغسيل والتشحيم',
    'شركة التأمين',
    'إدارة المجمع / المكتب',
  ],
  ku: [
    'سەنتەرێ صيانێ يێ سەرەكى',
    'گەراجێ وەكالەتێ',
    'ويستگەها شويشتن و ڕۆنكرنێ',
    'كۆمپانيا تەئمينێ',
    'رێڤەبەريا كۆمەلگەهێ / نڤێسینگەهێ',
  ],
  en: [
    'Main Service Center',
    'Authorized Dealer Garage',
    'Car Wash & Lube Station',
    'Insurance Company',
    'Building / Office Management',
  ],
};

const EXPENSE_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['فحص وصيانة وقائية', 'تم الدفع نقداً مع الفاتورة', 'صيانة طارئة أثناء التشغيل'],
  ku: ['فحص و صيانا خۆپاراستنێ', 'ب كاش دگەل پسوولێ هاتە دان', 'صيانا بلەز ل دەمێ كارى'],
  en: ['Preventive inspection & service', 'Paid in cash with receipt', 'Emergency operational repair'],
};

const VOUCHER_PARTY_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['شركة الصيانة العامة', 'محطة الوقود', 'شركة الكهرباء والخدمات', 'مكتب الإيجار', 'شركة التنظيف والتجهيز'],
  ku: ['كومپانيا صيانا گشتى', 'وەستگەها بەنزينێ', 'كومپانيا كارەب و خزمەتگوزارى', 'نڤێسینگەها كرێكرنێ', 'كومپانيا پاقژكرن و ئامادەكرنێ'],
  en: ['General Maintenance Co.', 'Fuel Station', 'Electricity & Utilities', 'Office Landlord', 'Cleaning & Detailing Co.'],
};

const VOUCHER_NOTE_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['تبديل زيت وفلاتر', 'غسيل وتلميع', 'صيانة دورية', 'إيجار ومستلزمات المكتب', 'تسوية حساب عميل'],
  ku: ['گوهۆڕينا ڕۆن و فيلتەران', 'شويشتن و بريقەكرن', 'صيانا دەورى', 'كرێ و پێداويستيێن نڤێسینگەهێ', 'حیسابێ كڕيارى'],
  en: ['Oil & Filter Change', 'Wash & Detailing', 'Routine Service', 'Office Rent & Supplies', 'Customer Account Settlement'],
};

const CATEGORY_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['صيانة وتصليح', 'وقود ومحروقات', 'إيجار المكتب', 'كهرباء وماء وإنترنت', 'قرطاسية وضيافة', 'تأمين وترخيص'],
  ku: ['صيانە و چێكرن', 'سۆتەمەنى و بەنزين', 'كرێيا نڤێسینگەهێ', 'كارەب و ئاڤ و ئينتەرنێت', 'پەڕاوگە و مێڤاندارى', 'تەئمين و مۆڵەت'],
  en: ['Maintenance & Repair', 'Fuel & Gas', 'Office Rent', 'Utilities & Internet', 'Stationery & Hospitality', 'Insurance & Licensing'],
};

const FINANCE_TEXT: Record<
  AppLanguage,
  {
    lockTitle: string;
    lockDesc: string;
    unlockBtn: string;
    expUpdated: string;
    expAdded: string;
    expSaveErr: string;
    expDeleted: string;
    expDelErr: string;
    payDeleted: string;
    payDelErr: string;
    reportTitle: string;
    pageTitle: string;
    pageDesc: string;
    tabSummary: string;
    tabExpenses: string;
    tabVouchers: string;
    tabAudit: string;
    addExpenseBtn: string;
    addVoucherBtn: string;
    printSummaryBtn: string;
    subTabVouchersLedger: string;
    subTabContractReceipts: string;
    subTabCategories: string;
    searchExpensesPh: string;
    searchVouchersPh: string;
    searchReceiptsPh: string;
    resetFilter: string;
    allCats: string;
    allTypes: string;
    allMethods: string;
    totalLbl: string;
    recordsLbl: string;
    topCatLbl: string;
    noExpenses: string;
    noFilteredExpenses: string;
    noPayments: string;
    thReceipt: string;
    thCustomer: string;
    thType: string;
    thMethod: string;
    thAmount: string;
    thDate: string;
    thAction: string;
    thTitle: string;
    thVehicle: string;
    editExpenseTitle: string;
    newExpenseTitle: string;
    categoryLbl: string;
    vehicleReqLbl: string;
    selectVehiclePh: string;
    selectVehicleErr: string;
    noVehiclesErr: string;
    expTitleLbl: string;
    expTitlePh: string;
    vendorLbl: string;
    vendorPh: string;
    amountCurrencyLbl: string;
    odometerLbl: string;
    noteLbl: string;
    expNotePh: string;
    savingBtn: string;
    saveExpenseBtn: string;
    cancelBtn: string;
    delExpenseTitle: string;
    delExpenseBtn: string;
    delPaymentTitle: string;
    delPaymentBtn: string;
    delReceiptTitle: string;
    receiptTotalLbl: string;
    paymentTotalLbl: string;
    vouchersCountLbl: string;
    viewCategoryExpenses: string;
  }
> = {
  ar: {
    lockTitle: 'القسم المالي محمي',
    lockDesc: 'أدخل رمز المدير للوصول لتقارير المركبات والمصاريف والسندات والرقابة.',
    unlockBtn: 'فتح برمز المدير',
    expUpdated: 'تم تعديل المصروف',
    expAdded: 'تم تسجيل المصروف',
    expSaveErr: 'تعذر الحفظ',
    expDeleted: 'تم حذف المصروف',
    expDelErr: 'تعذر الحذف',
    payDeleted: 'تم حذف الإيصال',
    payDelErr: 'تعذر الحذف',
    reportTitle: 'التقرير المالي للمركبة',
    pageTitle: 'المالية والتقارير',
    pageDesc: 'تقارير الأرباح والمصاريف المستقلة لكل مركبة على حدة، السندات والتصنيفات، والرقابة',
    tabSummary: 'تقارير المركبات',
    tabExpenses: 'مصاريف المركبات',
    tabVouchers: 'السندات والتصنيفات',
    tabAudit: 'الرقابة والنسخ',
    addExpenseBtn: 'مصروف جديد',
    addVoucherBtn: 'سند جديد',
    printSummaryBtn: 'طباعة التقرير',
    subTabVouchersLedger: 'سندات القبض والصرف',
    subTabContractReceipts: 'إيصالات العقود',
    subTabCategories: 'قائمة التصنيفات',
    searchExpensesPh: 'بحث بعنوان المصروف أو الجهة أو الملاحظة...',
    searchVouchersPh: 'بحث برقم السند أو الجهة أو البيان...',
    searchReceiptsPh: 'بحث برقم الإيصال أو اسم العميل...',
    resetFilter: 'إلغاء الفلتر',
    allCats: 'جميع التصنيفات',
    allTypes: 'كل الأنواع',
    allMethods: 'كل الطرق',
    totalLbl: 'الإجمالي',
    recordsLbl: 'السجلات',
    topCatLbl: 'أكثر فئة',
    noExpenses: 'لا توجد مصاريف مسجلة لهذه المركبة بعد',
    noFilteredExpenses: 'لا توجد مصاريف مطابقة للبحث',
    noPayments: 'لا توجد إيصالات عقود مطابقة',
    thReceipt: 'الإيصال',
    thCustomer: 'العميل والعقد',
    thType: 'النوع',
    thMethod: 'الطريقة',
    thAmount: 'المبلغ',
    thDate: 'التاريخ',
    thAction: 'إجراء',
    thTitle: 'البند والجهة',
    thVehicle: 'المركبة',
    editExpenseTitle: 'تعديل مصروف المركبة',
    newExpenseTitle: 'تسجيل مصروف للمركبة',
    categoryLbl: 'التصنيف',
    vehicleReqLbl: 'المركبة *',
    selectVehiclePh: 'اختر المركبة...',
    selectVehicleErr: 'يجب اختيار المركبة المرتبطة بالمصروف',
    noVehiclesErr: 'يجب إضافة مركبة أولاً قبل تسجيل أي مصروف',
    expTitleLbl: 'العنوان *',
    expTitlePh: 'تبديل زيت...',
    vendorLbl: 'الجهة / الورشة',
    vendorPh: 'مركز الصيانة',
    amountCurrencyLbl: 'المبلغ والعملة *',
    odometerLbl: 'العداد (km)',
    noteLbl: 'ملاحظة',
    expNotePh: 'ملاحظة...',
    savingBtn: 'جاري...',
    saveExpenseBtn: 'حفظ',
    cancelBtn: 'إلغاء',
    delExpenseTitle: 'حذف المصروف',
    delExpenseBtn: 'حذف',
    delPaymentTitle: 'حذف الإيصال',
    delPaymentBtn: 'حذف',
    delReceiptTitle: 'حذف الإيصال',
    receiptTotalLbl: 'إجمالي القبض',
    paymentTotalLbl: 'إجمالي الصرف',
    vouchersCountLbl: 'عدد السندات',
    viewCategoryExpenses: 'عرض المصاريف',
  },
  ku: {
    lockTitle: 'بەشێ دارايى پاراستيە',
    lockDesc: 'كۆدێ رێڤەبەرى بنڤيسە بۆ ديتنا ڕاپۆرتێن تورمبێلان، خەرجى، پسوولە و چاڤدێريێ.',
    unlockBtn: 'ڤەكرن ب كۆدى',
    expUpdated: 'خەرجی هاتە گوهۆڕين',
    expAdded: 'خەرجی هاتە تۆماركرن',
    expSaveErr: 'نەهاتە پاراستن',
    expDeleted: 'خەرجی هاتە ژێبرن',
    expDelErr: 'نەهاتە ژێبرن',
    payDeleted: 'پسوولە هاتە ژێبرن',
    payDelErr: 'نەهاتە ژێبرن',
    reportTitle: 'ڕاپۆرتا دارایی یا تورمبێلێ',
    pageTitle: 'دارايى و راپۆرت',
    pageDesc: 'ڕاپۆرتێن قازانج و خەرجيێن سەربەخۆ بۆ هەر تورمبێلەكێ، پسوولە و جۆر، و چاڤدێرى',
    tabSummary: 'ڕاپۆرتێن تورمبێلان',
    tabExpenses: 'خەرجيێن تورمبێلان',
    tabVouchers: 'پسوولە و جۆر',
    tabAudit: 'چاڤدێرى و پاشكەفت',
    addExpenseBtn: 'خەرجيا نوو',
    addVoucherBtn: 'پسوولەيا نوو',
    printSummaryBtn: 'چاپکرنا راپۆرتێ',
    subTabVouchersLedger: 'پسوولێن وەرگرتن و خەرجكرنێ',
    subTabContractReceipts: 'پسوولێن گرێبەستان',
    subTabCategories: 'ليستا جۆران',
    searchExpensesPh: 'گەڕيان ب ناڤونيشان، لايەن يان تێبينيێ...',
    searchVouchersPh: 'گەڕيان ب ژمارە، لايەن يان روونكرنێ...',
    searchReceiptsPh: 'گەڕيان ب ژمارەيا پسوولێ يان ناڤێ كرێگرى...',
    resetFilter: 'لابرنا فلتەرى',
    allCats: 'هەمى جۆر',
    allTypes: 'هەمى جۆر',
    allMethods: 'هەمى ڕێك',
    totalLbl: 'كۆم',
    recordsLbl: 'تۆمار',
    topCatLbl: 'پترین خەرجى',
    noExpenses: 'هێشتا چ خەرجى بۆ ڤێ تورمبێلێ نينن',
    noFilteredExpenses: 'چ خەرجى ب ڤى شێوەى نينن',
    noPayments: 'چ پسوولە نينن',
    thReceipt: 'پسوولە',
    thCustomer: 'كرێگر و گرێبەست',
    thType: 'جۆر',
    thMethod: 'رێك',
    thAmount: 'بڕ',
    thDate: 'بەروار',
    thAction: 'كار',
    thTitle: 'ناڤونيشان و لايەن',
    thVehicle: 'تورمبێل',
    editExpenseTitle: 'گوهۆڕينا خەرجيا تورمبێلێ',
    newExpenseTitle: 'تۆماركرنا خەرجيا نوو بۆ تورمبێلێ',
    categoryLbl: 'جۆر',
    vehicleReqLbl: 'تورمبێل *',
    selectVehiclePh: 'تورمبێلێ هەلبژێرە...',
    selectVehicleErr: 'پێدڤيە تورمبێلا گرێداى ب خەرجيێ ڤە بهێتە هەلبژارتن',
    noVehiclesErr: 'ل پێشيێ تورمبێلەكێ زێدە بكە بەرى تۆماركرنا خەرجيێ',
    expTitleLbl: 'ناڤونيشان *',
    expTitlePh: 'گوهۆڕينا ڕۆن...',
    vendorLbl: 'گەراج / دابينكەر',
    vendorPh: 'سەنتەرێ صيانێ',
    amountCurrencyLbl: 'بڕ و دراڤ *',
    odometerLbl: 'كيلۆمەتر (km)',
    noteLbl: 'تێبينى',
    expNotePh: 'تێبينى...',
    savingBtn: 'تۆماردبيت...',
    saveExpenseBtn: 'پاشكەفت',
    cancelBtn: 'هەلوەشاندن',
    delExpenseTitle: 'ژێبرنا خەرجيێ',
    delExpenseBtn: 'ژێبرن',
    delPaymentTitle: 'ژێبرنا پسوولێ',
    delPaymentBtn: 'ژێبرن',
    delReceiptTitle: 'ژێبرن',
    receiptTotalLbl: 'كۆمێ وەرگرتنێ',
    paymentTotalLbl: 'كۆمێ خەرجكرنێ',
    vouchersCountLbl: 'هژمارا پسوولان',
    viewCategoryExpenses: 'ديتنا خەرجيان',
  },
  en: {
    lockTitle: 'Finance Protected',
    lockDesc: 'Enter Admin PIN to view vehicle financial reports, expenses, vouchers & audit.',
    unlockBtn: 'Unlock (PIN)',
    expUpdated: 'Expense updated',
    expAdded: 'Expense saved',
    expSaveErr: 'Save failed',
    expDeleted: 'Expense deleted',
    expDelErr: 'Delete failed',
    payDeleted: 'Receipt deleted',
    payDelErr: 'Delete failed',
    reportTitle: 'Vehicle Financial Report',
    pageTitle: 'Finance & Reports',
    pageDesc: 'Independent per-vehicle profit & expense reports, vouchers, categories, and audit',
    tabSummary: 'Vehicle Reports',
    tabExpenses: 'Vehicle Expenses',
    tabVouchers: 'Vouchers & Categories',
    tabAudit: 'Audit & Backup',
    addExpenseBtn: 'New Expense',
    addVoucherBtn: 'New Voucher',
    printSummaryBtn: 'Print Report',
    subTabVouchersLedger: 'Payment & Receipt Vouchers',
    subTabContractReceipts: 'Contract Receipts',
    subTabCategories: 'Categories List',
    searchExpensesPh: 'Search by title, vendor, or note...',
    searchVouchersPh: 'Search by voucher #, party, or note...',
    searchReceiptsPh: 'Search by receipt # or customer...',
    resetFilter: 'Clear Filter',
    allCats: 'All Categories',
    allTypes: 'All Types',
    allMethods: 'All Methods',
    totalLbl: 'Total',
    recordsLbl: 'Records',
    topCatLbl: 'Top Category',
    noExpenses: 'No expenses recorded for this vehicle yet',
    noFilteredExpenses: 'No matching expenses found',
    noPayments: 'No matching contract receipts',
    thReceipt: 'Receipt',
    thCustomer: 'Customer & Contract',
    thType: 'Type',
    thMethod: 'Method',
    thAmount: 'Amount',
    thDate: 'Date',
    thAction: 'Action',
    thTitle: 'Item & Vendor',
    thVehicle: 'Vehicle',
    editExpenseTitle: 'Edit Vehicle Expense',
    newExpenseTitle: 'New Vehicle Expense',
    categoryLbl: 'Category',
    vehicleReqLbl: 'Vehicle *',
    selectVehiclePh: 'Select vehicle...',
    selectVehicleErr: 'Please select the vehicle associated with this expense',
    noVehiclesErr: 'Add a vehicle first before recording an expense',
    expTitleLbl: 'Title *',
    expTitlePh: 'Oil & Filter...',
    vendorLbl: 'Vendor',
    vendorPh: 'Service Center',
    amountCurrencyLbl: 'Amount & Currency *',
    odometerLbl: 'Odometer (km)',
    noteLbl: 'Note',
    expNotePh: 'Note...',
    savingBtn: 'Saving...',
    saveExpenseBtn: 'Save',
    cancelBtn: 'Cancel',
    delExpenseTitle: 'Delete Expense',
    delExpenseBtn: 'Delete',
    delPaymentTitle: 'Delete Receipt',
    delPaymentBtn: 'Delete',
    delReceiptTitle: 'Delete',
    receiptTotalLbl: 'Total Receipts',
    paymentTotalLbl: 'Total Payments',
    vouchersCountLbl: 'Vouchers',
    viewCategoryExpenses: 'View Expenses',
  },
};

type FinanceTab = 'summary' | 'expenses' | 'vouchers' | 'audit';
type VoucherSubTab = 'ledger' | 'receipts' | 'categories';

function formatCurrencyTotals(
  entries: Array<{ amount: number; currency?: Currency }>,
  fallbackCur: Currency
): string {
  const map = new Map<Currency, number>();
  for (const item of entries) {
    const cur = (item.currency || fallbackCur) as Currency;
    const amt = Number(item.amount) || 0;
    if (amt > 0) map.set(cur, (map.get(cur) || 0) + amt);
  }
  if (map.size === 0) return formatMoney(0, fallbackCur);
  return Array.from(map.entries())
    .map(([cur, val]) => formatMoney(val, cur))
    .join(' · ');
}

interface FinanceViewProps {
  uid: string;
  office: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings?: Booking[];
  payments: Payment[];
  expenses: Expense[];
  fines: TrafficFine[];
  employees: EmployeeAccount[];
  hrEntries: HrEntry[];
  vouchers?: VoucherRecord[];
  auditLogs?: AuditLogRecord[];
  actor: SessionActor;
  hasAdminPin: boolean;
  lang: AppLanguage;
  onRequestAdminUnlock: () => void;
  onRefresh: () => Promise<void>;
  onOfflineExpenseSaved?: (expense: Expense, isUpdate: boolean) => void;
  onRefreshAuditLogs?: () => Promise<void>;
  onRecordAudit?: (
    category: AuditLogCategory,
    action: string,
    target: string,
    details: string
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

export function FinanceView({
  uid,
  office,
  vehicles,
  contracts,
  bookings = [],
  payments,
  expenses,
  fines,
  employees,
  hrEntries,
  vouchers = [],
  auditLogs = [],
  actor,
  lang,
  onRequestAdminUnlock,
  onRefresh,
  onOfflineExpenseSaved,
  onRefreshAuditLogs,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}: FinanceViewProps) {
  const defaultCurrency: Currency = office.currency || '$';
  const [tab, setTab] = useState<FinanceTab>('summary');
  const [vouchersSubTab, setVouchersSubTab] = useState<VoucherSubTab>('ledger');

  // Expenses filter state (strictly isolated per vehicle)
  const [expSearch, setExpSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [vehFilter, setVehFilter] = useState<string>(() => vehicles[0]?.id || '');

  // Vouchers & Receipts filter state
  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherKindFilter, setVoucherKindFilter] = useState<'all' | 'receipt' | 'payment'>('all');
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptMethodFilter, setReceiptMethodFilter] = useState<string>('all');

  // Per-vehicle summary report filters
  const [selectedReportVehicleId, setSelectedReportVehicleId] = useState<string>(
    () => vehicles[0]?.id || ''
  );
  const [summaryFromDate, setSummaryFromDate] = useState<string>('');
  const [summaryToDate, setSummaryToDate] = useState<string>('');

  useEffect(() => {
    if (vehicles.length === 0) {
      if (selectedReportVehicleId !== '') setSelectedReportVehicleId('');
      if (vehFilter !== '') setVehFilter('');
      return;
    }
    if (!vehicles.some((v) => v.id === selectedReportVehicleId)) {
      setSelectedReportVehicleId(vehicles[0].id);
    }
    if (!vehicles.some((v) => v.id === vehFilter)) {
      setVehFilter(vehicles[0].id);
    }
  }, [vehicles, selectedReportVehicleId, vehFilter]);

  // Voucher creation modal & custom categories
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [vKind, setVKind] = useState<VoucherKind>('payment');
  const [vNumber, setVNumber] = useState(() => `V-${String(Date.now()).slice(-5)}`);
  const [vParty, setVParty] = useState('');
  const [vCategory, setVCategory] = useState(
    (office.expenseCategories && office.expenseCategories[0]) || 'maintenance'
  );
  const [vMethod, setVMethod] = useState<PaymentMethod>('cash');
  const [vAmount, setVAmount] = useState('');
  const [vCurrency, setVCurrency] = useState<Currency>(defaultCurrency);
  const [vDate, setVDate] = useState(todayIsoDate);
  const [vNote, setVNote] = useState('');
  const [vAlsoAddExpense, setVAlsoAddExpense] = useState(() => vehicles.length > 0);
  const [vExpenseVehicleId, setVExpenseVehicleId] = useState<string>(
    () => vehicles[0]?.id || ''
  );
  const [deleteVoucherTarget, setDeleteVoucherTarget] = useState<VoucherRecord | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  // Expense Modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | undefined>(undefined);
  const [vehicleId, setVehicleId] = useState('');
  const [category, setCategory] = useState<string>('maintenance');
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState(0);
  const [expCurrency, setExpCurrency] = useState<Currency>(defaultCurrency);
  const [odometer, setOdometer] = useState(0);
  const [expenseDate, setExpenseDate] = useState(todayIsoDate());
  const [expNote, setExpNote] = useState('');
  const [deleteExpTarget, setDeleteExpTarget] = useState<Expense | null>(null);
  const [deletePayTarget, setDeletePayTarget] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const summaryPrintRef = useRef<HTMLDivElement | null>(null);

  const t = pickText(lang, FINANCE_TEXT);
  const expenseTitlePresets = pickText(lang, EXPENSE_TITLE_PRESETS_I18N);
  const expenseVendorPresets = pickText(lang, EXPENSE_VENDOR_PRESETS_I18N);
  const expenseNotePresets = pickText(lang, EXPENSE_NOTE_PRESETS_I18N);

  const expenseCategoryList = useMemo(() => {
    const base = new Set<string>(Object.keys(EXPENSE_CATEGORY_I18N.ar));
    for (const c of office.expenseCategories || []) {
      if (c.trim()) base.add(c.trim());
    }
    return Array.from(base);
  }, [office.expenseCategories]);

  const selectedVehExpenses = useMemo(() => {
    if (!vehFilter) return [];
    return expenses.filter((e) => e.vehicleId === vehFilter);
  }, [expenses, vehFilter]);

  const filteredExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return selectedVehExpenses.filter((e) => {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (!q) return true;
      const catText = getLocalizedExpenseCategory(e.category, lang).toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        (e.vendor || '').toLowerCase().includes(q) ||
        (e.vehicleLabel || '').toLowerCase().includes(q) ||
        (e.vehicleCode || '').toLowerCase().includes(q) ||
        (e.note || '').toLowerCase().includes(q) ||
        catText.includes(q)
      );
    });
  }, [selectedVehExpenses, catFilter, expSearch, lang]);

  const expensesTotalText = useMemo(
    () => formatCurrencyTotals(filteredExpenses, defaultCurrency),
    [filteredExpenses, defaultCurrency]
  );

  const topExpenseCategory = useMemo(() => {
    if (filteredExpenses.length === 0) return '—';
    const counts = new Map<string, number>();
    for (const e of filteredExpenses) {
      counts.set(e.category, (counts.get(e.category) || 0) + 1);
    }
    let bestCat = filteredExpenses[0].category;
    let bestCount = 0;
    for (const [cat, count] of counts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestCat = cat;
      }
    }
    return getLocalizedExpenseCategory(bestCat, lang);
  }, [filteredExpenses, lang]);

  const filteredVouchers = useMemo(() => {
    const q = voucherSearch.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (voucherKindFilter !== 'all' && v.kind !== voucherKindFilter) return false;
      if (!q) return true;
      return (
        v.voucherNo.toLowerCase().includes(q) ||
        v.partyName.toLowerCase().includes(q) ||
        (v.description || '').toLowerCase().includes(q)
      );
    });
  }, [vouchers, voucherKindFilter, voucherSearch]);

  const voucherReceiptTotal = useMemo(
    () =>
      formatCurrencyTotals(
        vouchers.filter((v) => v.kind === 'receipt'),
        defaultCurrency
      ),
    [vouchers, defaultCurrency]
  );

  const voucherPaymentTotal = useMemo(
    () =>
      formatCurrencyTotals(
        vouchers.filter((v) => v.kind === 'payment'),
        defaultCurrency
      ),
    [vouchers, defaultCurrency]
  );

  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (receiptMethodFilter !== 'all' && p.method !== receiptMethodFilter) return false;
      if (!q) return true;
      return (
        String(p.receiptNo).includes(q) ||
        String(p.contractNo).includes(q) ||
        (p.customerName || '').toLowerCase().includes(q)
      );
    });
  }, [payments, receiptMethodFilter, receiptSearch]);

  const activeReportVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedReportVehicleId) || vehicles[0] || null,
    [vehicles, selectedReportVehicleId]
  );

  const vehicleReportData = useMemo(() => {
    if (!activeReportVehicle) {
      return {
        vehicleRows: [],
        totalsByCurrency: [],
        activeCurrencies: [],
        generalRows: [],
        periodDays: 30,
      };
    }
    return computeFleetAccountingReport({
      office,
      vehicles,
      contracts,
      expenses,
      fines,
      selectedVehicleId: activeReportVehicle.id,
      dateRange:
        summaryFromDate || summaryToDate
          ? { fromDate: summaryFromDate || undefined, toDate: summaryToDate || undefined }
          : undefined,
    });
  }, [office, vehicles, contracts, expenses, fines, activeReportVehicle, summaryFromDate, summaryToDate]);

  if (actor.role !== 'ADMIN') {
    return (
      <div className="card-custom p-6 sm:p-10 text-center space-y-4 max-w-lg mx-auto my-8">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="font-display text-xl font-extrabold">{t.lockTitle}</h2>
        <p className="text-sm opacity-75">{t.lockDesc}</p>
        <button
          type="button"
          onClick={onRequestAdminUnlock}
          className="btn-grad-primary px-6 py-2.5 text-sm mx-auto"
        >
          {t.unlockBtn}
        </button>
      </div>
    );
  }

  function openNewExpense() {
    if (vehicles.length === 0) {
      onNotify(t.noVehiclesErr, 'error');
      return;
    }
    setEditingExpId(undefined);
    setVehicleId(vehFilter || vehicles[0]?.id || '');
    setCategory(expenseCategoryList[0] || 'maintenance');
    setTitle('');
    setVendor('');
    setAmount(0);
    setExpCurrency(defaultCurrency);
    setOdometer(0);
    setExpenseDate(todayIsoDate());
    setExpNote('');
    setExpModalOpen(true);
  }

  function openEditExpense(exp: Expense) {
    setEditingExpId(exp.id);
    setVehicleId(exp.vehicleId || vehFilter || vehicles[0]?.id || '');
    setCategory(exp.category);
    setTitle(exp.title);
    setVendor(exp.vendor || '');
    setAmount(exp.amount);
    setExpCurrency(exp.currency || defaultCurrency);
    setOdometer(exp.odometer || 0);
    setExpenseDate(exp.expenseDate);
    setExpNote(exp.note || '');
    setExpModalOpen(true);
  }

  function openNewVoucherModal() {
    setVNumber(`V-${String(Date.now()).slice(-5)}`);
    setVParty('');
    setVAmount('');
    setVCurrency(defaultCurrency);
    setVDate(todayIsoDate());
    setVNote('');
    setVAlsoAddExpense(vehicles.length > 0);
    setVExpenseVehicleId(vehFilter || vehicles[0]?.id || '');
    setVoucherModalOpen(true);
  }

  async function handleAddCategory() {
    const clean = newCategoryInput.trim();
    if (!clean) return;
    const nextCats = Array.from(new Set([...(office.expenseCategories || []), clean]));
    setBusy(true);
    try {
      await updateOfficeSettings(uid, { expenseCategories: nextCats }, office);
      setNewCategoryInput('');
      await onRefresh();
      onNotify(
        pickText(lang, { ar: 'تمت إضافة التصنيف', ku: 'جۆر هاتە زێدەكرن', en: 'Category added' })
      );
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.expSaveErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateVoucher(e: React.FormEvent) {
    e.preventDefault();
    const amt = Math.round(Number(vAmount || 0));
    if (!vParty.trim() || amt <= 0) {
      onNotify(
        pickText(lang, {
          ar: 'أدخل الجهة والمبلغ',
          ku: 'لايەن و كوژم بنڤيسە',
          en: 'Enter party and amount',
        }),
        'error'
      );
      return;
    }
    const vExpVeh =
      vKind === 'payment' && vAlsoAddExpense
        ? vehicles.find((v) => v.id === vExpenseVehicleId)
        : undefined;
    if (vKind === 'payment' && vAlsoAddExpense && !vExpVeh) {
      onNotify(t.selectVehicleErr, 'error');
      return;
    }
    setBusy(true);
    try {
      await createVoucherRecord(uid, {
        voucherNo: vNumber.trim() || `V-${String(Date.now()).slice(-5)}`,
        kind: vKind,
        amount: amt,
        currency: vCurrency,
        partyName: vParty.trim(),
        description: [getLocalizedExpenseCategory(vCategory, lang), vNote.trim()]
          .filter(Boolean)
          .join(' — '),
        method: vMethod,
        voucherDate: vDate || todayIsoDate(),
        recordedBy: actor.name,
      });

      if (vKind === 'payment' && vAlsoAddExpense && vExpVeh) {
        const payVoucherLbl =
          lang === 'en' ? 'Payment' : lang === 'ku' ? 'پسوولەيا خەرجكرنێ' : 'سند صرف';
        const linkedExpId = createOutboxOpId('exp');
        const linkedExpData: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
          vehicleId: vExpVeh.id,
          vehicleCode: vExpVeh.code || vExpVeh.regNo,
          vehicleLabel: getVehicleDisplayTitle(vExpVeh),
          category: vCategory,
          title: `${payVoucherLbl} #${vNumber} — ${vParty.trim()}`,
          vendor: vParty.trim(),
          amount: amt,
          currency: vCurrency,
          odometer: 0,
          expenseDate: vDate || todayIsoDate(),
          note: vNote.trim(),
          recordedBy: actor.name,
        };
        try {
          await saveExpenseRecord(uid, linkedExpData, linkedExpId, { mode: 'create' });
        } catch (expErr) {
          if (isOfflineNetworkError(expErr)) {
            await enqueueOutboxOperation({
              uid,
              kind: 'save_expense',
              entityId: linkedExpId,
              summary: `${vExpVeh.regNo} — ${linkedExpData.title} (${amt} ${vCurrency})`,
              payload: { expenseData: linkedExpData, isUpdate: false },
            });
            onOfflineExpenseSaved?.(
              { id: linkedExpId, ownerId: uid, ...linkedExpData },
              false
            );
          } else {
            throw expErr;
          }
        }
      }

      await onRecordAudit?.('expense', `إصدار سند ${vKind}`, vParty.trim(), formatMoney(amt, vCurrency));
      await onRefresh();
      setVoucherModalOpen(false);
      setVNumber(`V-${String(Date.now()).slice(-5)}`);
      setVParty('');
      setVAmount('');
      setVNote('');
      SoundFX.playSuccess();
      onNotify(
        pickText(lang, {
          ar: 'تم إصدار السند',
          ku: 'پسوولە هاتە دروستكرن',
          en: 'Voucher issued',
        })
      );
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.expSaveErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDeleteVoucher() {
    if (!deleteVoucherTarget) return;
    setBusy(true);
    try {
      await deleteVoucherRecord(uid, deleteVoucherTarget.id);
      await onRefresh();
      setDeleteVoucherTarget(null);
      SoundFX.playSuccess();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.expDelErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDownloadVoucherPng(v: VoucherRecord) {
    const vText = pickText(lang, {
      ar: {
        receiptTitle: 'سند قبض',
        paymentTitle: 'سند صرف',
        journalTitle: 'قيد يومية',
        voucherNoPrefix: 'سند #',
        amountLabel: 'المبلغ',
        dateLabel: 'التاريخ',
        methodLabel: 'الطريقة',
        partyLabel: 'الجهة',
        descLabel: 'البيان',
        byLabel: 'بواسطة',
      },
      ku: {
        receiptTitle: 'پسوولەيا وەرگرتنێ',
        paymentTitle: 'پسوولەيا خەرجكرنێ',
        journalTitle: 'قەيدا ڕۆژانە',
        voucherNoPrefix: 'پسوولە #',
        amountLabel: 'كوژم',
        dateLabel: 'بەروار',
        methodLabel: 'ڕێك',
        partyLabel: 'لايەن',
        descLabel: 'وەسف',
        byLabel: 'ژ لايێ',
      },
      en: {
        receiptTitle: 'Receipt Voucher',
        paymentTitle: 'Payment Voucher',
        journalTitle: 'Journal Entry',
        voucherNoPrefix: 'Voucher #',
        amountLabel: 'Amount',
        dateLabel: 'Date',
        methodLabel: 'Method',
        partyLabel: 'Party',
        descLabel: 'Note',
        byLabel: 'By',
      },
    });
    await captureTableReportToPngAndShare({
      title:
        v.kind === 'receipt'
          ? vText.receiptTitle
          : v.kind === 'payment'
            ? vText.paymentTitle
            : vText.journalTitle,
      subtitleLines: [`${getLocalizedOfficeName(office, lang)} · ${vText.voucherNoPrefix}${v.voucherNo}`],
      logoUrl: office.logoUrl,
      lang,
      summaryBoxes: [
        { label: vText.amountLabel, value: formatMoney(v.amount, v.currency || defaultCurrency) },
        { label: vText.dateLabel, value: formatDayDate(v.voucherDate, lang) },
        { label: vText.methodLabel, value: getLocalizedPaymentMethod(v.method, lang) },
      ],
      headers: [vText.partyLabel, vText.descLabel, vText.byLabel],
      rows: [[v.partyName, v.description || '—', v.recordedBy || actor.name]],
      fileName: `voucher-${v.voucherNo}.png`,
    });
    SoundFX.playSuccess();
  }

  function handleExportAuditCsv() {
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return /[",]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const headers =
      lang === 'en'
        ? ['Time', 'Action', 'Category', 'Actor', 'Role', 'Target', 'Details']
        : lang === 'ku'
          ? ['دەم', 'كار', 'جۆر', 'جێبەجێكار', 'ڕۆل', 'ئارمانج', 'هويركاری']
          : ['الوقت', 'الإجراء', 'التصنيف', 'المنفذ', 'الدور', 'الهدف', 'التفاصيل'];
    const rows = auditLogs.map((l) => [
      l.timestampDisplay,
      l.action,
      getLocalizedAuditCategory(l.category, lang),
      l.actorName,
      l.actorRole,
      l.target,
      l.details,
    ]);
    const csvBody = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rtm-audit-log-${todayIsoDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleExportJsonBackup() {
    const json = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        office,
        vehicles,
        contracts,
        bookings,
        payments,
        expenses,
        fines,
        employees,
        hrEntries,
        vouchers,
      },
      null,
      2
    );
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rtm-rental-backup-${todayIsoDate()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function persistExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (!veh) {
      onNotify(t.selectVehicleErr, 'error');
      return;
    }
    setBusy(true);
    const expenseData: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
      vehicleId: veh.id,
      vehicleCode: veh.code || veh.regNo,
      vehicleLabel: getVehicleDisplayTitle(veh),
      category,
      title: title.trim(),
      vendor: vendor.trim(),
      amount: Number(amount) || 0,
      currency: expCurrency,
      odometer: Number(odometer) || 0,
      expenseDate,
      note: expNote.trim(),
      recordedBy: actor.name,
    };
    const isUpdate = Boolean(editingExpId);
    const targetExpId = editingExpId || createOutboxOpId('exp');

    const queueExpenseOffline = async () => {
      await enqueueOutboxOperation({
        uid,
        kind: 'save_expense',
        entityId: targetExpId,
        summary: `${veh.regNo} — ${expenseData.title} (${expenseData.amount} ${expCurrency})`,
        payload: {
          expenseData,
          isUpdate,
        },
      });
      onOfflineExpenseSaved?.(
        {
          id: targetExpId,
          ownerId: uid,
          ...expenseData,
        },
        isUpdate
      );
      setExpModalOpen(false);
      onNotify(
        pickText(lang, {
          ar: 'تم حفظ المصروف محلياً في وضع دون إنترنت وسيتم مزامنته تلقائياً عند عودة الاتصال.',
          ku: 'خەرجى ب ناڤخۆيى ل دۆخێ بێ ئينتەرنێت هاتە پاراستن و دەمێ تۆڕ ڤەگەڕيت دێ هێتە هەڤدەمكرن.',
          en: 'Expense saved offline and will sync automatically when online.',
        })
      );
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        await queueExpenseOffline();
        return;
      }

      try {
        await saveExpenseRecord(uid, expenseData, targetExpId, {
          mode: isUpdate ? 'update' : 'create',
        });
      } catch (saveErr) {
        if (isOfflineNetworkError(saveErr)) {
          await queueExpenseOffline();
          return;
        }
        throw saveErr;
      }

      if (onRecordAudit) {
        await onRecordAudit(
          'expense',
          isUpdate ? `تعديل مصروف ${title}` : `تسجيل مصروف ${title}`,
          veh.regNo,
          `${amount} ${expCurrency}`
        );
      }
      await onRefresh();
      setExpModalOpen(false);
      onNotify(isUpdate ? t.expUpdated : t.expAdded);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.expSaveErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteExpense() {
    if (!deleteExpTarget) return;
    setBusy(true);
    try {
      await deleteExpenseRecord(uid, deleteExpTarget.id);
      await onRefresh();
      setDeleteExpTarget(null);
      onNotify(t.expDeleted);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.expDelErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeletePayment() {
    if (!deletePayTarget) return;
    setBusy(true);
    try {
      await deletePaymentRecord(uid, deletePayTarget.id);
      await onRefresh();
      setDeletePayTarget(null);
      onNotify(t.payDeleted);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.payDelErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  const mainTabs: Array<{
    id: FinanceTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'summary', label: t.tabSummary, icon: BarChart3 },
    { id: 'expenses', label: t.tabExpenses, icon: Wallet },
    { id: 'vouchers', label: t.tabVouchers, count: vouchers.length, icon: Receipt },
    { id: 'audit', label: t.tabAudit, count: auditLogs.length, icon: Activity },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Top Bar + Single Primary Navigation Strip */}
      <div className="card-custom p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--theme-heading)] truncate">
              {t.pageTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] mt-0.5">
              {t.pageDesc}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SectionBackButton lang={lang} onClick={onBackToDashboard} />
          </div>
        </div>

        <nav
          aria-label={t.pageTitle}
          className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1.5 p-1.5 sm:p-1 bg-[var(--app-surface-muted)] rounded-xl border border-[var(--theme-border-soft)] w-full sm:w-fit max-w-full"
        >
          {mainTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 sm:px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs border border-[var(--theme-border-accent)]'
                    : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className="font-mono-num text-[11px] opacity-70">({item.count})</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* SECTION 1: INDEPENDENT PER-VEHICLE FINANCIAL REPORT */}
      {tab === 'summary' && (() => {
        const vr = pickText(lang, VEHICLE_REPORT_TEXT);
        const today = todayIsoDate();
        const monthStart = `${today.slice(0, 7)}-01`;
        const yearStart = `${today.slice(0, 4)}-01-01`;
        const isAllPreset = !summaryFromDate && !summaryToDate;
        const isMonthPreset = summaryFromDate === monthStart && summaryToDate === today;
        const isYearPreset = summaryFromDate === yearStart && summaryToDate === today;
        const officeTitle = getLocalizedOfficeName(office, lang, 'rTm');
        const periodSummaryText =
          summaryFromDate || summaryToDate
            ? `${summaryFromDate ? formatDayDate(summaryFromDate, lang) : '…'} — ${summaryToDate ? formatDayDate(summaryToDate, lang) : '…'}`
            : vr.periodAll;

        if (!activeReportVehicle) {
          return (
            <div className="card-custom p-10 text-center space-y-2">
              <CarFront className="w-10 h-10 opacity-35 mx-auto" />
              <div className="font-bold text-sm">{vr.noVehiclesTitle}</div>
              <p className="text-xs text-[var(--theme-text-muted)]">{vr.noVehiclesDesc}</p>
            </div>
          );
        }

        return (
          <div ref={summaryPrintRef} className="space-y-4">
            {/* Print-Only Header */}
            <div className="hidden print:flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3 mb-2">
              <div>
                <div className="text-base font-extrabold text-slate-900">{officeTitle}</div>
                {office.phones && (
                  <div className="text-[11px] font-mono-num text-slate-600 mt-0.5" dir="ltr">
                    {office.phones}
                  </div>
                )}
              </div>
              <div className="text-center">
                <div className="text-lg font-extrabold text-slate-900">{vr.title}</div>
                <div className="text-xs font-bold text-slate-700 mt-0.5">
                  {activeReportVehicle.regNo} — {getVehicleDisplayTitle(activeReportVehicle)}
                </div>
              </div>
              <div className="text-end text-[11px] text-slate-700 space-y-0.5">
                <div>
                  <span className="font-bold">{vr.periodLabel}: </span>
                  <span className="font-mono-num">{periodSummaryText}</span>
                </div>
                <div>
                  <span className="font-bold">{vr.printedAtLabel}: </span>
                  <span className="font-mono-num">{formatDayDate(today, lang)}</span>
                </div>
              </div>
            </div>

            {/* Per-Vehicle Report Selector & Controls Bar */}
            <div className="card-custom p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs no-print">
              <div className="flex flex-col xl:flex-row xl:flex-wrap xl:items-center gap-2.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 w-full xl:flex-1 xl:max-w-md min-w-0">
                  <CarFront className="w-4 h-4 text-[var(--theme-accent-primary)] shrink-0" />
                  <span className="font-extrabold text-[var(--theme-heading)] shrink-0">
                    {vr.selectVehicle}
                  </span>
                  <select
                    value={activeReportVehicle.id}
                    onChange={(e) => setSelectedReportVehicleId(e.target.value)}
                    className="hotel-select flex-1 min-w-0 px-3 text-xs font-bold"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNo} — {getVehicleDisplayTitle(v)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 sm:inline-flex items-stretch sm:items-center gap-1 p-1 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSummaryFromDate('');
                      setSummaryToDate('');
                    }}
                    className={`px-2.5 min-h-[36px] rounded-lg font-bold whitespace-nowrap inline-flex items-center justify-center transition-colors cursor-pointer ${
                      isAllPreset
                        ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                        : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                    }`}
                  >
                    {vr.periodAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSummaryFromDate(monthStart);
                      setSummaryToDate(today);
                    }}
                    className={`px-2.5 min-h-[36px] rounded-lg font-bold whitespace-nowrap inline-flex items-center justify-center transition-colors cursor-pointer ${
                      isMonthPreset
                        ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                        : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                    }`}
                  >
                    {vr.periodMonth}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSummaryFromDate(yearStart);
                      setSummaryToDate(today);
                    }}
                    className={`px-2.5 min-h-[36px] rounded-lg font-bold whitespace-nowrap inline-flex items-center justify-center transition-colors cursor-pointer ${
                      isYearPreset
                        ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                        : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                    }`}
                  >
                    {vr.periodYear}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex items-center gap-2 w-full xl:w-auto">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CalendarDays className="w-4 h-4 opacity-60 shrink-0" />
                    <span className="opacity-70 font-bold shrink-0">{vr.fromLbl}</span>
                    <input
                      type="date"
                      value={summaryFromDate}
                      onChange={(e) => setSummaryFromDate(e.target.value)}
                      className="hotel-input flex-1 min-w-0 px-2.5 text-xs font-mono-num"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="opacity-70 font-bold shrink-0">{vr.toLbl}</span>
                    <input
                      type="date"
                      value={summaryToDate}
                      onChange={(e) => setSummaryToDate(e.target.value)}
                      className="hotel-input flex-1 min-w-0 px-2.5 text-xs font-mono-num"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full xl:w-auto">
                <button
                  type="button"
                  onClick={() =>
                    void printElementA4(summaryPrintRef.current, {
                      title: `${vr.title} — ${activeReportVehicle.regNo}`,
                      lang,
                      dir: getLangDir(lang),
                    })
                  }
                  className="btn-grad-primary w-full xl:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap shrink-0 justify-center"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t.printSummaryBtn}</span>
                </button>
              </div>
            </div>

            <SingleVehicleReportBody
              vehicle={activeReportVehicle}
              metricsList={vehicleReportData.vehicleRows}
              lang={lang}
            />
          </div>
        );
      })()}

      {/* SECTION 2: PER-VEHICLE EXPENSES */}
      {tab === 'expenses' && (
        <div className="space-y-4">
          {/* 3-Metric Summary Strip (Selected Vehicle Only) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="card-custom p-4 space-y-1">
              <div className="text-xs text-[var(--theme-text-muted)] font-bold">{t.totalLbl}</div>
              <div className="font-mono-num tabular-nums text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {expensesTotalText}
              </div>
            </div>
            <div className="card-custom p-4 space-y-1">
              <div className="text-xs text-[var(--theme-text-muted)] font-bold">{t.recordsLbl}</div>
              <div className="font-mono-num tabular-nums text-lg font-extrabold">
                {filteredExpenses.length} / {selectedVehExpenses.length}
              </div>
            </div>
            <div className="card-custom p-4 space-y-1">
              <div className="text-xs text-[var(--theme-text-muted)] font-bold">{t.topCatLbl}</div>
              <div className="text-base font-extrabold truncate">{topExpenseCategory}</div>
            </div>
          </div>

          {/* Unified Responsive Filter & Action Toolbar */}
          <div className="card-custom p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center gap-2 flex-1 min-w-0">
              <select
                value={vehFilter}
                onChange={(e) => setVehFilter(e.target.value)}
                aria-label={t.thVehicle}
                className="hotel-select w-full lg:w-auto lg:min-w-[190px] px-3 text-xs font-bold"
              >
                {vehicles.length === 0 ? (
                  <option value="">{t.selectVehiclePh}</option>
                ) : (
                  vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code || v.regNo} — {getVehicleDisplayTitle(v)}
                    </option>
                  ))
                )}
              </select>
              <div className="relative w-full sm:col-span-2 lg:col-span-1 lg:flex-1 lg:min-w-[180px] lg:max-w-xs">
                <Search className="w-4 h-4 opacity-50 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  placeholder={t.searchExpensesPh}
                  className="hotel-input w-full ps-9 pe-3 text-xs"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label={t.categoryLbl}
                className="hotel-select w-full lg:w-auto lg:min-w-[165px] px-3 text-xs font-bold"
              >
                <option value="all">
                  {t.allCats} ({selectedVehExpenses.length})
                </option>
                {expenseCategoryList.map((k) => {
                  const count = selectedVehExpenses.filter((exp) => exp.category === k).length;
                  return (
                    <option key={k} value={k}>
                      {getLocalizedExpenseCategory(k, lang)} ({count})
                    </option>
                  );
                })}
              </select>
              {(catFilter !== 'all' || expSearch.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter('all');
                    setExpSearch('');
                  }}
                  className="w-full lg:w-auto px-3 h-[40px] rounded-xl border border-[var(--theme-border-soft)] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--app-surface-muted)] whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.resetFilter}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={openNewExpense}
              className="btn-grad-primary w-full lg:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap shrink-0 justify-center"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addExpenseBtn}</span>
            </button>
          </div>

          {/* Expenses Table / Empty State */}
          {filteredExpenses.length === 0 ? (
            <div className="card-custom p-10 sm:p-12 text-center space-y-3">
              <Wallet className="w-10 h-10 opacity-35 mx-auto" />
              <div className="font-bold text-sm">
                {vehicles.length === 0
                  ? t.noVehiclesErr
                  : selectedVehExpenses.length === 0
                    ? t.noExpenses
                    : t.noFilteredExpenses}
              </div>
              {vehicles.length > 0 && selectedVehExpenses.length === 0 && (
                <button
                  type="button"
                  onClick={openNewExpense}
                  className="btn-grad-primary px-4 py-2 text-xs font-extrabold mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.addExpenseBtn}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="card-custom overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-start">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs text-[var(--theme-text-muted)]">
                    <tr>
                      <th className="py-3 px-4">{t.thDate}</th>
                      <th className="py-3 px-4">{t.categoryLbl}</th>
                      <th className="py-3 px-4">{t.thTitle}</th>
                      <th className="py-3 px-4">{t.thVehicle}</th>
                      <th className="py-3 px-4 text-end">{t.thAmount}</th>
                      <th className="py-3 px-4 text-center">{t.thAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {filteredExpenses.map((e) => (
                      <tr key={e.id} className="hover:bg-[var(--theme-surface-light)]/60">
                        <td className="py-3 px-4 font-mono-num tabular-nums text-xs whitespace-nowrap">
                          {formatDayDate(e.expenseDate, lang)}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[var(--theme-text-muted)] whitespace-nowrap">
                          {getLocalizedExpenseCategory(e.category, lang)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold">{e.title}</div>
                          {(e.vendor || e.note) && (
                            <div className="text-[11px] text-[var(--theme-text-muted)] truncate max-w-[260px]">
                              {[e.vendor, e.note].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span className="font-mono-num">
                            {e.vehicleCode} · {e.vehicleLabel || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end font-mono-num tabular-nums font-extrabold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          {formatMoney(e.amount, e.currency || defaultCurrency)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditExpense(e)}
                              aria-label={t.editExpenseTitle}
                              className="p-1.5 opacity-70 hover:opacity-100 rounded-lg hover:bg-[var(--app-surface-muted)]"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteExpTarget(e)}
                              aria-label={t.delExpenseTitle}
                              className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: VOUCHERS, CONTRACT RECEIPTS & CATEGORIES */}
      {tab === 'vouchers' && (() => {
        const vt = pickText(lang, {
          ar: {
            createVoucherTitle: 'إصدار سند جديد',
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
            issueVoucherBtn: 'حفظ وإصدار السند',
            customCatsTitle: 'قائمة التصنيفات المخصصة والأساسية',
            customCatPh: 'أضف تصنيفاً جديداً (وقود، كهرباء...)...',
            addBtn: 'إضافة',
            voucherNoCol: 'السند',
            typeCol: 'النوع',
            partyCol: 'الجهة والبيان',
            amountCol: 'المبلغ',
            dateCol: 'التاريخ',
            actionCol: 'إجراء',
            noVouchersYet: 'لا توجد سندات مسجلة',
            receiptBadge: 'قبض',
            paymentBadge: 'صرف',
            categoryCol: 'اسم التصنيف',
          },
          ku: {
            createVoucherTitle: 'دروستكرنا پسوولەيا نوو',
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
            issueVoucherBtn: 'پاشكەفت و دروستكرن',
            customCatsTitle: 'ليستا جۆرێن خەرجى و پسوولان',
            customCatPh: 'جۆرەكێ نوو زێدە بكە...',
            addBtn: 'زێدەكرن',
            voucherNoCol: 'ژمارە',
            typeCol: 'جۆر',
            partyCol: 'لايەن و روونكرن',
            amountCol: 'كوژم',
            dateCol: 'بەروار',
            actionCol: 'كار',
            noVouchersYet: 'چ پسوولە نينن',
            receiptBadge: 'وەرگرتن',
            paymentBadge: 'خەرجكرن',
            categoryCol: 'ناڤێ جۆرى',
          },
          en: {
            createVoucherTitle: 'Issue New Voucher',
            paymentVoucherBtn: 'Payment Voucher',
            receiptVoucherBtn: 'Receipt Voucher',
            voucherNoPh: 'Voucher #',
            partyReqLabel: 'Party *',
            partyPh: 'Party / recipient name',
            categoryLabel: 'Category',
            amountCurrencyReq: 'Amount & Currency *',
            paymentMethodLabel: 'Method',
            noteLabel: 'Note',
            notePh: 'Note / details...',
            autoPostExpense: 'Auto-post to expenses ledger',
            issueVoucherBtn: 'Issue Voucher',
            customCatsTitle: 'Expense & Voucher Categories',
            customCatPh: 'Add custom category (Fuel, Rent...)...',
            addBtn: 'Add',
            voucherNoCol: 'Voucher #',
            typeCol: 'Type',
            partyCol: 'Party & Details',
            amountCol: 'Amount',
            dateCol: 'Date',
            actionCol: 'Action',
            noVouchersYet: 'No vouchers yet',
            receiptBadge: 'Receipt',
            paymentBadge: 'Payment',
            categoryCol: 'Category',
          },
        });
        const catPresets = pickText(lang, CATEGORY_PRESETS_I18N);

        return (
          <div className="space-y-4">
            {/* Sub-Navigation & Contextual Search / CTA Bar */}
            <div className="card-custom p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:inline-flex items-stretch lg:items-center gap-1 p-1 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => setVouchersSubTab('ledger')}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    vouchersSubTab === 'ledger'
                      ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                      : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.subTabVouchersLedger}</span>
                  <span className="font-mono-num opacity-70">({vouchers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVouchersSubTab('receipts')}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    vouchersSubTab === 'receipts'
                      ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                      : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.subTabContractReceipts}</span>
                  <span className="font-mono-num opacity-70">({payments.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVouchersSubTab('categories')}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    vouchersSubTab === 'categories'
                      ? 'bg-[var(--app-surface)] text-[var(--theme-accent-primary)] shadow-xs'
                      : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
                  }`}
                >
                  <Tags className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.subTabCategories}</span>
                  <span className="font-mono-num opacity-70">({expenseCategoryList.length})</span>
                </button>
              </div>

              {vouchersSubTab === 'ledger' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2 w-full lg:flex-1 lg:justify-end min-w-0">
                  <div className="relative w-full lg:flex-1 lg:min-w-[160px] lg:max-w-xs">
                    <Search className="w-4 h-4 opacity-50 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      type="text"
                      value={voucherSearch}
                      onChange={(e) => setVoucherSearch(e.target.value)}
                      placeholder={t.searchVouchersPh}
                      className="hotel-input w-full ps-9 pe-3 text-xs"
                    />
                  </div>
                  <select
                    value={voucherKindFilter}
                    onChange={(e) =>
                      setVoucherKindFilter(e.target.value as 'all' | 'receipt' | 'payment')
                    }
                    className="hotel-select w-full lg:w-auto px-3 text-xs font-bold"
                  >
                    <option value="all">{t.allTypes}</option>
                    <option value="receipt">{vt.receiptVoucherBtn}</option>
                    <option value="payment">{vt.paymentVoucherBtn}</option>
                  </select>
                  <button
                    type="button"
                    onClick={openNewVoucherModal}
                    className="btn-grad-primary sm:col-span-2 lg:col-span-1 w-full lg:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap shrink-0 justify-center"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.addVoucherBtn}</span>
                  </button>
                </div>
              )}

              {vouchersSubTab === 'receipts' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2 w-full lg:flex-1 lg:justify-end min-w-0">
                  <div className="relative w-full lg:flex-1 lg:min-w-[160px] lg:max-w-xs">
                    <Search className="w-4 h-4 opacity-50 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      type="text"
                      value={receiptSearch}
                      onChange={(e) => setReceiptSearch(e.target.value)}
                      placeholder={t.searchReceiptsPh}
                      className="hotel-input w-full ps-9 pe-3 text-xs"
                    />
                  </div>
                  <select
                    value={receiptMethodFilter}
                    onChange={(e) => setReceiptMethodFilter(e.target.value)}
                    className="hotel-select w-full lg:w-auto px-3 text-xs font-bold"
                  >
                    <option value="all">{t.allMethods}</option>
                    {(Object.keys(PAYMENT_METHOD_I18N.ar) as PaymentMethod[]).map((k) => (
                      <option key={k} value={k}>
                        {getLocalizedPaymentMethod(k, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Sub-tab A: Vouchers Ledger */}
            {vouchersSubTab === 'ledger' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="card-custom p-4 space-y-1">
                    <div className="text-xs text-[var(--theme-text-muted)] font-bold">
                      {t.receiptTotalLbl}
                    </div>
                    <div className="font-mono-num tabular-nums text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                      {voucherReceiptTotal}
                    </div>
                  </div>
                  <div className="card-custom p-4 space-y-1">
                    <div className="text-xs text-[var(--theme-text-muted)] font-bold">
                      {t.paymentTotalLbl}
                    </div>
                    <div className="font-mono-num tabular-nums text-lg font-extrabold text-rose-600 dark:text-rose-400">
                      {voucherPaymentTotal}
                    </div>
                  </div>
                  <div className="card-custom p-4 space-y-1">
                    <div className="text-xs text-[var(--theme-text-muted)] font-bold">
                      {t.vouchersCountLbl}
                    </div>
                    <div className="font-mono-num tabular-nums text-lg font-extrabold">
                      {filteredVouchers.length} / {vouchers.length}
                    </div>
                  </div>
                </div>

                {filteredVouchers.length === 0 ? (
                  <div className="card-custom p-10 sm:p-12 text-center space-y-3">
                    <Receipt className="w-10 h-10 opacity-35 mx-auto" />
                    <div className="font-bold text-sm">{vt.noVouchersYet}</div>
                    <button
                      type="button"
                      onClick={openNewVoucherModal}
                      className="btn-grad-primary px-4 py-2 text-xs font-extrabold mx-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.addVoucherBtn}</span>
                    </button>
                  </div>
                ) : (
                  <div className="card-custom overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-start">
                        <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs text-[var(--theme-text-muted)]">
                          <tr>
                            <th className="py-3 px-4">{vt.voucherNoCol}</th>
                            <th className="py-3 px-4">{vt.typeCol}</th>
                            <th className="py-3 px-4">{vt.partyCol}</th>
                            <th className="py-3 px-4">{t.thMethod}</th>
                            <th className="py-3 px-4 text-end">{vt.amountCol}</th>
                            <th className="py-3 px-4">{vt.dateCol}</th>
                            <th className="py-3 px-4 text-center">{vt.actionCol}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--theme-border-soft)]">
                          {filteredVouchers.map((v) => (
                            <tr key={v.id} className="hover:bg-[var(--theme-surface-light)]/60">
                              <td className="py-3 px-4 font-mono-num tabular-nums font-bold whitespace-nowrap">
                                #{v.voucherNo}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                                    v.kind === 'receipt'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {v.kind === 'receipt' ? (
                                    <ArrowDownLeft className="w-3.5 h-3.5" />
                                  ) : (
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  )}
                                  <span>{v.kind === 'receipt' ? vt.receiptBadge : vt.paymentBadge}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold">{v.partyName}</div>
                                {v.description && (
                                  <div className="text-[11px] text-[var(--theme-text-muted)] truncate max-w-[260px]">
                                    {v.description}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 text-xs text-[var(--theme-text-muted)] whitespace-nowrap">
                                {getLocalizedPaymentMethod(v.method, lang)}
                              </td>
                              <td
                                className={`py-3 px-4 text-end font-mono-num tabular-nums font-extrabold whitespace-nowrap ${
                                  v.kind === 'receipt'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {formatMoney(v.amount, v.currency || defaultCurrency)}
                              </td>
                              <td className="py-3 px-4 font-mono-num tabular-nums text-xs text-[var(--theme-text-muted)] whitespace-nowrap">
                                {formatDayDate(v.voucherDate, lang)}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadVoucherPng(v)}
                                    className="btn-grad-info px-2.5 py-1 text-[11px] font-bold whitespace-nowrap"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>PNG</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteVoucherTarget(v)}
                                    aria-label={t.delExpenseBtn}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab B: Contract Receipts */}
            {vouchersSubTab === 'receipts' && (
              <div className="card-custom overflow-hidden">
                {filteredReceipts.length === 0 ? (
                  <div className="p-10 sm:p-12 text-center space-y-2">
                    <Receipt className="w-10 h-10 opacity-35 mx-auto" />
                    <div className="font-bold text-sm">{t.noPayments}</div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-start">
                      <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs text-[var(--theme-text-muted)]">
                        <tr>
                          <th className="py-3 px-4">{t.thReceipt}</th>
                          <th className="py-3 px-4">{t.thCustomer}</th>
                          <th className="py-3 px-4">{t.thType}</th>
                          <th className="py-3 px-4">{t.thMethod}</th>
                          <th className="py-3 px-4 text-end">{t.thAmount}</th>
                          <th className="py-3 px-4">{t.thDate}</th>
                          <th className="py-3 px-4 text-center">{t.thAction}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--theme-border-soft)]">
                        {filteredReceipts.map((p) => (
                          <tr key={p.id} className="hover:bg-[var(--theme-surface-light)]/60">
                            <td className="py-3 px-4 font-mono-num tabular-nums font-bold">
                              #{p.receiptNo}
                            </td>
                            <td className="py-3 px-4 font-semibold">
                              {p.customerName} <span className="font-mono-num opacity-70">(#{p.contractNo})</span>
                            </td>
                            <td className="py-3 px-4 text-xs text-[var(--theme-text-muted)]">
                              {getLocalizedPaymentKind(p.kind, lang)}
                            </td>
                            <td className="py-3 px-4 text-xs text-[var(--theme-text-muted)]">
                              {getLocalizedPaymentMethod(p.method, lang)}
                            </td>
                            <td className="py-3 px-4 text-end font-mono-num tabular-nums font-extrabold text-emerald-600 dark:text-emerald-400">
                              {formatMoney(p.amount, p.currency || defaultCurrency)}
                            </td>
                            <td className="py-3 px-4 font-mono-num tabular-nums text-xs text-[var(--theme-text-muted)]">
                              {formatDayDate(p.paymentDate, lang)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <button
                                type="button"
                                onClick={() => setDeletePayTarget(p)}
                                className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                                title={t.delReceiptTitle}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab C: Categories Manager */}
            {vouchersSubTab === 'categories' && (
              <div className="space-y-4">
                <div className="card-custom p-4 sm:p-5 space-y-3">
                  <h3 className="font-display text-sm sm:text-base font-extrabold flex items-center gap-2">
                    <Tags className="w-4 h-4 text-[var(--theme-accent-primary)]" />
                    <span>{vt.customCatsTitle}</span>
                  </h3>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 max-w-xl">
                    <ComboSelectInput
                      value={newCategoryInput}
                      onChange={setNewCategoryInput}
                      options={catPresets}
                      placeholder={vt.customCatPh}
                      className="w-full sm:flex-1 min-w-0"
                    />
                    <button
                      type="button"
                      disabled={busy || !newCategoryInput.trim()}
                      onClick={() => void handleAddCategory()}
                      className="btn-grad-primary w-full sm:w-auto h-[40px] px-4 text-xs font-extrabold shrink-0 whitespace-nowrap justify-center"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{vt.addBtn}</span>
                    </button>
                  </div>
                </div>

                <div className="card-custom overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-start">
                      <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs text-[var(--theme-text-muted)]">
                        <tr>
                          <th className="py-3 px-4">{vt.categoryCol}</th>
                          <th className="py-3 px-4 text-end">{t.thAction}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--theme-border-soft)]">
                        {expenseCategoryList.map((cat) => (
                          <tr key={cat} className="hover:bg-[var(--theme-surface-light)]/60">
                            <td className="py-3 px-4 font-bold">
                              {getLocalizedExpenseCategory(cat, lang)}
                            </td>
                            <td className="py-3 px-4 text-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setCatFilter(cat);
                                  setTab('expenses');
                                }}
                                className="text-xs font-bold text-[var(--theme-accent-primary)] hover:underline whitespace-nowrap cursor-pointer"
                              >
                                {t.viewCategoryExpenses}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* SECTION 4: AUDIT & BACKUP */}
      {tab === 'audit' && (() => {
        const at = pickText(lang, {
          ar: {
            auditCardTitle: 'سجل الرقابة والتدقيق',
            auditCardDesc: 'توثيق كافة العقود والتعديلات والغرامات والمصاريف والسندات بالوقت واسم الموظف.',
            auditCountLbl: 'إجمالي الحركات الموثقة',
            latestEventLbl: 'آخر حركة مسجلة',
            auditBtn: 'فتح سجل الرقابة',
            openAuditCsvBtn: 'تصدير CSV',
            backupCardTitle: 'النسخ الاحتياطي والترقيم',
            backupCardDesc: 'تنزيل نسخة كاملة من بيانات المكتب والأسطول والعقود والسندات بصيغة JSON.',
            nextContractNo: 'العقد القادم',
            nextBookingNo: 'الحجز القادم',
            nextPaymentNo: 'الإيصال القادم',
            datasetLbl: 'البيانات المشمولة',
            datasetSummary: `${vehicles.length} مركبة · ${contracts.length} عقد · ${expenses.length} مصروف · ${vouchers.length} سند`,
            downloadJsonBtn: 'تحميل نسخة احتياطية JSON',
          },
          ku: {
            auditCardTitle: 'تۆمارا چاڤدێرى و پێداچوونێ',
            auditCardDesc: 'تۆماركرنا هەمى گرێبەست و گوهۆڕين و غەرامە و خەرجى و پسوولان دگەل دەم و ناڤێ كارمەندى.',
            auditCountLbl: 'كۆمێ لڤينێن تۆماركرى',
            latestEventLbl: 'دوماهى لڤين',
            auditBtn: 'ڤەكرنا تۆمارا چاڤدێريێ',
            openAuditCsvBtn: 'هەناردەكرن CSV',
            backupCardTitle: 'پاشكەفت و زنجيرەيا ژماران',
            backupCardDesc: 'داگرتنا كۆپيەكا تەمام ژ زانياريێن نڤێسینگەهێ ب فۆرماتێ JSON.',
            nextContractNo: 'گرێبەستا بهێت',
            nextBookingNo: 'حەجزا بهێت',
            nextPaymentNo: 'پسوولەيا بهێت',
            datasetLbl: 'زانياريێن ناڤدا',
            datasetSummary: `${vehicles.length} تورمبێل · ${contracts.length} گرێبەست · ${expenses.length} خەرجى · ${vouchers.length} پسوولە`,
            downloadJsonBtn: 'داگرتنا پاشكەفتێ JSON',
          },
          en: {
            auditCardTitle: 'Audit Log & Oversight',
            auditCardDesc: 'Tracks all contracts, edits, swaps, fines, expenses & vouchers with timestamps and staff names.',
            auditCountLbl: 'Logged Operations',
            latestEventLbl: 'Latest Activity',
            auditBtn: 'Open Audit Log',
            openAuditCsvBtn: 'Export CSV',
            backupCardTitle: 'Backup & Numbering',
            backupCardDesc: 'Download a complete JSON snapshot of fleet, contracts, payments, expenses & vouchers.',
            nextContractNo: 'Next Contract',
            nextBookingNo: 'Next Booking',
            nextPaymentNo: 'Next Receipt',
            datasetLbl: 'Included Records',
            datasetSummary: `${vehicles.length} vehicles · ${contracts.length} contracts · ${expenses.length} expenses · ${vouchers.length} vouchers`,
            downloadJsonBtn: 'Download JSON Backup',
          },
        });
        const latestAudit = auditLogs[0];

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <div className="card-custom p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-display text-base font-extrabold text-[var(--theme-heading)]">
                    <Activity className="w-5 h-5 text-[var(--theme-accent-primary)] shrink-0" />
                    <span>{at.auditCardTitle}</span>
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                    {at.auditCardDesc}
                  </p>
                </div>

                <div className="divide-y divide-[var(--theme-border-soft)] border-t border-b border-[var(--theme-border-soft)] text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.auditCountLbl}</span>
                    <span className="font-mono-num tabular-nums font-extrabold">{auditLogs.length}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.latestEventLbl}</span>
                    <span className="font-semibold truncate max-w-[240px]">
                      {latestAudit ? `${latestAudit.action} · ${latestAudit.actorName}` : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAuditModalOpen(true)}
                  className="btn-grad-primary w-full lg:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap justify-center"
                >
                  <Activity className="w-4 h-4" />
                  <span>{at.auditBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportAuditCsv}
                  className="btn-grad-secondary w-full lg:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap justify-center"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{at.openAuditCsvBtn}</span>
                </button>
              </div>
            </div>

            <div className="card-custom p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-display text-base font-extrabold text-[var(--theme-heading)]">
                    <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{at.backupCardTitle}</span>
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                    {at.backupCardDesc}
                  </p>
                </div>

                <div className="divide-y divide-[var(--theme-border-soft)] border-t border-b border-[var(--theme-border-soft)] text-xs">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.nextContractNo}</span>
                    <span className="font-mono-num tabular-nums font-bold">#{office.nextContractNo}</span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.nextBookingNo}</span>
                    <span className="font-mono-num tabular-nums font-bold">#{office.nextBookingNo}</span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.nextPaymentNo}</span>
                    <span className="font-mono-num tabular-nums font-bold">#{office.nextPaymentNo || 3001}</span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[var(--theme-text-muted)] font-semibold">{at.datasetLbl}</span>
                    <span className="font-mono-num text-[11px] font-semibold">{at.datasetSummary}</span>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="btn-grad-success w-full sm:w-auto h-[40px] px-4 text-xs font-extrabold whitespace-nowrap justify-center"
                >
                  <Download className="w-4 h-4" />
                  <span>{at.downloadJsonBtn}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Voucher Create Modal */}
      {voucherModalOpen && (() => {
        const vt = pickText(lang, {
          ar: {
            title: 'إصدار سند جديد',
            paymentVoucherBtn: 'سند صرف',
            receiptVoucherBtn: 'سند قبض',
            voucherNoPh: 'رقم السند',
            partyReqLabel: 'الجهة / المستفيد *',
            partyPh: 'اسم الجهة أو المستفيد',
            categoryLabel: 'التصنيف',
            amountCurrencyReq: 'المبلغ والعملة *',
            paymentMethodLabel: 'طريقة الدفع',
            noteLabel: 'البيان / الملاحظة',
            notePh: 'البيان / الملاحظة...',
            autoPostExpense: 'ترحيل إلى سجل المصاريف تلقائياً',
            issueVoucherBtn: 'إصدار السند',
          },
          ku: {
            title: 'دروستكرنا پسوولەيا نوو',
            paymentVoucherBtn: 'پسوولەيا خەرجكرنێ',
            receiptVoucherBtn: 'پسوولەيا وەرگرتنێ',
            voucherNoPh: 'ژمارە',
            partyReqLabel: 'لايەن *',
            partyPh: 'ناڤێ لايەنى',
            categoryLabel: 'جۆر',
            amountCurrencyReq: 'كوژم و دراڤ *',
            paymentMethodLabel: 'ڕێكا دانێ',
            noteLabel: 'ڕوونكرن / تێبينى',
            notePh: 'تێبينى / وەسف...',
            autoPostExpense: 'تۆماركرن د خەرجيان دا ب ئۆتۆماتيكى',
            issueVoucherBtn: 'دروستكرنا پسوولەيێ',
          },
          en: {
            title: 'Issue New Voucher',
            paymentVoucherBtn: 'Payment Voucher',
            receiptVoucherBtn: 'Receipt Voucher',
            voucherNoPh: 'Voucher #',
            partyReqLabel: 'Party / Recipient *',
            partyPh: 'Party / recipient name',
            categoryLabel: 'Category',
            amountCurrencyReq: 'Amount & Currency *',
            paymentMethodLabel: 'Payment Method',
            noteLabel: 'Description / Note',
            notePh: 'Note / details...',
            autoPostExpense: 'Post to expenses ledger automatically',
            issueVoucherBtn: 'Issue Voucher',
          },
        });
        const partyPresets = pickText(lang, VOUCHER_PARTY_PRESETS_I18N);
        const notePresets = pickText(lang, VOUCHER_NOTE_PRESETS_I18N);

        return (
          <div
            className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
            onClick={() => setVoucherModalOpen(false)}
          >
            <div
              className="card-custom max-w-lg w-full p-4 sm:p-6 space-y-4 shadow-2xl max-h-[94dvh] overflow-y-auto overscroll-contain"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-3">
                <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[var(--theme-accent-primary)]" />
                  <span>{vt.title}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setVoucherModalOpen(false)}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateVoucher} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVKind('payment')}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center justify-center ${
                      vKind === 'payment'
                        ? 'btn-grad-danger text-white'
                        : 'bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)]'
                    }`}
                  >
                    {vt.paymentVoucherBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVKind('receipt')}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center justify-center ${
                      vKind === 'receipt'
                        ? 'btn-grad-success text-white'
                        : 'bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)]'
                    }`}
                  >
                    {vt.receiptVoucherBtn}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 [&>*]:min-w-0">
                  <div>
                    <label className="block text-xs font-bold mb-1">{vt.voucherNoPh}</label>
                    <input
                      type="text"
                      value={vNumber}
                      onChange={(e) => setVNumber(e.target.value)}
                      placeholder={vt.voucherNoPh}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t.thDate}</label>
                    <input
                      type="date"
                      value={vDate}
                      onChange={(e) => setVDate(e.target.value)}
                      className="hotel-input w-full px-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{vt.partyReqLabel}</label>
                  <ComboSelectInput
                    required
                    value={vParty}
                    onChange={setVParty}
                    options={partyPresets}
                    placeholder={vt.partyPh}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">{vt.categoryLabel}</label>
                    <select
                      value={vCategory}
                      onChange={(e) => setVCategory(e.target.value)}
                      className="hotel-select w-full px-3 py-2 text-xs font-bold"
                    >
                      {expenseCategoryList.map((cat) => (
                        <option key={cat} value={cat}>
                          {getLocalizedExpenseCategory(cat, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{vt.amountCurrencyReq}</label>
                    <AmountCurrencyComboInput
                      amount={vAmount}
                      onAmountChange={setVAmount}
                      currency={vCurrency}
                      onCurrencyChange={setVCurrency}
                      required
                      min={1}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{vt.paymentMethodLabel}</label>
                  <select
                    value={vMethod}
                    onChange={(e) => setVMethod(e.target.value as PaymentMethod)}
                    className="hotel-select w-full px-3 py-2 text-xs font-bold"
                  >
                    {(Object.keys(PAYMENT_METHOD_I18N.ar) as PaymentMethod[]).map((k) => (
                      <option key={k} value={k}>
                        {getLocalizedPaymentMethod(k, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{vt.noteLabel}</label>
                  <ComboSelectInput
                    value={vNote}
                    onChange={setVNote}
                    options={notePresets}
                    placeholder={vt.notePh}
                  />
                </div>

                {vKind === 'payment' && (
                  <div className="space-y-2.5 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vAlsoAddExpense}
                        disabled={vehicles.length === 0}
                        onChange={(e) => setVAlsoAddExpense(e.target.checked)}
                        className="rounded"
                      />
                      <span>{vt.autoPostExpense}</span>
                    </label>
                    {vAlsoAddExpense && (
                      <div>
                        <label className="block text-xs font-bold mb-1">{t.vehicleReqLbl}</label>
                        <select
                          required
                          value={vExpenseVehicleId}
                          onChange={(e) => setVExpenseVehicleId(e.target.value)}
                          className="hotel-select w-full px-3 text-xs font-bold"
                        >
                          <option value="" disabled>
                            {t.selectVehiclePh}
                          </option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.code || v.regNo} — {getVehicleDisplayTitle(v)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {vehicles.length === 0 && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                        {t.noVehiclesErr}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVoucherModalOpen(false)}
                    className="btn-grad-cancel w-full sm:w-auto h-[40px] px-4 text-xs justify-center"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-grad-primary w-full sm:w-auto h-[40px] px-5 text-xs font-extrabold justify-center"
                  >
                    {busy ? t.savingBtn : vt.issueVoucherBtn}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Expense Modal */}
      {expModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          onClick={() => setExpModalOpen(false)}
        >
          <div
            className="card-custom max-w-lg w-full p-4 sm:p-6 space-y-4 shadow-2xl max-h-[94dvh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-3">
              <h3 className="font-display text-lg font-extrabold">
                {editingExpId ? t.editExpenseTitle : t.newExpenseTitle}
              </h3>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={persistExpense} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.categoryLbl}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="hotel-select w-full px-3 text-xs font-bold"
                  >
                    {expenseCategoryList.map((k) => (
                      <option key={k} value={k}>
                        {getLocalizedExpenseCategory(k, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.vehicleReqLbl}</label>
                  <select
                    required
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className="hotel-select w-full px-3 text-xs font-bold"
                  >
                    <option value="" disabled>
                      {t.selectVehiclePh}
                    </option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code || v.regNo} — {getVehicleDisplayTitle(v)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.expTitleLbl}</label>
                  <ComboSelectInput
                    required
                    value={title}
                    onChange={setTitle}
                    options={expenseTitlePresets}
                    placeholder={t.expTitlePh}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.vendorLbl}</label>
                  <ComboSelectInput
                    value={vendor}
                    onChange={setVendor}
                    options={expenseVendorPresets}
                    placeholder={t.vendorPh}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 min-w-0">
                  <label className="block text-xs font-bold mb-1">{t.amountCurrencyLbl}</label>
                  <AmountCurrencyComboInput
                    amount={String(amount)}
                    onAmountChange={(val) => setAmount(Math.max(0, Number(val) || 0))}
                    currency={expCurrency}
                    onCurrencyChange={setExpCurrency}
                    required
                    min={0}
                    ariaLabel={t.amountCurrencyLbl}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold mb-1">{t.odometerLbl}</label>
                  <ComboSelectInput
                    type="number"
                    min={0}
                    value={String(odometer)}
                    onChange={(val) => setOdometer(Math.max(0, Number(val) || 0))}
                    options={['0', '20000', '50000', '100000']}
                    inputClassName="font-mono-num"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold mb-1">{t.thDate}</label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="hotel-input w-full px-2.5 text-xs font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.noteLbl}</label>
                <ComboSelectInput
                  value={expNote}
                  onChange={setExpNote}
                  options={expenseNotePresets}
                  placeholder={t.expNotePh}
                />
              </div>
              <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpModalOpen(false)}
                  className="btn-grad-cancel w-full sm:w-auto h-[40px] px-4 text-xs justify-center"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={busy || !vehicleId}
                  className="btn-grad-primary w-full sm:w-auto h-[40px] px-5 text-xs justify-center"
                >
                  {busy ? t.savingBtn : t.saveExpenseBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminAuditModal
        open={auditModalOpen}
        vehicles={vehicles}
        contracts={contracts}
        bookings={bookings}
        employees={employees}
        auditLogs={auditLogs}
        lang={lang}
        onRefreshLogs={onRefreshAuditLogs || (async () => {})}
        onClose={() => setAuditModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteExpTarget)}
        lang={lang}
        title={t.delExpenseTitle}
        description={
          deleteExpTarget
            ? lang === 'en'
              ? `Are you sure you want to delete expense "${deleteExpTarget.title}"?`
              : lang === 'ku'
                ? `تو پشتڕاستى ژ ژێبرنا خەرجيا "${deleteExpTarget.title}"؟`
                : `هل أنت متأكد من حذف مصروف "${deleteExpTarget.title}"؟`
            : ''
        }
        confirmLabel={t.delExpenseBtn}
        tone="danger"
        busy={busy}
        onConfirm={() => void confirmDeleteExpense()}
        onCancel={() => setDeleteExpTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deletePayTarget)}
        lang={lang}
        title={t.delPaymentTitle}
        description={
          deletePayTarget
            ? lang === 'en'
              ? `Are you sure you want to delete receipt #${deletePayTarget.receiptNo}?`
              : lang === 'ku'
                ? `تو پشتڕاستى ژ ژێبرنا پسوولا #${deletePayTarget.receiptNo}؟`
                : `هل أنت متأكد من حذف الإيصال #${deletePayTarget.receiptNo}؟`
            : ''
        }
        confirmLabel={t.delPaymentBtn}
        tone="danger"
        busy={busy}
        onConfirm={() => void confirmDeletePayment()}
        onCancel={() => setDeletePayTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteVoucherTarget)}
        lang={lang}
        title={pickText(lang, { ar: 'حذف السند', ku: 'ژێبرنا پسوولەيێ', en: 'Delete Voucher' })}
        description={
          deleteVoucherTarget
            ? lang === 'en'
              ? `Delete voucher #${deleteVoucherTarget.voucherNo}?`
              : lang === 'ku'
                ? `ژێبرنا پسوولەيا #${deleteVoucherTarget.voucherNo}؟`
                : `حذف السند #${deleteVoucherTarget.voucherNo}؟`
            : ''
        }
        confirmLabel={pickText(lang, { ar: 'حذف', ku: 'ژێبرن', en: 'Delete' })}
        tone="danger"
        busy={busy}
        onConfirm={() => void handleConfirmDeleteVoucher()}
        onCancel={() => setDeleteVoucherTarget(null)}
      />
    </div>
  );
}
