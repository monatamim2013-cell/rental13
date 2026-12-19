import type {
  AppLanguage,
  FuelType,
  TransmissionType,
  VehicleCategory,
  VehicleStatus,
} from '../types/rental';

export const LANGUAGE_OPTIONS: { value: AppLanguage; label: string; short: string }[] = [
  { value: 'ar', label: 'العربية', short: 'عربي' },
  { value: 'ku', label: 'کوردی (بادینی)', short: 'بادینی' },
  { value: 'en', label: 'English', short: 'EN' },
];

export function getLangDir(lang: AppLanguage): 'rtl' | 'ltr' {
  return lang === 'en' ? 'ltr' : 'rtl';
}

export interface UiStrings {
  appName: string;
  navDashboard: string;
  navFleet: string;
  navContracts: string;
  navBookings: string;
  navInsurance: string;
  navCustomers: string;
  navFines: string;
  navFinance: string;
  navSettings: string;
  publicShowcaseBtn: string;
  backToDashboardBtn: string;
  logoutBtn: string;
  refreshBtn: string;
  publicLinkBtn: string;
  newContractBtn: string;
  themeModalTitle: string;
  themeNavy: string;
  themeWarm: string;
  themeDark: string;
  languageModalTitle: string;
  langAr: string;
  langKu: string;
  langEn: string;
  close: string;
  save: string;
  cancel: string;
  docLangLabel: string;
  controlHubTitle: string;
  controlHubSub: string;
  boxStatusesTitle: string;
  boxOperationsTitle: string;
  boxReportsTitle: string;
  allVehicles: string;
  available: string;
  rented: string;
  booked: string;
  cleaning: string;
  maintenance: string;
  dueReturnsZero: string;
  transferContractBtn: string;
  transferBookingBtn: string;
  lookupFineBtn: string;
  vouchersBtn: string;
  undoBtn: string;
  searchPlaceholder: string;
  allCategories: string;
  vehicleStatusLabels: Record<VehicleStatus, string>;
  vehicleCategoryLabels: Record<VehicleCategory, string>;
  transmissionLabels: Record<TransmissionType, string>;
  fuelLabels: Record<FuelType, string>;
  welcomeTitle: string;
  welcomeDesc: string;
  welcomeGoogleBtn: string;
  welcomeSigningIn: string;
  setupHeader: string;
  setupSubheader: string;
  setupOwnerGoogle: string;
  setupNotLinked: string;
  setupChangeAccount: string;
  setupLinkGoogle: string;
  setupOfficeName: string;
  setupOfficeNamePh: string;
  setupAddress: string;
  setupAddressPh: string;
  setupPhone1: string;
  setupPhone2: string;
  setupWhatsapp: string;
  setupEmail: string;
  setupCurrency: string;
  setupAdminPass: string;
  setupAdminPassPh: string;
  setupSaveAndStart: string;
  setupSaving: string;
  loginTitle: string;
  loginGoogleDesc: string;
  loginUnauthorizedTitle: string;
  loginUnauthorizedDesc: string;
  loginSwitchGoogle: string;
  loginGoMyOffice: string;
  loginSwitchShort: string;
  loginAccountLabel: string;
  loginAdminOption: string;
  loginPasswordLabel: string;
  loginSubmitBtn: string;
  loginSubmitting: string;
  loginSetAdminPassNote: string;
  loginConfirmPassLabel: string;
}

export const UI_I18N: Record<AppLanguage, UiStrings> = {
  ar: {
    appName: 'rTm لتأجير السيارات',
    navDashboard: 'المركبات',
    navFleet: 'المستودع',
    navContracts: 'العقود',
    navBookings: 'الحجوزات',
    navInsurance: 'التأمينات',
    navCustomers: 'العملاء',
    navFines: 'الغرامات',
    navFinance: 'المالية',
    navSettings: 'الإعدادات',
    publicShowcaseBtn: 'الزائرين',
    backToDashboardBtn: 'لوحة التحكم',
    logoutBtn: 'خروج',
    refreshBtn: 'تحديث',
    publicLinkBtn: 'رابط الزائرين',
    newContractBtn: 'عقد جديد',
    themeModalTitle: 'المظهر',
    themeNavy: 'كلاسيك',
    themeWarm: 'دافئ',
    themeDark: 'ليلي',
    languageModalTitle: 'اللغة',
    langAr: 'العربية',
    langKu: 'کوردی (بادینی)',
    langEn: 'English',
    close: 'إغلاق',
    save: 'حفظ',
    cancel: 'إلغاء',
    docLangLabel: 'الطباعة:',
    controlHubTitle: 'العمليات',
    controlHubSub: 'تصفية سريعة وإدارة',
    boxStatusesTitle: 'الحالات',
    boxOperationsTitle: 'إجراءات',
    boxReportsTitle: 'تقارير',
    allVehicles: 'الكل',
    available: 'متاحة',
    rented: 'مؤجرة',
    booked: 'محجوزة',
    cleaning: 'تجهيز',
    maintenance: 'صيانة',
    dueReturnsZero: 'لا يوجد تأخير',
    transferContractBtn: 'استبدال سيارة',
    transferBookingBtn: 'تحويل حجز',
    lookupFineBtn: 'فحص غرامة',
    vouchersBtn: 'السندات',
    undoBtn: 'تراجع',
    searchPlaceholder: 'بحث...',
    allCategories: 'كل الفئات',
    vehicleStatusLabels: {
      available: 'متاحة',
      rented: 'مؤجرة',
      booked: 'محجوزة',
      cleaning: 'تجهيز',
      maintenance: 'صيانة',
    },
    vehicleCategoryLabels: {
      compact: 'اقتصادية',
      sedan: 'سيدان',
      suv: 'دفع رباعي',
      luxury: 'VIP',
      van: 'فان',
      pickup: 'بيك أب',
    },
    transmissionLabels: {
      automatic: 'أوتوماتيك',
      manual: 'عادي',
    },
    fuelLabels: {
      petrol: 'بنزين',
      diesel: 'ديزل',
      hybrid: 'هايبرد',
      electric: 'كهربائي',
    },
    welcomeTitle: 'نظام rTm لتأجير السيارات',
    welcomeDesc: 'سجّل بحساب Google لفتح مكتبك أو إنشاء مكتب جديد.',
    welcomeGoogleBtn: 'دخول بحساب Google',
    welcomeSigningIn: 'جاري الدخول...',
    setupHeader: 'إعداد المكتب',
    setupSubheader: 'أدخل بيانات المكتب وكلمة مرور المدير للبدء.',
    setupOwnerGoogle: 'حساب Google المالك',
    setupNotLinked: 'غير مرتبط',
    setupChangeAccount: 'تبديل',
    setupLinkGoogle: 'ربط Google',
    setupOfficeName: 'اسم المكتب',
    setupOfficeNamePh: 'مكتب rTm',
    setupAddress: 'العنوان',
    setupAddressPh: 'دهوك — الشارع العام',
    setupPhone1: 'هاتف 1',
    setupPhone2: 'هاتف 2',
    setupWhatsapp: 'واتساب المكتب',
    setupEmail: 'البريد الإلكتروني',
    setupCurrency: 'العملة',
    setupAdminPass: 'كلمة مرور المدير',
    setupAdminPassPh: '4 أحرف على الأقل',
    setupSaveAndStart: 'حفظ والبدء',
    setupSaving: 'جاري الإنشاء...',
    loginTitle: 'دخول الموظفين',
    loginGoogleDesc: 'سجّل بحساب Google المعتمد للمكتب.',
    loginUnauthorizedTitle: 'حساب غير مصرح',
    loginUnauthorizedDesc: 'حساب Google غير مرتبط بهذا المكتب.',
    loginSwitchGoogle: 'تبديل الحساب',
    loginGoMyOffice: 'مكتبي',
    loginSwitchShort: 'تبديل',
    loginAccountLabel: 'الحساب',
    loginAdminOption: 'المدير العام',
    loginPasswordLabel: 'كلمة المرور / PIN',
    loginSubmitBtn: 'دخول',
    loginSubmitting: 'تحقق...',
    loginSetAdminPassNote: 'عيّن كلمة مرور جديدة للمدير العام.',
    loginConfirmPassLabel: 'تأكيد كلمة المرور',
  },
  ku: {
    appName: 'rTm بۆ كرێكرنا تورمبێلا',
    navDashboard: 'تورمبێل',
    navFleet: 'كۆگەهـ',
    navContracts: 'گرێبەست',
    navBookings: 'حەجز',
    navInsurance: 'تەئمينات',
    navCustomers: 'كڕيار',
    navFines: 'غەرامە',
    navFinance: 'دارايى',
    navSettings: 'رێكخستن',
    publicShowcaseBtn: 'سەرەدانكەر',
    backToDashboardBtn: 'پانێل',
    logoutBtn: 'دەرچوون',
    refreshBtn: 'نويكرن',
    publicLinkBtn: 'لينك',
    newContractBtn: 'گرێبەستا نوى',
    themeModalTitle: 'رووكار',
    themeNavy: 'كلاسيك',
    themeWarm: 'گەرم',
    themeDark: 'شەڤ',
    languageModalTitle: 'زمان',
    langAr: 'العربية',
    langKu: 'کوردی (بادینی)',
    langEn: 'English',
    close: 'گرتن',
    save: 'پاشكەفت',
    cancel: 'پاشگەزبوون',
    docLangLabel: 'چاپ:',
    controlHubTitle: 'كار و رێڤەبرن',
    controlHubSub: 'پالاوتن و كارێن ب لەز',
    boxStatusesTitle: 'رەوش',
    boxOperationsTitle: 'كار',
    boxReportsTitle: 'راپۆرت',
    allVehicles: 'هەمى',
    available: 'بەردەست',
    rented: 'ب كرێ',
    booked: 'حەجز',
    cleaning: 'شويشتن',
    maintenance: 'صيانە',
    dueReturnsZero: 'گيروبوون نينە',
    transferContractBtn: 'گوهۆڕينا گرێبەستێ',
    transferBookingBtn: 'گوهۆڕينا حەجزێ',
    lookupFineBtn: 'پشكنينا غەرامێ',
    vouchersBtn: 'پسوولە',
    undoBtn: 'زڤڕين',
    searchPlaceholder: 'لێگەڕيان...',
    allCategories: 'هەمى جۆر',
    vehicleStatusLabels: {
      available: 'بەردەست',
      rented: 'ب كرێ',
      booked: 'حەجز',
      cleaning: 'شويشتن',
      maintenance: 'صيانە',
    },
    vehicleCategoryLabels: {
      compact: 'ئابوورى',
      sedan: 'سيدان',
      suv: 'دەبڵ ئەكسڵ',
      luxury: 'VIP',
      van: 'ڤان',
      pickup: 'پيك ئاپ',
    },
    transmissionLabels: {
      automatic: 'ئوتوماتيك',
      manual: 'عادي',
    },
    fuelLabels: {
      petrol: 'بەنزين',
      diesel: 'گاز',
      hybrid: 'هايبرد',
      electric: 'كارەبايى',
    },
    welcomeTitle: 'سيستەمێ rTm يێ كرێكرنێ',
    welcomeDesc: 'ب هەژمارا Google چوونا ژوور بكە بۆ ڤەكرن يان دروستكرنا نڤێسینگەهێ.',
    welcomeGoogleBtn: 'چوونا ژوور ب Google',
    welcomeSigningIn: 'چوونا ژوور...',
    setupHeader: 'رێكخستنا نڤێسینگەهێ',
    setupSubheader: 'زانياريێن سەرەكى و پەيڤا نهێنى بنڤيسە.',
    setupOwnerGoogle: 'هەژمارا Google يا خۆدانى',
    setupNotLinked: 'گرێداى نينە',
    setupChangeAccount: 'گوهۆڕين',
    setupLinkGoogle: 'گرێدان',
    setupOfficeName: 'ناڤێ نڤێسینگەهێ',
    setupOfficeNamePh: 'نڤێسینگەها rTm',
    setupAddress: 'ناونیشان',
    setupAddressPh: 'دهۆك — جادەیا سەرەكى',
    setupPhone1: 'مۆبايل 1',
    setupPhone2: 'مۆبايل 2',
    setupWhatsapp: 'واتساب',
    setupEmail: 'ئيمێل',
    setupCurrency: 'دراڤ',
    setupAdminPass: 'پەيڤا نهێنى يا رێڤەبەرى',
    setupAdminPassPh: 'كێمتر نەبيت ژ 4 پيتا',
    setupSaveAndStart: 'پاشكەفت و دەستپێك',
    setupSaving: 'دروستكرن...',
    loginTitle: 'چوونا ژوور',
    loginGoogleDesc: 'ب هەژمارا Google يا باوەرپێكرى چوونا ژوور بكە.',
    loginUnauthorizedTitle: 'دەستيرى نينە',
    loginUnauthorizedDesc: 'هەژمارا Google ب ڤێ نڤێسینگەهێ ڤە گرێداى نينە.',
    loginSwitchGoogle: 'گوهۆڕين',
    loginGoMyOffice: 'نڤێسینگەها من',
    loginSwitchShort: 'گوهۆڕين',
    loginAccountLabel: 'هەژمار',
    loginAdminOption: 'رێڤەبەرێ گشتى',
    loginPasswordLabel: 'پەيڤا نهێنى / PIN',
    loginSubmitBtn: 'چوونا ژوور',
    loginSubmitting: 'پشكنين...',
    loginSetAdminPassNote: 'پەيڤەكا نهێنى يا نوى بۆ رێڤەبەرى دانە.',
    loginConfirmPassLabel: 'دوپاتكرن',
  },
  en: {
    appName: 'rTm Car Rental',
    navDashboard: 'Fleet',
    navFleet: 'Warehouse',
    navContracts: 'Contracts',
    navBookings: 'Bookings',
    navInsurance: 'Deposits',
    navCustomers: 'Customers',
    navFines: 'Fines',
    navFinance: 'Finance',
    navSettings: 'Settings',
    publicShowcaseBtn: 'Visitors',
    backToDashboardBtn: 'Board',
    logoutBtn: 'Sign Out',
    refreshBtn: 'Refresh',
    publicLinkBtn: 'Visitor Link',
    newContractBtn: 'New Contract',
    themeModalTitle: 'Theme',
    themeNavy: 'Classic',
    themeWarm: 'Warm',
    themeDark: 'Night',
    languageModalTitle: 'Language',
    langAr: 'العربية',
    langKu: 'کوردی (بادینی)',
    langEn: 'English',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    docLangLabel: 'Print:',
    controlHubTitle: 'Operations',
    controlHubSub: 'Quick filters & actions',
    boxStatusesTitle: 'Statuses',
    boxOperationsTitle: 'Actions',
    boxReportsTitle: 'Reports',
    allVehicles: 'All',
    available: 'Available',
    rented: 'Rented',
    booked: 'Booked',
    cleaning: 'Prep',
    maintenance: 'Service',
    dueReturnsZero: 'No overdue',
    transferContractBtn: 'Swap Vehicle',
    transferBookingBtn: 'Move Booking',
    lookupFineBtn: 'Fine Check',
    vouchersBtn: 'Vouchers',
    undoBtn: 'Undo',
    searchPlaceholder: 'Search...',
    allCategories: 'All Types',
    vehicleStatusLabels: {
      available: 'Available',
      rented: 'Rented',
      booked: 'Booked',
      cleaning: 'Prep',
      maintenance: 'Service',
    },
    vehicleCategoryLabels: {
      compact: 'Compact',
      sedan: 'Sedan',
      suv: 'SUV',
      luxury: 'VIP',
      van: 'Van',
      pickup: 'Pickup',
    },
    transmissionLabels: {
      automatic: 'Auto',
      manual: 'Manual',
    },
    fuelLabels: {
      petrol: 'Petrol',
      diesel: 'Diesel',
      hybrid: 'Hybrid',
      electric: 'Electric',
    },
    welcomeTitle: 'rTm Car Rental',
    welcomeDesc: 'Sign in with Google to open or create your office.',
    welcomeGoogleBtn: 'Sign in with Google',
    welcomeSigningIn: 'Signing in...',
    setupHeader: 'Office Setup',
    setupSubheader: 'Enter office info and manager password.',
    setupOwnerGoogle: 'Owner Google',
    setupNotLinked: 'Not linked',
    setupChangeAccount: 'Switch',
    setupLinkGoogle: 'Link Google',
    setupOfficeName: 'Office Name',
    setupOfficeNamePh: 'rTm Rent A Car',
    setupAddress: 'Address',
    setupAddressPh: 'Duhok Main St',
    setupPhone1: 'Phone 1',
    setupPhone2: 'Phone 2',
    setupWhatsapp: 'WhatsApp',
    setupEmail: 'Email',
    setupCurrency: 'Currency',
    setupAdminPass: 'Manager Password',
    setupAdminPassPh: 'Min 4 characters',
    setupSaveAndStart: 'Save & Start',
    setupSaving: 'Creating...',
    loginTitle: 'Staff Sign In',
    loginGoogleDesc: 'Sign in with the office Google account.',
    loginUnauthorizedTitle: 'Unauthorized',
    loginUnauthorizedDesc: 'Google account not linked to this office.',
    loginSwitchGoogle: 'Switch Account',
    loginGoMyOffice: 'My Office',
    loginSwitchShort: 'Switch',
    loginAccountLabel: 'Account',
    loginAdminOption: 'General Manager',
    loginPasswordLabel: 'Password / PIN',
    loginSubmitBtn: 'Sign In',
    loginSubmitting: 'Checking...',
    loginSetAdminPassNote: 'Create a new General Manager password.',
    loginConfirmPassLabel: 'Confirm Password',
  },
};
