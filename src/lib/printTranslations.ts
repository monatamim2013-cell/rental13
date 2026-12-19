import { PrintLanguage } from '../types/rental';

export const PRINT_LANGUAGE_OPTIONS: { id: PrintLanguage; label: string; shortLabel: string }[] = [
  { id: 'ar', label: 'العربية', shortLabel: 'العربية' },
  { id: 'ku', label: 'کوردی بادینی', shortLabel: 'بادینی' },
];

export const PRINT_LANG_STORAGE_KEY = 'rtm_print_language';

export function getSavedPrintLanguage(): PrintLanguage {
  try {
    const val = localStorage.getItem(PRINT_LANG_STORAGE_KEY);
    if (val === 'ar' || val === 'ku') return val;
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

export function savePrintLanguage(lang: PrintLanguage): void {
  try {
    localStorage.setItem(PRINT_LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export interface ContractPrintDict {
  photoLabel: string;
  photoAlt: string;
  contractTitle: string;
  contractNo: string;
  recordedOn: string;
  vehicleInfo: string;
  regNo: string;
  brand: string;
  group: string;
  color: string;
  modelYear: string;
  chassisNo: string;
  vehicleValue: string;
  dateOut: string;
  timeOut: string;
  dateDue: string;
  timeDue: string;
  vehicleCondition: string;
  currentKm: string;
  extraKm: string;
  fuel: string;
  rentAndInsurance: string;
  dailyRent: string;
  hourlyRent: string;
  totalAmount: string;
  paidAmount: string;
  remainingAmount: string;
  lesseeInfo: string;
  name: string;
  nationality: string;
  idType: string;
  idNo: string;
  issueDate: string;
  expireDate: string;
  address: string;
  phone: string;
  altPhone: string;
  licenseInfo: string;
  licenseNoShort: string;
  extraDriverInfo: string;
  licenseNo: string;
  regFrontPlaceholder: string;
  regBackPlaceholder: string;
  regFrontAlt: string;
  regBackAlt: string;
  rentedForPrefix: string;
  daysOnlyUnit: string;
  hoursOnlyUnit: string;
  trafficInsuranceLabel: string;
  carriedFromPrefix: string;
  defaultInsuranceNotice: string;
  notesPrefix: string;
  lessorTitle: string;
  lesseeTitle: string;
  guarantorTitle: string;
  termsTitle: string;
  termsClauses: string[];
  guarantorDataLabel: string;
  guarantorAddressLabel: string;
  lessorSignLabel: string;
  lesseeSignLabel: string;
  guarantorSignLabel: string;
  officeCopyLabel: string;
  customerCopyLabel: string;
  replacementBadgeLabel: string;
  swapHistoryTitle: string;
  swapColVehicle: string;
  swapColFrom: string;
  swapColTo: string;
  swapColKmReason: string;
  swapInitialRole: string;
  swapReplacementRole: string;
}

export const CONTRACT_TRANSLATIONS: Record<PrintLanguage, ContractPrintDict> = {
  ar: {
    photoLabel: 'صورة',
    photoAlt: 'صورة المستأجر',
    contractTitle: 'عقد تأجير مركبة',
    contractNo: 'رقم العقد التسلسلي',
    recordedOn: 'العقد سجل في',
    vehicleInfo: 'معلومات المركبة',
    regNo: 'رقم لوحة التسجيل',
    brand: 'ماركة المركبة',
    group: 'فئة المركبة',
    color: 'لون المركبة',
    modelYear: 'موديل',
    chassisNo: 'رقم الشاصي',
    vehicleValue: 'قيمة المركبة',
    dateOut: 'تاريخ خروج المركبة',
    timeOut: 'ساعة خروج المركبة',
    dateDue: 'تاريخ عودة المركبة',
    timeDue: 'ساعة عودة المركبة',
    vehicleCondition: 'حالة المركبة',
    currentKm: 'Km الحالي',
    extraKm: 'Km الإضافي',
    fuel: 'كمية الوقود الحالي',
    rentAndInsurance: 'الأجور والتأمينات',
    dailyRent: 'الأجرة باليوم الواحد',
    hourlyRent: 'الأجرة بالساعة',
    totalAmount: 'المبلغ الكلي',
    paidAmount: 'المبلغ المدفوع',
    remainingAmount: 'المبلغ المتبقي',
    lesseeInfo: 'معلومات المستأجر',
    name: 'الاسم',
    nationality: 'الجنسية',
    idType: 'المستمسك التعريفي',
    idNo: 'رقم المستمسك',
    issueDate: 'تاريخ إصدار',
    expireDate: 'تاريخ نفاذ',
    address: 'العنوان',
    phone: 'رقم الجوال',
    altPhone: 'رقم جوال إضافي',
    licenseInfo: 'معلومات رخصة القيادة',
    licenseNoShort: 'رقم الرخصة',
    extraDriverInfo: 'معلومات السائق الإضافي',
    licenseNo: 'رقم الرخصة',
    regFrontPlaceholder: 'مركبة مؤجرة بسنوية مستنسخة (وجه أمامي)',
    regBackPlaceholder: 'صورة السنوية (الوجه الخلفي)',
    regFrontAlt: 'السنوية الأمامية',
    regBackAlt: 'السنوية الخلفية',
    rentedForPrefix: 'المركبة مؤجرة لمدة',
    daysOnlyUnit: 'يوم فقط.',
    hoursOnlyUnit: 'ساعات فقط.',
    trafficInsuranceLabel: 'مبلغ التأمينات المرورية',
    carriedFromPrefix: 'محول من عقد',
    defaultInsuranceNotice:
      'ملاحظة: يسترجع مبلغ التأمينات في مدة أقصاها (20) إلى (40) يوم بعد عودة المركبة.',
    notesPrefix: 'ملاحظات',
    lessorTitle: 'مدير الشركة',
    lesseeTitle: 'المستأجر',
    guarantorTitle: 'الكفيل الضامن',
    termsTitle: 'الشروط والأحكام الإضافية لعقد الإيجار',
    termsClauses: [
      'يتعهد المستأجر بدفع كامل مبلغ الإيجار مقدماً إلى المؤجر، كما يلتزم بترك المستمسك الأصلي لدى المكتب لحين إعادة المركبة والتأكد من سلامتها وتسوية جميع المستحقات المالية.',
      'يلتزم المستأجر بدفع جميع الغرامات والمخالفات المرورية المترتبة على المركبة خلال فترة حيازته لها، كما يتحمل جميع المبالغ والمستحقات المالية الناتجة عن تعطل المركبة أو سوء استخدامها خلال تلك الفترة. ويلتزم المستأجر بعدم إدخال المركبة إلى أي كراج أو ورشة لأغراض التصليح أو الصيانة دون الحصول على موافقة المؤجر، ويتحمل المسؤولية القانونية المترتبة على مخالفة ذلك.',
      'يتعهد المستأجر بتحمل المسؤولية القانونية والمثول أمام الجهات المختصة في حالة وقوع أي حادث مروري يؤدي إلى أضرار بشرية أو مادية خلال فترة حيازته للمركبة.',
      'يلتزم المستأجر بفحص المركبة قبل استلامها والتأكد من خلوها من الأعطال، والتحقق من كمية الوقود الموجودة فيها.',
      'يلتزم المستأجر بإعادة المركبة بحالة جيدة وجاهزة للاستعمال ونظيفة وخالية من الأضرار والأعطال، مع مراعاة إعادة كمية الوقود نفسها المثبتة في العقد.',
      'في حالة مصادرة المركبة من قبل أي جهة رسمية ولأي سبب كان، أو وقوع حادث مروري، وخاصة إذا كان السائق تحت تأثير المشروبات الكحولية أو المواد المخدرة، يلتزم المستأجر بتعويض جميع الأضرار التي تلحق بالمركبة أو بالغير، ويتحمل كامل المسؤولية القانونية المترتبة على ذلك.',
      'يلتزم المستأجر بألا تتجاوز المسافة المقطوعة بالمركبة (100) كيلومتر يومياً، وألا تتجاوز السرعة القصوى أثناء القيادة (120) كيلومتراً في الساعة.',
      'في حالة تعرض المركبة لحادث وكانت نسبة الضرر أقل من (35%)، يلتزم المستأجر بإصلاح الأضرار أو دفع تكاليف إصلاحها. أما إذا تجاوزت نسبة الضرر (35%)، فيلتزم المستأجر بدفع القيمة الكاملة للمركبة.',
      'لا تتحمل إدارة المكتب مسؤولية فقدان أي ممتلكات شخصية أو مستمسكات رسمية تخص المستأجر داخل المركبة بعد تسليمها إليه.',
      'يلتزم المستأجر بإعادة المركبة بنفسه، كما يلتزم بإعادتها إلى المكتب متى طلب المؤجر ذلك.',
      'يتم الاحتفاظ بجوازات السفر أو الوثائق الثبوتية الخاصة بالمستأجر في حال عدم تسديد المبالغ المالية المستحقة عليه.',
      'في حالة إعادة المركبة قبل انتهاء مدة العقد من قبل المستأجر، أو طلب المؤجر استعادتها، لا يحق للمستأجر المطالبة باسترداد أي جزء من مبلغ الإيجار عن المدة المتبقية.',
    ],
    guarantorDataLabel: 'بيانات الكفيل الضامن:',
    guarantorAddressLabel: 'عنوان الكفيل:',
    lessorSignLabel: 'توقيع مدير الشركة:',
    lesseeSignLabel: 'توقيع المستأجر:',
    guarantorSignLabel: 'توقيع الكفيل:',
    officeCopyLabel: 'نسخة المكتب',
    customerCopyLabel: 'نسخة العميل',
    replacementBadgeLabel: 'استبدال',
    swapHistoryTitle: 'سجل استبدال المركبات وفترات العهدة (لتتبع الغرامات)',
    swapColVehicle: 'المركبة / اللوحة',
    swapColFrom: 'من (تاريخ / ساعة)',
    swapColTo: 'إلى (تاريخ / ساعة)',
    swapColKmReason: 'العداد / السبب',
    swapInitialRole: 'الأولى',
    swapReplacementRole: 'بديلة',
  },
  ku: {
    photoLabel: 'وێنە',
    photoAlt: 'وێنێ کرێگری',
    contractTitle: 'گرێبەستا کرێکرنا ترۆمبێلێ',
    contractNo: 'ژمارا گرێبەستێ',
    recordedOn: 'گرێبەست هاتە تۆمارکرن ل',
    vehicleInfo: 'پێزانینێن ترۆمبێلێ',
    regNo: 'ژمارا تابلۆیا ترۆمبێلێ',
    brand: 'مارکا ترۆمبێلێ',
    group: 'جۆرێ ترۆمبێلێ',
    color: 'رەنگێ ترۆمبێلێ',
    modelYear: 'مۆدێل',
    chassisNo: 'ژمارا شاصیێ',
    vehicleValue: 'بهایێ ترۆمبێلێ',
    dateOut: 'مێژوویا دەرکەتنا ترۆمبێلێ',
    timeOut: 'دەمژمێرا دەرکەتنا ترۆمبێلێ',
    dateDue: 'مێژوویا زڤڕینا ترۆمبێلێ',
    timeDue: 'دەمژمێرا زڤڕینا ترۆمبێلێ',
    vehicleCondition: 'رەوشا ترۆمبێلێ',
    currentKm: 'Km نوکە',
    extraKm: 'Km زێدە',
    fuel: 'ڕێژا بەنزینێ',
    rentAndInsurance: 'کرێ و بارمتە (تەئمینات)',
    dailyRent: 'کرێیا ئێک ڕۆژ',
    hourlyRent: 'کرێیا ئێک دەمژمێر',
    totalAmount: 'کۆژمێ گشتی',
    paidAmount: 'کۆژمێ هاتیە دان',
    remainingAmount: 'کۆژمێ مای',
    lesseeInfo: 'پێزانینێن کرێگری',
    name: 'ناڤ',
    nationality: 'رەگەزنامە',
    idType: 'بەڵگەنامەیا ناسنامێ',
    idNo: 'ژمارا بەڵگەنامێ',
    issueDate: 'مێژوویا دەرکەتنێ',
    expireDate: 'مێژوویا بسەرڤەچوونێ',
    address: 'ناڤنیشان',
    phone: 'ژمارا مۆبایلێ',
    altPhone: 'مۆبایلا دویێ',
    licenseInfo: 'پێزانینێن دەستویریا شۆفێریێ',
    licenseNoShort: 'ژمارا دەستویریێ',
    extraDriverInfo: 'پێزانینێن شۆفێرێ زێدە',
    licenseNo: 'ژمارا دەستویریێ',
    regFrontPlaceholder: 'ترۆمبێل ب کۆپیا ساڵنامێ هاتیە کرێدان (ڕویێ پێشییێ)',
    regBackPlaceholder: 'وێنێ ساڵنامێ (ڕویێ پشتێ)',
    regFrontAlt: 'ساڵنامەیا پێشییێ',
    regBackAlt: 'ساڵنامەیا پشتێ',
    rentedForPrefix: 'ترۆمبێل هاتە کرێدان بۆ ماوێ',
    daysOnlyUnit: 'ڕۆژ ب تنێ.',
    hoursOnlyUnit: 'دەمژمێر ب تنێ.',
    trafficInsuranceLabel: 'کۆژمێ بارمتێ هاتوچۆیێ',
    carriedFromPrefix: 'ڤەگوهاستی ژ گرێبەستا',
    defaultInsuranceNotice:
      'تێبینی: کۆژمێ بارمتێ د ماوێ هەرە زێدە (20) هەتا (40) ڕۆژان دا پشتی زڤڕینا ترۆمبێلێ دهێتە زڤڕاندن.',
    notesPrefix: 'تێبینی',
    lessorTitle: 'رێڤەبەرێ کۆمپانیێ',
    lesseeTitle: 'کرێگر',
    guarantorTitle: 'کەفیلێ گەرەنتی',
    termsTitle: 'مەرج و ڕێکارێن زێدە یێن گرێبەستا کرێکرنێ',
    termsClauses: [
      'کرێگر پابەندە هەمی پارەیێ کرێیێ ب پێشەکی بدەتە کرێدەر، هەروەسا پابەندە ناسناما ئەسلی ل ناڤ ئۆفیسێ بهێلیت، هەتا ڤەگەڕاندنا ئۆتۆمبێلێ و پشکنینا سەلامەتیا وی و دانا هەمی پارەیێن ماینە.',
      'کرێگر پابەندە هەمی سزادان و سەرپێچیێن هاتووچۆیێ یێن د ماوێ کرێیێ دا ل سەر ئۆتۆمبێلێ دکەڤن، بدەت. هەروەسا هەمی خەرجی و پارەیێن ژ ئەنجامێ خراببوونا ئۆتۆمبێلێ یان بکارئینانا وی یا خەلەت دکەڤنە سەر وی، دەمێ ئۆتۆمبێل ل دەستێ وی دایە. کرێگر ماف نینە ئۆتۆمبێلێ ببەتە هیچ گەراجەکێ یان کارگەهەکا چاککرن و چاودێریێ، بێ وەرگرتنا ڕەزامەندیا پێشەکیا کرێدەر. د حالەتا پێشێلکرنا ڤی مەرجی دا، کرێگر بەرپرسیارێ هەمی ئەنجامێن یاسایی یێن ژێ پەیدادبنە.',
      'کرێگر پابەندە بەرپرسیاریا یاسایی هەڵبگریت و ل بەردەم دەسەڵاتێن پەیوەندیدار ئامادە ببیت، د حالەتا روودانا هەر روودانەکا هاتووچۆیێ دا کو ببیتە ئەگەرێ زیانێن مرۆڤی یان ماددی د ماوێ حەزکرنا ئۆتۆمبێلێ دا.',
      'کرێگر دڤێت بەرێ وەرگرتنا ئۆتۆمبێلێ، وی بپشکنیت و پشتڕاست ببیت کو ژ خرابوونێن تەکنیکی پاکە و بڕا بەنزینێ یا تێدایە بزانیت.',
      'کرێگر پابەندە ئۆتۆمبێلێ ب دۆخەکێ باش، پاک و ئامادەیێ بۆ بکارئینانێ ڤەگەڕینیت، بێ زیان و خرابوون بیت، هەروەسا هەمان بڕا بەنزینێ یا ل سەر گرێبەستێ هاتیە تۆمارکرن تێدا هەبیت.',
      'ئەگەر ئۆتۆمبێل ب هەر ئەگەرەکی ژ لایێ دەسەڵاتەکا فەرمیڤە بهێتە دەستبەسەرکرن، یان روودانەکا هاتووچۆیێ ڕووبدەت، ب تایبەتی ئەگەر شۆفێر د بن کاریگەرییا مەشرووباتێن ئەلکۆلی یان ماددەیێن هۆشبەر دا بیت، کرێگر پابەندە هەمی زیانێن گەهشتینە ئۆتۆمبێلێ یان کەسێن دی قەرەبوو بکەت و هەمی بەرپرسیاریا یاسایی هەڵبگریت.',
      'کرێگر پابەندە مەودا یا لێخوڕینا ئۆتۆمبێلێ ل رۆژەکێ ژ (100) کیلۆمەتران زێدەتر نەبیت، هەروەسا خێراتیا لێخوڕینێ ژ (120) کیلۆمەتران ل سەعاتەکێ زێدەتر نەبیت.',
      'ئەگەر ئۆتۆمبێل بەرکەڤیتە روودانەکا هاتووچۆیێ و ڕێژا زیانێ کێمتر ژ (35%) بیت، کرێگر پابەندە زیانێ چاک بکەت یان خەرجیێن چاککرنێ بدەت. ئەگەر ڕێژا زیانێ ژ (35%) زێدەتر بیت، کرێگر پابەندە نرخێ تەمام یێ ئۆتۆمبێلێ بدەت.',
      'بەڕێڤەبەرییا ئۆفیسێ بەرپرسیار نینە ژ ونبوونا هەر شتێ کەسی یان بەڵگەنامەیێن فەرمی یێن کرێگری یێن ل ناڤ ئۆتۆمبێلێ هێلای، پشتی ئۆتۆمبێل هاتیە رادەستکرن ب کرێگری.',
      'کرێگر پابەندە ئۆتۆمبێلێ ب دەستێ خۆ ڤە بگەڕینیتە ئۆفیسێ، هەروەسا پابەندە دەمێ کرێدەر داخوازییا ڤەگەڕاندنا ئۆتۆمبێلێ بکەت، وی ڤەگەڕینیت.',
      'ئەگەر کرێگر پارەیێن ل سەر وی یێن مای د نەدەت، پاسپۆرت یان بەڵگەنامەیێن ناسنامەیێ یێن وی دێ هێنە پاراستن.',
      'ئەگەر کرێگر بەرێ دوماهی هاتنا ماوێ گرێبەستێ ئۆتۆمبێلێ ڤەگەڕینیت، یان کرێدەر داخوازییا ڤەگەڕاندنا وی بکەت، مافێ کرێگر نینە داواییا ڤەگەڕاندنا هەر بەشەکێ ژ پارەیێ کرێیێ بۆ ماوێ مای لێ بکەت.',
    ],
    guarantorDataLabel: 'پێزانینێن کەفیلێ گەرەنتی:',
    guarantorAddressLabel: 'ناڤنیشانێ کەفیلی:',
    lessorSignLabel: 'ئیمزایا رێڤەبەری:',
    lesseeSignLabel: 'ئیمزایا کرێگری:',
    guarantorSignLabel: 'ئیمزایا کەفیلی:',
    officeCopyLabel: 'کۆپییا نڤیسینگەهێ',
    customerCopyLabel: 'کۆپییا کرێگری',
    replacementBadgeLabel: 'گۆڕین',
    swapHistoryTitle: 'تۆمارا گۆڕینا ترۆمبێلان و دەمێن وەرگرتنێ (بۆ دیڤچوونا سزایان)',
    swapColVehicle: 'ترۆمبێل / تابلۆ',
    swapColFrom: 'ژ (مێژوو / دەم)',
    swapColTo: 'هەتا (مێژوو / دەم)',
    swapColKmReason: 'کیلۆمەتر / ئەگەر',
    swapInitialRole: 'ئێکێ',
    swapReplacementRole: 'بدیل',
  },
  en: {
    photoLabel: 'Photo',
    photoAlt: 'Lessee Photo',
    contractTitle: 'Vehicle Rental Contract',
    contractNo: 'Contract No.',
    recordedOn: 'Contract Date',
    vehicleInfo: 'Vehicle Information',
    regNo: 'Plate / Reg. No.',
    brand: 'Vehicle Brand',
    group: 'Category / Group',
    color: 'Color',
    modelYear: 'Model Year',
    chassisNo: 'Chassis / VIN',
    vehicleValue: 'Vehicle Value',
    dateOut: 'Date Out',
    timeOut: 'Time Out',
    dateDue: 'Date Due',
    timeDue: 'Time Due',
    vehicleCondition: 'Vehicle Condition',
    currentKm: 'Current Km',
    extraKm: 'Extra Km',
    fuel: 'Fuel Level',
    rentAndInsurance: 'Rental Fees & Deposit',
    dailyRent: 'Daily Rate',
    hourlyRent: 'Hourly Rate',
    totalAmount: 'Total Amount',
    paidAmount: 'Paid Amount',
    remainingAmount: 'Remaining Balance',
    lesseeInfo: 'Lessee Information',
    name: 'Name',
    nationality: 'Nationality',
    idType: 'ID Document',
    idNo: 'ID Number',
    issueDate: 'Issue Date',
    expireDate: 'Expiry Date',
    address: 'Address',
    phone: 'Phone Number',
    altPhone: 'Alt. Phone No.',
    licenseInfo: 'Driver License Information',
    licenseNoShort: 'License No.',
    extraDriverInfo: 'Additional Driver Information',
    licenseNo: 'License No.',
    regFrontPlaceholder: 'Vehicle rented with copy of registration card (Front)',
    regBackPlaceholder: 'Registration Card (Back)',
    regFrontAlt: 'Registration Front',
    regBackAlt: 'Registration Back',
    rentedForPrefix: 'Vehicle rented for',
    daysOnlyUnit: 'Day(s) only.',
    hoursOnlyUnit: 'Hour(s) only.',
    trafficInsuranceLabel: 'Traffic Security Deposit',
    carriedFromPrefix: 'Carried from contract',
    defaultInsuranceNotice:
      'Note: The security deposit is refunded within 20 to 40 days after the vehicle is returned.',
    notesPrefix: 'Notes',
    lessorTitle: 'Lessor (Manager)',
    lesseeTitle: 'Lessee',
    guarantorTitle: 'Guarantor',
    termsTitle: 'Additional Rental Contract Terms & Conditions',
    termsClauses: [
      'The Lessee undertakes to pay the full rental amount in advance to the Lessor and shall leave the original identification document at the office until the vehicle is returned, inspected, and all outstanding payments are settled.',
      "The Lessee shall be responsible for paying all traffic fines and penalties incurred during the rental period. The Lessee shall also bear all financial costs and liabilities resulting from vehicle breakdowns or improper use while the vehicle is in their possession. The Lessee shall not take the vehicle to any garage or repair workshop for maintenance or repairs without obtaining the Lessor's prior approval. Any violation of this condition shall be the Lessee's responsibility, including any resulting legal consequences.",
      'The Lessee undertakes to bear full legal responsibility and appear before the competent authorities in the event of any traffic accident resulting in personal injury or property damage during the rental period.',
      'The Lessee must inspect the vehicle before taking possession and ensure that it is free from defects and that the fuel level is as stated at the time of delivery.',
      'The Lessee must return the vehicle in good, clean, and roadworthy condition, free from damage and mechanical defects, with the same fuel level recorded in the rental agreement.',
      'If the vehicle is confiscated by any official authority for any reason, or is involved in a traffic accident, particularly when the driver is under the influence of alcohol or drugs, the Lessee shall be responsible for compensating all damages caused to the vehicle or third parties and shall bear full legal responsibility.',
      'The Lessee shall not exceed a daily mileage limit of (100) kilometres and shall not exceed a maximum driving speed of (120) kilometres per hour.',
      'If the vehicle is involved in an accident and the damage is assessed at less than (35%), the Lessee shall be responsible for repairing the damage or paying the repair costs. If the damage exceeds (35%), the Lessee shall be obligated to pay the full value of the vehicle.',
      'The office administration shall not be responsible for the loss of any personal belongings or official documents belonging to the Lessee that are left inside the vehicle after it has been handed over to the Lessee.',
      'The Lessee must personally return the vehicle to the office and shall also return it whenever requested by the Lessor.',
      "The tenant's passports or identification documents shall be retained in the event of failure to pay the outstanding amounts due.",
      'If the vehicle is returned before the expiry of the rental agreement by the Lessee, or recalled by the Lessor, the Lessee shall not be entitled to claim a refund of any portion of the rental amount for the remaining period.',
    ],
    guarantorDataLabel: 'Guarantor Details:',
    guarantorAddressLabel: 'Guarantor Address:',
    lessorSignLabel: 'Manager Signature:',
    lesseeSignLabel: 'Lessee Signature:',
    guarantorSignLabel: 'Guarantor Signature:',
    officeCopyLabel: 'Office Copy',
    customerCopyLabel: 'Customer Copy',
    replacementBadgeLabel: 'Replacement',
    swapHistoryTitle: 'Vehicle Swap & Custody Timeline (Fine Tracking)',
    swapColVehicle: 'Vehicle / Plate',
    swapColFrom: 'From (Date / Time)',
    swapColTo: 'To (Date / Time)',
    swapColKmReason: 'Odometer / Reason',
    swapInitialRole: 'Initial',
    swapReplacementRole: 'Replacement',
  },
};

export interface ContractPaymentReceiptDict {
  title: string;
  receiptNoLabel: string;
  contractDateLabel: string;
  issueDateLabel: string;
  lesseeSectionTitle: string;
  lesseeNameLabel: string;
  phoneLabel: string;
  idNoLabel: string;
  vehicleSectionTitle: string;
  vehicleTypeLabel: string;
  regNoLabel: string;
  modelColorLabel: string;
  durationSectionTitle: string;
  durationLabel: string;
  daysUnit: string;
  hoursUnit: string;
  startDateLabel: string;
  endDateLabel: string;
  financialSectionTitle: string;
  unitRateDailyLabel: string;
  unitRateHourlyLabel: string;
  totalAmountLabel: string;
  extraChargesLabel: string;
  paidAmountLabel: string;
  remainingAmountLabel: string;
  insuranceAmountLabel: string;
  paymentMethodLabel: string;
  notesLabel: string;
  colItem: string;
  colDetail: string;
  summaryTotal: string;
  summaryPaid: string;
  summaryRemaining: string;
  ackNote: string;
  lessorTitle: string;
  preparedByLabel: string;
  lesseeTitle: string;
  stampLabel: string;
  sharePngLabel: string;
}

export const CONTRACT_PAYMENT_RECEIPT_TRANSLATIONS: Record<
  PrintLanguage,
  ContractPaymentReceiptDict
> = {
  ar: {
    title: 'وصل قبض مبلغ إيجار مركبة',
    receiptNoLabel: 'رقم العقد / الوصل',
    contractDateLabel: 'تاريخ العقد',
    issueDateLabel: 'تاريخ الإصدار',
    lesseeSectionTitle: 'بيانات المستأجر / الجهة المستفيدة',
    lesseeNameLabel: 'اسم المستأجر / الشركة',
    phoneLabel: 'رقم الهاتف',
    idNoLabel: 'رقم المستمسك',
    vehicleSectionTitle: 'بيانات المركبة',
    vehicleTypeLabel: 'نوع المركبة',
    regNoLabel: 'رقم اللوحة',
    modelColorLabel: 'الموديل / اللون',
    durationSectionTitle: 'مدة الإيجار',
    durationLabel: 'المدة',
    daysUnit: 'يوم',
    hoursUnit: 'ساعة',
    startDateLabel: 'من تاريخ',
    endDateLabel: 'إلى تاريخ',
    financialSectionTitle: 'التفاصيل المالية',
    unitRateDailyLabel: 'الأجرة اليومية',
    unitRateHourlyLabel: 'الأجرة بالساعة',
    totalAmountLabel: 'إجمالي مبلغ الإيجار',
    extraChargesLabel: 'رسوم إضافية',
    paidAmountLabel: 'المبلغ المقبوض (المدفوع)',
    remainingAmountLabel: 'المبلغ المتبقي',
    insuranceAmountLabel: 'مبلغ التأمينات (أمانة مستردة)',
    paymentMethodLabel: 'طريقة الدفع',
    notesLabel: 'ملاحظات',
    colItem: 'البيان',
    colDetail: 'التفاصيل / المبلغ',
    summaryTotal: 'الإجمالي',
    summaryPaid: 'المقبوض',
    summaryRemaining: 'المتبقي',
    ackNote: 'صدر هذا السند بناءً على العقد المسجل لدى المكتب كإثبات رسمي للمبالغ المالية الموضحة أعلاه.',
    lessorTitle: 'توقيع المستلم / مدير المكتب',
    preparedByLabel: 'منظم السند',
    lesseeTitle: 'توقيع المستأجر / ممثل الشركة',
    stampLabel: 'ختم المكتب',
    sharePngLabel: 'PNG / واتساب',
  },
  ku: {
    title: 'پسوولا وەرگرتنا پارێ کرێیا ترۆمبێلێ',
    receiptNoLabel: 'ژمارا گرێبەستێ / پسوولێ',
    contractDateLabel: 'ڕێکەوتێ گرێبەستێ',
    issueDateLabel: 'ڕێکەوتێ دەرکرنێ',
    lesseeSectionTitle: 'پێزانینێن کرێگری / کۆمپانیێ',
    lesseeNameLabel: 'ناڤێ کرێگری / کۆمپانیێ',
    phoneLabel: 'ژمارا مۆبایلێ',
    idNoLabel: 'ژمارا ناسنامێ',
    vehicleSectionTitle: 'پێزانینێن ترۆمبێلێ',
    vehicleTypeLabel: 'جۆرێ ترۆمبێلێ',
    regNoLabel: 'ژمارا تابلۆیێ',
    modelColorLabel: 'مۆدێل / ڕەنگ',
    durationSectionTitle: 'ماوێ کرێیێ',
    durationLabel: 'ماوە',
    daysUnit: 'ڕۆژ',
    hoursUnit: 'دەمژمێر',
    startDateLabel: 'ژ ڕێکەوتێ',
    endDateLabel: 'هەتا ڕێکەوتێ',
    financialSectionTitle: 'هویرکاریێن دارایی',
    unitRateDailyLabel: 'کرێیا ڕۆژانە',
    unitRateHourlyLabel: 'کرێیا دەمژمێرێ',
    totalAmountLabel: 'کۆژمێ گشتی یێ کرێیێ',
    extraChargesLabel: 'کۆژمێ زێدە',
    paidAmountLabel: 'کۆژمێ وەرگرتی (هاتیە دان)',
    remainingAmountLabel: 'کۆژمێ مای',
    insuranceAmountLabel: 'کۆژمێ بارمتێ (تەئمینات)',
    paymentMethodLabel: 'ڕێکا پارەدانێ',
    notesLabel: 'تێبینی',
    colItem: 'بابەت',
    colDetail: 'هویرکاری / بڕ',
    summaryTotal: 'گشتی',
    summaryPaid: 'وەرگرتی',
    summaryRemaining: 'ماوە',
    ackNote: 'ئەڤ سەندە ل سەر بنەمایێ گرێبەستا تۆمارکری د نڤیسینگەهێ دا هاتیە دەرکرن وەکو بەڵگەیا فەرمی یا پارەدانێ.',
    lessorTitle: 'ئیمزایا وەرگری / ڕێڤەبەری',
    preparedByLabel: 'ڕێکخەر',
    lesseeTitle: 'ئیمزایا کرێگری / نوینەرێ کۆمپانیێ',
    stampLabel: 'مۆرا نڤیسینگەهێ',
    sharePngLabel: 'PNG / واتساپ',
  },
  en: {
    title: 'Vehicle Rental Payment Receipt',
    receiptNoLabel: 'Contract / Receipt No.',
    contractDateLabel: 'Contract Date',
    issueDateLabel: 'Issue Date',
    lesseeSectionTitle: 'Lessee / Company Details',
    lesseeNameLabel: 'Lessee / Company Name',
    phoneLabel: 'Phone Number',
    idNoLabel: 'ID Number',
    vehicleSectionTitle: 'Vehicle Details',
    vehicleTypeLabel: 'Vehicle Type',
    regNoLabel: 'Plate / Reg. No.',
    modelColorLabel: 'Model / Color',
    durationSectionTitle: 'Rental Duration',
    durationLabel: 'Duration',
    daysUnit: 'day(s)',
    hoursUnit: 'hour(s)',
    startDateLabel: 'From Date',
    endDateLabel: 'To Date',
    financialSectionTitle: 'Financial Summary',
    unitRateDailyLabel: 'Daily Rate',
    unitRateHourlyLabel: 'Hourly Rate',
    totalAmountLabel: 'Total Rental Amount',
    extraChargesLabel: 'Extra Charges',
    paidAmountLabel: 'Amount Paid (Received)',
    remainingAmountLabel: 'Remaining Balance',
    insuranceAmountLabel: 'Security Deposit (Refundable)',
    paymentMethodLabel: 'Payment Method',
    notesLabel: 'Notes',
    colItem: 'Description',
    colDetail: 'Details / Amount',
    summaryTotal: 'Total',
    summaryPaid: 'Paid',
    summaryRemaining: 'Balance',
    ackNote: 'This receipt is issued based on the registered rental contract as official proof of the amounts shown above.',
    lessorTitle: 'Receiver / Office Manager',
    preparedByLabel: 'Prepared By',
    lesseeTitle: 'Lessee / Company Rep.',
    stampLabel: 'Office Stamp',
    sharePngLabel: 'PNG / WhatsApp',
  },
};

export interface ReturnReceiptPrintDict {
  title: string;
  intro: (officeName: string) => string;
  contractNo: string;
  returnDate: string;
  brand: string;
  group: string;
  color: string;
  model: string;
  regNo: string;
  exitDate: string;
  actualReturn: string;
  insuranceTitle: string;
  depositPrefix: string;
  depositSuffix: string;
  depositNote: string;
  damageReportTitle: string;
  noDamages: string;
  claimNote: string;
  reviewDateLabel: string;
  receiverName: string;
  finesLabel: string;
  lessorTitle: string;
  lesseeTitle: string;
  guarantorTitle: string;
}

export const RETURN_RECEIPT_TRANSLATIONS: Record<PrintLanguage, ReturnReceiptPrintDict> = {
  ar: {
    title: 'وصل إسترجاع مركبة',
    intro: (officeName) =>
      `نحن مكتب ${officeName} إستلمنا المركبة والعائدة إلى مكتبنا من قبل المستأجر بعد إنتهاء العقد الذي بيننا وحسب التفاصيل والملاحظات أدناه:-`,
    contractNo: 'رقم العقد',
    returnDate: 'تاريخ إستلام المركبة',
    brand: 'ماركة المركبة',
    group: 'فئة المركبة',
    color: 'لون المركبة',
    model: 'الموديل',
    regNo: 'رقم لوحة التسجيل',
    exitDate: 'تاريخ خروج المركبة في العقد',
    actualReturn: 'تاريخ ووقت عودة المركبة الفعلي',
    insuranceTitle: 'تفاصيل التأمينات',
    depositPrefix: 'تم إستلام مبلغ التأمينات من قبل مكتبنا والبالغ',
    depositSuffix: 'عن المركبة وعقد الإيجار أعلاه.',
    depositNote: 'المبلغ يشمل الغرامات المرورية والأضرار الناتجة عن سوء الإستخدام والتي تقل عن نسبة 3%',
    damageReportTitle: 'تقرير الأضرار',
    noDamages: 'لا توجد أضرار تذكر',
    claimNote:
      'يحق للمستأجر أو من ينوب عنه المطالبة بمبلغ التأمينات بعد إنقضاء مدة من 20 إلى 40 يوم من تاريخ إنتهاء العقد وبعد الإستقطاعات.',
    reviewDateLabel: 'تاريخ مراجعة إستلام المبلغ بعد',
    receiverName: 'اسم المستلم',
    finesLabel: 'مبلغ الغرامات إن وجد',
    lessorTitle: 'مدير الشركة',
    lesseeTitle: 'المستأجر',
    guarantorTitle: 'الكفيل الضامن',
  },
  ku: {
    title: 'پسولا زڤڕاندنا ترۆمبێلێ',
    intro: (officeName) =>
      `ئەم نڤیسینگەها ${officeName} ترۆمبێلا خۆ ژ کرێگری وەرگرت پشتی بدوماهیک هاتنا گرێبەستا د ناڤبەرا مە دا، لدویڤ پێزانین و تێبینییێن ل خوارێ:-`,
    contractNo: 'ژمارا گرێبەستێ',
    returnDate: 'مێژوویا وەرگرتنا ترۆمبێلێ',
    brand: 'مارکا ترۆمبێلێ',
    group: 'جۆرێ ترۆمبێلێ',
    color: 'رەنگێ ترۆمبێلێ',
    model: 'مۆدێل',
    regNo: 'ژمارا تابلۆیا ترۆمبێلێ',
    exitDate: 'مێژوویا دەرکەتنا ترۆمبێلێ د گرێبەستێ دا',
    actualReturn: 'مێژوو و دەمێ زڤڕینا فعلی یا ترۆمبێلێ',
    insuranceTitle: 'پێزانینێن بارمتێ (تەئمینات)',
    depositPrefix: 'کۆژمێ بارمتێ ژ لایێ نڤیسینگەها مە ڤە هاتە وەرگرتن ب بڕێ',
    depositSuffix: 'بۆ ترۆمبێل و گرێبەستا ل سەری.',
    depositNote:
      'ئەڤ کۆژمە سزایێن هاتوچۆیێ و زیانێن خراب بکارئینانێ یێن ژ ڕێژا 3% کێمتر دگریت.',
    damageReportTitle: 'ڕاپۆرتا زیانان',
    noDamages: 'چ زیان نینن',
    claimNote:
      'کرێگر یان نوێنەرێ وی ماف هەیە پشتی بۆرینا 20 هەتا 40 ڕۆژان ژ بدوماهیک هاتنا گرێبەستێ و پشتی لێبڕینان داخوازیا کۆژمێ بارمتێ بکەت.',
    reviewDateLabel: 'مێژوویا پێداچوونا وەرگرتنا کۆژمی پشتی',
    receiverName: 'ناڤێ وەرگری',
    finesLabel: 'کۆژمێ سزایان ئەگەر هەبیت',
    lessorTitle: 'رێڤەبەرێ کۆمپانیێ',
    lesseeTitle: 'کرێگر',
    guarantorTitle: 'کەفیلێ گەرەنتی',
  },
  en: {
    title: 'Vehicle Return Receipt',
    intro: (officeName) =>
      `We, ${officeName}, have received the vehicle returned by the Lessee upon expiration of the rental contract between us, per the details and notes below:`,
    contractNo: 'Contract No.',
    returnDate: 'Return Date',
    brand: 'Vehicle Brand',
    group: 'Category / Group',
    color: 'Color',
    model: 'Model Year',
    regNo: 'Plate / Reg. No.',
    exitDate: 'Contract Exit Date',
    actualReturn: 'Actual Return Date & Time',
    insuranceTitle: 'Security Deposit Details',
    depositPrefix: 'Our office has received the security deposit in the amount of',
    depositSuffix: 'for the vehicle and rental contract above.',
    depositNote:
      'This deposit covers traffic fines and misuse damages below 3% of vehicle value.',
    damageReportTitle: 'Damage Report',
    noDamages: 'No notable damages',
    claimNote:
      'The Lessee or their representative may claim the security deposit after 20 to 40 days from contract end date, subject to deductions.',
    reviewDateLabel: 'Deposit Review Date After',
    receiverName: 'Received By',
    finesLabel: 'Traffic Fines Amount (if any)',
    lessorTitle: 'Lessor (Manager)',
    lesseeTitle: 'Lessee',
    guarantorTitle: 'Guarantor',
  },
};

export interface BookingReceiptPrintDict {
  title: string;
  receiptNo: string;
  bookingDate: string;
  brand: string;
  group: string;
  color: string;
  model: string;
  regNo: string;
  days: string;
  startDate: string;
  endDate: string;
  expiryDate: string;
  dailyRate: string;
  totalAmount: string;
  depositTitle: string;
  depositReceived: string;
  note: string;
  lessorTitle: string;
  applicantTitle: string;
  lesseeTitle: string;
}

export const BOOKING_RECEIPT_TRANSLATIONS: Record<PrintLanguage, BookingReceiptPrintDict> = {
  ar: {
    title: 'وصل حجز مركبة',
    receiptNo: 'رقم الوصل',
    bookingDate: 'تاريخ الحجز',
    brand: 'ماركة المركبة:',
    group: 'فئة المركبة:',
    color: 'لون المركبة:',
    model: 'الموديل:',
    regNo: 'رقم لوحة التسجيل:',
    days: 'عدد أيام الحجز:',
    startDate: 'يبدء الحجز بتاريخ:',
    endDate: 'ينتهي الحجز بتاريخ:',
    expiryDate: 'تنتهي صلاحية الحجز بعد:',
    dailyRate: 'مبلغ الإيجار اليومي:',
    totalAmount: 'مبلغ الإيجار الكلي:',
    depositTitle: 'تأمينات الحجز',
    depositReceived: 'تم إستلام مبلغ تأمينات حجز المركبة والبالغ',
    note: 'ملاحظة: لا يحق المطالبة بمبلغ التأمين في حال التخلي أو التراجع عن الحجز.',
    lessorTitle: 'مدير الشركة',
    applicantTitle: 'اسم طالب الحجز',
    lesseeTitle: 'المستأجر',
  },
  ku: {
    title: 'پسولا گرتنا ترۆمبێلێ (حەجز)',
    receiptNo: 'ژمارا پسولێ',
    bookingDate: 'مێژوویا حەجزێ',
    brand: 'مارکا ترۆمبێلێ:',
    group: 'جۆرێ ترۆمبێلێ:',
    color: 'رەنگێ ترۆمبێلێ:',
    model: 'مۆدێل:',
    regNo: 'ژمارا تابلۆیا ترۆمبێلێ:',
    days: 'ژمارا ڕۆژێن حەجزێ:',
    startDate: 'حەجز دەست پێدکەت ل:',
    endDate: 'حەجز بدوماهیک دهێت ل:',
    expiryDate: 'ماوێ حەجزێ بسەرڤەدچیت پشتی:',
    dailyRate: 'کرێیا ڕۆژانە:',
    totalAmount: 'کۆژمێ گشتی یێ کرێیێ:',
    depositTitle: 'بارمتێ حەجزێ',
    depositReceived: 'کۆژمێ بارمتێ گرتنا ترۆمبێلێ هاتە وەرگرتن ب بڕێ',
    note: 'تێبینی: د حالەتێ لێڤەبوون یان هەڵوەشاندنا حەجزێ دا مافێ داخوازکرنا کۆژمێ بارمتێ نینە.',
    lessorTitle: 'رێڤەبەرێ کۆمپانیێ',
    applicantTitle: 'ناڤێ داخوازرکەرێ حەجزێ',
    lesseeTitle: 'کرێگر',
  },
  en: {
    title: 'Vehicle Reservation Receipt',
    receiptNo: 'Receipt No.',
    bookingDate: 'Booking Date',
    brand: 'Vehicle Brand:',
    group: 'Category / Group:',
    color: 'Color:',
    model: 'Model Year:',
    regNo: 'Plate / Reg. No.:',
    days: 'Reservation Days:',
    startDate: 'Reservation Starts On:',
    endDate: 'Reservation Ends On:',
    expiryDate: 'Reservation Expires After:',
    dailyRate: 'Daily Rental Rate:',
    totalAmount: 'Total Rental Amount:',
    depositTitle: 'Reservation Deposit',
    depositReceived: 'Reservation security deposit received in the amount of',
    note: 'Note: The security deposit is non-refundable in case of cancellation or withdrawal from the reservation.',
    lessorTitle: 'Lessor (Manager)',
    applicantTitle: 'Applicant Name',
    lesseeTitle: 'Lessee',
  },
};

const KNOWN_CLAUSES: Record<string, Record<PrintLanguage, string>> = {
  'المركبة مؤمنة من قبل المكتب بكل الأحوال': {
    ar: 'المركبة مؤمنة من قبل المكتب بكل الأحوال',
    ku: 'ترۆمبێل د هەمی حالەتان دا ژ لایێ نڤیسینگەهێ ڤە هاتیە دڵنیاکرن (تەئمینکرن).',
    en: 'The vehicle is fully insured by the office in all cases.',
  },
  'عند عودة المركبة قبل مدة انتهاء العقد يسقط حق المطالبة بباقي مبلغ الإيجار': {
    ar: 'عند عودة المركبة قبل مدة انتهاء العقد يسقط حق المطالبة بباقي مبلغ الإيجار',
    ku: 'دەمێ ترۆمبێل بەری بدوماهیک هاتنا ماوێ گرێبەستێ دهێتە زڤڕاندن، مافێ داخوازکرنا کۆژمێ مای یێ کرێیێ دکەڤیت.',
    en: 'If the vehicle is returned before the contract end date, any claim for the remaining rental fee is forfeited.',
  },
};

export function translateKnownClause(val: string | undefined, lang: PrintLanguage): string | undefined {
  if (!val) return val;
  const trimmed = val.trim();
  if (KNOWN_CLAUSES[trimmed]?.[lang]) return KNOWN_CLAUSES[trimmed][lang];
  if (lang === 'ar') return val;
  return translateTermLine(trimmed, lang);
}

export const DEFAULT_CONTRACT_TERMS_TEXT: Record<PrintLanguage, string> = {
  ar: CONTRACT_TRANSLATIONS.ar.termsClauses.join('\n'),
  ku: CONTRACT_TRANSLATIONS.ku.termsClauses.join('\n'),
  en: CONTRACT_TRANSLATIONS.en.termsClauses.join('\n'),
};

export const TRILINGUAL_TERMS_HEADERS: {
  title: string;
  cols: Record<PrintLanguage, string>;
} = {
  title: 'الشروط والأحكام الإضافية | مەرج و ڕێکارێن زێدە | Additional Terms & Conditions',
  cols: {
    ar: 'العربية',
    ku: 'کوردی بادینی',
    en: 'English',
  },
};

function toAsciiDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function stripClausePrefix(line: string): { prefix: string; body: string } {
  const normalizedStart = toAsciiDigits(line.trim());
  const numMatch = normalizedStart.match(/^(?:\(|\[)?(\d+)\s*[\.\-\)\:\]]+\s*(.+)$/);
  if (numMatch) {
    return { prefix: `${numMatch[1]}. `, body: numMatch[2].trim() };
  }
  const bulletMatch = normalizedStart.match(/^[•\-\*▪◦]+\s+(.+)$/);
  if (bulletMatch) {
    return { prefix: '', body: bulletMatch[1].trim() };
  }
  return { prefix: '', body: normalizedStart };
}

const STANDARD_CLAUSE_LIBRARY: Array<Record<PrintLanguage, string>> = [
  {
    ar: 'يلتزم المستأجر بالمحافظة على المركبة وتسليمها بنفس الحالة الفنية والنظافة التي استلمها بها عند التعاقد.',
    ku: 'کرێگر پابەندە ب پاراستنا ترۆمبێلێ و زڤڕاندنا وێ ب هەمان رەوشا تەکنیکی و پاقژییا کو ل دەمێ گرێبەستێ وەرگرتی.',
    en: 'The Lessee agrees to maintain the vehicle and return it in the same technical condition and cleanliness as received at signing.',
  },
  {
    ar: 'يتحمل المستأجر كافة المخالفات والغرامات المرورية طيلة فترة بقاء المركبة بحوزته وحتى وقت التسليم الفعلي.',
    ku: 'کرێگر بەرپرسیارە ژ هەمی سەرپێچی و سزایێن هاتوچۆیێ د ماوێ مانا ترۆمبێلێ ل دەف وی هەتا دەمێ ڕادەستکرنا فعلی.',
    en: 'The Lessee is responsible for all traffic violations and fines incurred while the vehicle is in their possession until actual return.',
  },
  {
    ar: 'لا يحق للمستأجر تأجير المركبة للغير أو استخدامها في أغراض غير مشروعة أو خارج حدود المحافظة دون موافقة خطية.',
    ku: 'مافێ کرێگری نینە ترۆمبێلێ بدەتە کەسێ سێیەم یان بۆ مەرەمێن نەیاسایی یان دەرڤەی سنوورێ پارێزگەهێ ب کاربینیت بێ ڕەزامەندییا نڤیسکی.',
    en: 'The Lessee may not sublease the vehicle, use it for unlawful purposes, or take it outside the governorate without prior written consent.',
  },
  {
    ar: 'يتم فحص الغرامات والأضرار بعد استرجاع المركبة ويسترد مبلغ التأمينات خلال مدة 20 إلى 40 يوماً بعد حسم أي استقطاعات.',
    ku: 'پشتی زڤڕاندنا ترۆمبێلێ پشکنین بۆ سزایێن هاتوچۆیێ و زیانان دهێتە کرن و کۆژمێ بارمتێ د ماوێ 20 هەتا 40 ڕۆژان دا پشتی دەرئێخستنا هەر لێبڕینەکێ دهێتە زڤڕاندن.',
    en: 'After vehicle return, traffic fines and damages are inspected, and the deposit is refunded within 20 to 40 days after applicable deductions.',
  },
  {
    ar: 'المركبة مؤمنة من قبل المكتب بكل الأحوال',
    ku: 'ترۆمبێل د هەمی حالەتان دا ژ لایێ نڤیسینگەهێ ڤە هاتیە دڵنیاکرن (تەئمینکرن).',
    en: 'The vehicle is fully insured by the office in all cases.',
  },
  {
    ar: 'عند عودة المركبة قبل مدة انتهاء العقد يسقط حق المطالبة بباقي مبلغ الإيجار',
    ku: 'دەمێ ترۆمبێل بەری بدوماهیک هاتنا ماوێ گرێبەستێ دهێتە زڤڕاندن، مافێ داخوازکرنا کۆژمێ مای یێ کرێیێ دکەڤیت.',
    en: 'If the vehicle is returned before the contract end date, any claim for the remaining rental fee is forfeited.',
  },
  {
    ar: 'يلتزم المستأجر بإرجاع المركبة بنفس كمية الوقود المسجلة عند التسليم.',
    ku: 'کرێگر پابەندە ترۆمبێلێ ب هەمان بڕێ بەنزینا دەمێ وەرگرتنێ بزڤڕینیت.',
    en: 'The Lessee must return the vehicle with the same fuel level recorded at handover.',
  },
  {
    ar: 'في حال التأخير عن موعد الإرجاع المحدد يحتسب إيجار يوم إضافي كامل أو رسوم تأخير.',
    ku: 'د حالەتێ گیرۆبوونێ ژ دەمێ دیارکری یێ زڤڕاندنێ، کرێیا ڕۆژەکا زێدە یان سزایێ گیرۆبوونێ دهێتە هەژمارتن.',
    en: 'Late return past the scheduled time incurs an additional full-day rental charge or late fee.',
  },
  {
    ar: 'في حال وقوع حادث مروري لا سمح الله يلتزم المستأجر بإبلاغ المكتب وشرطة المرور فوراً وعدم تحريك المركبة قبل المعاينة.',
    ku: 'د حالەتێ رویدانا هاتوچۆیێ دا کرێگر پابەندە دەملدەست نڤیسینگەهێ و پۆلیسێن هاتوچۆیێ ئاگەهدار بکەت و ترۆمبێلێ نەلڤینیت بەری پشکنینێ.',
    en: 'In case of a traffic accident, the Lessee must immediately notify the office and traffic police and refrain from moving the vehicle before inspection.',
  },
  {
    ar: 'يمنع التدخين داخل المركبة منعاً باتاً وفي حال المخالفة يتحمل المستأجر تكاليف التنظيف وإزالة الروائح.',
    ku: 'کێشانا جگارێ د ناڤ ترۆمبێلێ دا ب تەمامی قەدەغەیە و د حالەتێ سەرپێچیکرنێ دا کرێگر تێچوویێن پاقژکرنێ ددەت.',
    en: 'Smoking inside the vehicle is strictly prohibited; in case of violation, the Lessee bears all cleaning and odor-removal costs.',
  },
  {
    ar: 'لا يحق للمستأجر السفر بالمركبة خارج إقليم كردستان أو خارج القطر دون موافقة خطية مسبقة من المكتب.',
    ku: 'مافێ کرێگری نینە ب ترۆمبێلێ سەفەرێ بکەت بۆ دەرڤەی هەرێما کوردستانێ یان دەرڤەی وەڵاتی بێ ڕەزامەندییا نڤیسکی یا پێشوەخت ژ نڤیسینگەهێ.',
    en: 'The Lessee may not travel with the vehicle outside the Kurdistan Region or outside the country without prior written consent from the office.',
  },
  {
    ar: 'يتحمل المستأجر كافة الأضرار الناتجة عن سوء الاستخدام أو الإهمال أو القيادة المتهورة أو خارج الطرق المعبدة.',
    ku: 'کرێگر بەرپرسیارە ژ هەمی زیانێن ژ ئەنجامێ خراب بکارئینانێ، پشتگوههاڤێتنێ، شۆفێریا بێسەروبەر یان دەرڤەی ڕێکێن قیرکری دروست دبن.',
    en: 'The Lessee is liable for all damages resulting from misuse, negligence, reckless driving, or off-road driving.',
  },
  {
    ar: 'لا يجوز قيادة المركبة إلا من قبل المستأجر أو السائق الإضافي المثبت اسمه في العقد وبشرط حيازة رخصة قيادة سارية المفعول.',
    ku: 'چ کەس مافێ هاژۆتنا ترۆمبێلێ نینە ژبلی کرێگری یان شۆفێرێ زێدە یێ ناڤێ وی د گرێبەستێ دا هاتیە تۆمارکرن و ب مەرجێ هەبوونا دەستویریا شۆفێریێ یا کارا.',
    en: 'Only the Lessee or the Additional Driver named in the contract, holding a valid driver license, is permitted to drive the vehicle.',
  },
  {
    ar: 'يتحمل المستأجر قيمة أي أضرار في الإطارات أو الجنوط أو الزجاج أو أسفل المركبة طيلة مدة الإيجار.',
    ku: 'کرێگر بەرپرسیارە ژ بهایێ هەر زیانەکێ ب تایر، ویل، شووشە یان بنێ ترۆمبێلێ د ماوێ کرێدانێ دا.',
    en: 'The Lessee is responsible for any damage to tires, rims, glass, or the undercarriage of the vehicle during the rental period.',
  },
  {
    ar: 'يلتزم المستأجر بإرجاع المركبة مغسولة ونظيفة من الداخل والخارج كما استلمها وإلا يتحمل أجرة الغسيل.',
    ku: 'کرێگر پابەندە ترۆمبێلێ شووشتی و پاقژ ژ ناڤدا و ژ دەرڤە وەکی کو وەرگرتی بزڤڕینیت، یان دێ تێچوویێ شووشتنێ ددەت.',
    en: 'The Lessee must return the vehicle washed and clean inside and out as received, otherwise cleaning charges apply.',
  },
  {
    ar: 'يمنع فك أو العبث بجهاز التتبع GPS أو عداد الكيلومترات أو أي قطعة من قطع المركبة.',
    ku: 'ڤەکرن یان دەستکاریکرنا ئامیرێ دیفچوونێ (GPS) یان گێجێ کیلۆمەتران یان هەر پارچەکا ترۆمبێلێ قەدەغەیە.',
    en: 'Tampering with or disconnecting the GPS tracking device, odometer, or any vehicle component is strictly prohibited.',
  },
  {
    ar: 'يلتزم المستأجر بإبلاغ المكتب فوراً عند ظهور أي علامة تحذير في لوحة العدادات أو حدوث أي عطل ميكانيكي.',
    ku: 'کرێگر پابەندە دەملدەست نڤیسینگەهێ ئاگەهدار بکەت ل دەمێ دەرکەتنا هەر نیشانەکا ئاگەهدارکرنێ د تابلۆیا ترۆمبێلێ دا یان هەر کێشەیەکا تەکنیکی.',
    en: 'The Lessee must immediately notify the office if any dashboard warning indicator appears or any mechanical fault occurs.',
  },
  {
    ar: 'يمنع إجراء أي تصليح أو صيانة للمركبة دون علم وموافقة المكتب المسبقة.',
    ku: 'ئەنجامدانا هەر چاککرن یان چاودێریەکا ترۆمبێلێ بێ ئاگەهداری و ڕەزامەندییا پێشوەخت یا نڤیسینگەهێ قەدەغەیە.',
    en: 'No repairs or maintenance may be performed on the vehicle without the office’s prior knowledge and approval.',
  },
  {
    ar: 'يلتزم المستأجر بالحفاظ على سنوية المركبة ومفاتيحها والعدة الاحتياطية والسبير ويتحمل تكلفة فقدان أي منها.',
    ku: 'کرێگر پابەندە ب پاراستنا ساڵناما ترۆمبێلێ، کلیل و کەرەستێن یەدەگ و تایرێ یەدەگ، و تێچوویێ بەرزەبوونا هەر ئێک ژ وان دگریتە ستۆیێ خۆ.',
    en: 'The Lessee is responsible for safeguarding the vehicle registration card, keys, spare tire, and tools, and bears the replacement cost if lost.',
  },
  {
    ar: 'في حال رغبة المستأجر بتمديد العقد يجب إبلاغ المكتب قبل انتهاء المدة ودفع الأجرة المستحقة مقدماً.',
    ku: 'د حالەتێ حەزکرنا کرێگری بۆ درێژکرنا گرێبەستێ، پێدڤیە بەری بدوماهیک هاتنا ماوێ گرێبەستێ نڤیسینگەهێ ئاگەهدار بکەت و کرێیا پێدڤی پێشوەخت بدەت.',
    en: 'If the Lessee wishes to extend the contract, the office must be notified prior to expiration and the applicable rental fee paid in advance.',
  },
  {
    ar: 'يحق للمكتب سحب واسترداد المركبة فوراً في حال مخالفة أي بند من بنود العقد أو التأخر عن السداد دون الحاجة لإنذار قضائي.',
    ku: 'نڤیسینگەهـ ماف هەیە دەملدەست ترۆمبێلێ بکێشیت و وەربگریت د حالەتێ بنپێکرنا هەر مەرجەکێ گرێبەستێ یان گیرۆبوونا دانی دا بێ پێدڤیبوونا ئاگەهداریا دادگەهێ.',
    en: 'The office reserves the right to immediately repossess the vehicle in case of any contract breach or payment delay without judicial notice.',
  },
  {
    ar: 'في حال تجاوز الحد المسموح به للكيلومترات يتم احتساب رسوم إضافية عن كل كيلومتر زائد حسب تسعيرة المكتب.',
    ku: 'د حالەتێ دەربازبوونا سنوورێ دیارکری یێ کیلۆمەتران، کۆژمێ زێدە بۆ هەر کیلۆمەترەکێ زێدە لدویڤ نرخێ نڤیسینگەهێ دهێتە هەژمارتن.',
    en: 'Exceeding the allowed mileage limit incurs an additional charge per extra kilometer according to the office rate.',
  },
  {
    ar: 'يتعهد الكفيل الضامن بالالتزام بكافة بنود هذا العقد وسداد أي مبالغ أو تعويضات تترتب على المستأجر بالتضامن.',
    ku: 'کەفیلێ گەرەنتی پابەند دبیت ب هەمی مەرجێن ڤێ گرێبەستێ و دانی هەر کۆژمەک یان قەرەبووکرنەکێ کو بکەڤیتە لسەر کرێگری ب شێوەیەکێ هەڤپشک.',
    en: 'The Guarantor jointly and severally guarantees compliance with all contract terms and payment of any amounts or damages owed by the Lessee.',
  },
  {
    ar: 'يمنع استخدام المركبة في السباقات أو التفحيط أو تعليم القيادة أو جرّ المركبات الأخرى أو نقل المواد الخطرة أو الممنوعة.',
    ku: 'بکارئینانا ترۆمبێلێ بۆ پێشبڕکێ، نمایشێن خراب، فێرکرنا شۆفێریێ، کێشانا ترۆمبێلێن دی یان ڤەگوهاستنا ماددێن مەترسیدار و قەدەغەکری ب تەمامی قەدەغەیە.',
    en: 'Using the vehicle for racing, drifting, driving lessons, towing other vehicles, or transporting hazardous or illegal goods is strictly prohibited.',
  },
  {
    ar: 'يقر المستأجر بأنه فحص المركبة وعاينها المعاينة التامة النافية للجهالة واستلمها صالحة للاستعمال وخالية من العيوب.',
    ku: 'کرێگر دان پێدانا خۆ دکەت کو ترۆمبێل ب تەمامی پشکنین کریە و ب رەوشەکا باش و بێ کێماسی وەرگرتیە.',
    en: 'The Lessee acknowledges having thoroughly inspected the vehicle and received it in good, defect-free working condition.',
  },
  {
    ar: 'في حال وقوع أي خلاف لا سمح الله تكون محاكم المحافظة هي المختصة بالنظر في النزاع وفق القوانين النافذة.',
    ku: 'د حالەتێ پەیدابوونا هەر ناکۆکیەکێ دا، دادگەهێن پارێزگەهێ تایبەتمەندن بۆ چارەسەرکرنا ناکۆکیێ لدویڤ یاسایێن بەرکار.',
    en: 'In the event of any dispute, the courts of the governorate shall have jurisdiction in accordance with applicable laws.',
  },
  {
    ar: 'الالتزام بالسرعة القانونية المحددة على الطرق وتجنب القيادة تحت تأثير الكحول أو المواد المخدرة.',
    ku: 'پابەندبوون ب لەزاتییا یاسایی یا دیارکری لسەر ڕێکان و دوورکەتن ژ شۆفێریێ د بن کارتێکرنا ماددێن سەرخۆشکەر یان بێهۆشکەر دا.',
    en: 'Adhering to legal speed limits on roads and refraining from driving under the influence of alcohol or narcotics.',
  },
  {
    ar: 'يتحمل المستأجر كلفة تغيير زيت المحرك إذا تجاوزت المسافة المقطوعة الحد المقرر للصيانة الدورية.',
    ku: 'کرێگر بەرپرسیارە ژ تێچوویێ گوهۆڕینا ڕۆنێ مەکینێ ئەگەر مەودایێ هاژۆتنێ ژ سنوورێ دیارکری بۆ چاودێریا دوری دەرباز بوو.',
    en: 'The Lessee bears the cost of engine oil service if the driven mileage exceeds the scheduled maintenance interval.',
  },
  {
    ar: 'في حال حجز المركبة من قبل الجهات الأمنية أو المرورية بسبب المستأجر يتحمل المستأجر أجرة أيام الحجز كاملة وكافة المصاريف.',
    ku: 'د حالەتێ دەستبسەرداگرتنا ترۆمبێلێ ژ لایێ لایەنێن ئەمنی یان هاتوچۆیێ ڤە ب ئەگەرێ کرێگری، کرێگر کرێیا هەمی ڕۆژێن دەستبسەرداگرتنێ و هەمی خەرجییان ددەت.',
    en: 'If the vehicle is impounded by security or traffic authorities due to the Lessee, the Lessee pays full daily rental for all impoundment days plus all expenses.',
  },
];

export function normalizeClauseCompare(s: string): string {
  return toAsciiDigits(s)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىیئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ک/g, 'ك')
    .replace(/[.،,:;؛!؟\-_()[\]{}«»"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const AR_STOPWORDS = new Set([
  'في', 'من', 'على', 'الي', 'عن', 'مع', 'او', 'و', 'ان', 'التي', 'الذي',
  'بها', 'بنه', 'هذا', 'هذه', 'اي', 'كل', 'كافه', 'جميع', 'عند', 'قبل', 'بعد',
  'ما', 'لا', 'لم', 'لن', 'قد', 'هو', 'هي', 'به', 'له', 'منها', 'فيه',
]);

function tokenizeArabicClause(s: string): string[] {
  return normalizeClauseCompare(s)
    .split(' ')
    .map((w) => w.replace(/^ال/, ''))
    .filter((w) => w.length >= 2 && !AR_STOPWORDS.has(w));
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let overlap = 0;
  for (const t of setA) {
    if (setB.has(t)) overlap++;
  }
  const union = setA.size + setB.size - overlap;
  return union > 0 ? overlap / union : 0;
}

export function isPurelyLatin(s: string): boolean {
  return /[a-zA-Z]/.test(s) && !/[\u0600-\u06FF]/.test(s);
}

export function isLikelyKurdish(s: string): boolean {
  if (!/[\u0600-\u06FF]/.test(s)) return false;
  if (/[ێڤۆگژڕڵە]/.test(s)) return true;
  return /\b(کرێگر|ترۆمبێل|ترۆمبێلێ|نڤیسینگەهێ|هاتوچۆیێ|زڤڕاندن|گرێبەست|بارمتێ)\b/.test(s);
}

export function looksLikeArabicScriptOnly(s: string): boolean {
  const trimmed = s.trim();
  if (!trimmed) return false;
  if (isPurelyLatin(trimmed) || isLikelyKurdish(trimmed)) return false;
  return /[\u0600-\u06FF]/.test(trimmed);
}

const PHRASE_DICT: Array<[string, string, string]> = [
  ['يمنع منعا باتا', 'ب تەمامی قەدەغەیە', 'It is strictly prohibited to'],
  ['منعا باتا', 'ب تەمامی', 'strictly'],
  ['خارج اقليم كردستان العراق', 'دەرڤەی هەرێما کوردستانا عێراقێ', 'outside the Kurdistan Region of Iraq'],
  ['خارج اقليم كردستان', 'دەرڤەی هەرێما کوردستانێ', 'outside the Kurdistan Region'],
  ['خارج حدود المحافظه', 'دەرڤەی سنوورێ پارێزگەهێ', 'outside the governorate borders'],
  ['خارج المحافظه', 'دەرڤەی پارێزگەهێ', 'outside the governorate'],
  ['خارج القطر', 'دەرڤەی وەڵاتی', 'outside the country'],
  ['خارج العراق', 'دەرڤەی عێراقێ', 'outside Iraq'],
  ['دون موافقه خطيه مسبقه', 'بێ ڕەزامەندییا نڤیسکی یا پێشوەخت', 'without prior written consent'],
  ['دون موافقه خطيه', 'بێ ڕەزامەندییا نڤیسکی', 'without written consent'],
  ['بدون موافقه خطيه', 'بێ ڕەزامەندییا نڤیسکی', 'without written consent'],
  ['دون اذن مسبق', 'بێ دەستویریا پێشوەخت', 'without prior permission'],
  ['بدون علم المكتب', 'بێ ئاگەهدارییا نڤیسینگەهێ', 'without informing the office'],
  ['بموافقه خطيه', 'ب ڕەزامەندییا نڤیسکی', 'with written approval'],
  ['يلتزم المستاجر ب', 'کرێگر پابەندە ب', 'The Lessee must'],
  ['يلتزم المستاجر', 'کرێگر پابەندە', 'The Lessee agrees to'],
  ['يتعهد المستاجر', 'کرێگر پابەند دبیت', 'The Lessee undertakes to'],
  ['يتحمل المستاجر كافه', 'کرێگر بەرپرسیارە ژ هەمی', 'The Lessee bears all'],
  ['يتحمل المستاجر', 'کرێگر بەرپرسیارە ژ', 'The Lessee is responsible for'],
  ['على المستاجر', 'پێدڤیە لسەر کرێگری', 'The Lessee must'],
  ['يجب على المستاجر', 'پێدڤیە لسەر کرێگری', 'The Lessee must'],
  ['لا يحق للمستاجر', 'مافێ کرێگری نینە', 'The Lessee may not'],
  ['لا يجوز للمستاجر', 'بۆ کرێگری ناهێتە ڕێپێدان', 'The Lessee is not permitted to'],
  ['يحق للمكتب', 'مافێ نڤیسینگەهێ هەیە', 'The office has the right to'],
  ['يلتزم الكفيل', 'کەفیل پابەندە', 'The Guarantor is bound to'],
  ['يتعهد الكفيل الضامن', 'کەفیلێ گەرەنتی پابەند دبیت', 'The Guarantor undertakes to'],
  ['على نفقه المستاجر', 'لسەر خەرجیێ کرێگری', "at the Lessee's expense"],
  ['على حساب المستاجر', 'لسەر حسابێ کرێگری', "at the Lessee's expense"],
  ['كافه المخالفات والغرامات المروريه', 'هەمی سەرپێچی و سزایێن هاتوچۆیێ', 'all traffic violations and fines'],
  ['الغرامات المروريه', 'سزایێن هاتوچۆیێ', 'traffic fines'],
  ['المخالفات المروريه', 'سەرپێچییێن هاتوچۆیێ', 'traffic violations'],
  ['حادث مروري', 'رویدانا هاتوچۆیێ', 'traffic accident'],
  ['شرطه المرور', 'پۆلیسێن هاتوچۆیێ', 'traffic police'],
  ['مبلغ التامينات', 'کۆژمێ بارمتێ', 'the security deposit'],
  ['مبلغ الايجار', 'کۆژمێ کرێیێ', 'the rental amount'],
  ['باقي مبلغ الايجار', 'کۆژمێ مای یێ کرێیێ', 'the remaining rental fee'],
  ['يسقط حق المطالبه ب', 'مافێ داخوازکرنێ دکەڤیت بۆ', 'any claim is forfeited for'],
  ['يسقط حق المطالبه', 'مافێ داخوازکرنێ دکەڤیت', 'any claim is forfeited'],
  ['بدل الايجار', 'کرێیا گشتی', 'rental fee'],
  ['ايجار يوم اضافي', 'کرێیا ڕۆژەکا زێدە', 'an additional day rental fee'],
  ['رسوم التاخير', 'سزایێ گیرۆبوونێ', 'late return fees'],
  ['من الداخل والخارج', 'ژ ناڤدا و ژ دەرڤە', 'inside and outside'],
  ['نفس الحاله الفنيه', 'هەمان رەوشا تەکنیکی', 'the same technical condition'],
  ['الحاله الفنيه', 'رەوشا تەکنیکی', 'technical condition'],
  ['كميه الوقود', 'بڕێ بەنزینێ', 'fuel level'],
  ['سوء الاستخدام', 'خراب بکارئینان', 'misuse'],
  ['القياده المتهوره', 'شۆفێریا بێسەروبەر', 'reckless driving'],
  ['السرعه القانونيه', 'لەزاتییا یاسایی', 'legal speed limit'],
  ['السرعه المقرره', 'لەزاتییا دیارکری', 'prescribed speed limit'],
  ['تحت تاثير الكحول', 'د بن کارتێکرنا کحولێ دا', 'under the influence of alcohol'],
  ['المواد المخدره', 'ماددێن بێهۆشکەر', 'narcotics'],
  ['العده الاحتياطيه', 'کەرەستێن یەدەگ', 'spare tools'],
  ['الاطار الاحتياطي', 'تایرێ یەدەگ', 'spare tire'],
  ['جهاز التتبع', 'ئامیرێ دیفچوونێ (GPS)', 'GPS tracking device'],
  ['تبديل الزيت', 'گوهۆڕینا ڕۆنی', 'oil change'],
  ['دهن المحرك', 'ڕۆنێ مەکینێ', 'engine oil'],
  ['زيت المحرك', 'ڕۆنێ مەکینێ', 'engine oil'],
  ['رخصه قياده ساريه المفعول', 'دەستویریا شۆفێریێ یا کارا', 'a valid driver license'],
  ['رخصه قياده', 'دەستویریا شۆفێریێ', 'driver license'],
  ['تاجير المركبه للغير', 'کرێدانا ترۆمبێلێ بۆ کەسێ سێیەم', 'subleasing the vehicle to a third party'],
  ['اغراض غير مشروعه', 'مەرەمێن نەیاسایی', 'unlawful purposes'],
  ['في حال المخالفه', 'د حالەتێ سەرپێچیکرنێ دا', 'in case of violation'],
  ['في حال التاخير', 'د حالەتێ گیرۆبوونێ دا', 'in case of delay'],
  ['في حال وقوع', 'د حالەتێ رویدانا', 'in the event of'],
  ['في حال', 'د حالەتێ', 'in the event that'],
  ['طيله فتره', 'د هەمی ماوێ', 'throughout the period of'],
  ['خلال مده', 'د ماوێ', 'within a period of'],
  ['قبل انتهاء مده العقد', 'بەری بدوماهیک هاتنا ماوێ گرێبەستێ', 'before contract expiration'],
  ['بعد استرجاع المركبه', 'پشتی زڤڕاندنا ترۆمبێلێ', 'after returning the vehicle'],
  ['بعد عوده المركبه', 'پشتی زڤڕینا ترۆمبێلێ', 'after vehicle return'],
  ['عند استلام المركبه', 'ل دەمێ وەرگرتنا ترۆمبێلێ', 'upon receiving the vehicle'],
  ['عند التسليم', 'ل دەمێ ڕادەستکرنێ', 'at handover'],
  ['وقت التسليم الفعلي', 'دەمێ ڕادەستکرنا فعلی', 'actual handover time'],
  ['لا سمح الله', 'خودێ نەکەت', 'God forbid'],
  ['ان وجد', 'ئەگەر هەبیت', 'if any'],
  ['بكل الاحوال', 'د هەمی حالەتان دا', 'in all cases'],
  ['اذا لم', 'ئەگەر نە', 'if not'],
  ['شخص ثالث', 'کەسێ سێیەم', 'a third party'],
  ['السائق الاضافي', 'شۆفێرێ زێدە', 'the additional driver'],
  ['المحافظه على المركبه', 'پاراستنا ترۆمبێلێ', 'maintaining the vehicle'],
  ['ابلاغ المكتب فورا', 'ئاگەهدارکرنا نڤیسینگەهێ دەملدەست', 'notifying the office immediately'],
  ['عدم تحريك المركبه', 'نەلڤاندنا ترۆمبێلێ', 'not moving the vehicle'],
  ['سحب المركبه', 'کێشانا ترۆمبێلێ', 'repossessing the vehicle'],
  ['ارجاع المركبه', 'زڤڕاندنا ترۆمبێلێ', 'returning the vehicle'],
  ['تسليم المركبه', 'ڕادەستکرنا ترۆمبێلێ', 'delivering the vehicle'],
  ['اعاده المركبه', 'زڤڕاندنا ترۆمبێلێ', 'returning the vehicle'],
  ['التدخين داخل المركبه', 'کێشانا جگارێ د ناڤ ترۆمبێلێ دا', 'smoking inside the vehicle'],
];

const WORD_DICT: Record<string, { ku: string; en: string }> = {
  مستاجر: { ku: 'کرێگر', en: 'lessee' },
  المستاجر: { ku: 'کرێگر', en: 'the Lessee' },
  للمستاجر: { ku: 'بۆ کرێگری', en: 'to the Lessee' },
  مركبه: { ku: 'ترۆمبێل', en: 'vehicle' },
  المركبه: { ku: 'ترۆمبێل', en: 'the vehicle' },
  بالمركبه: { ku: 'ب ترۆمبێلێ', en: 'with the vehicle' },
  سياره: { ku: 'ترۆمبێل', en: 'car' },
  السياره: { ku: 'ترۆمبێل', en: 'the car' },
  مكتب: { ku: 'نڤیسینگەهـ', en: 'office' },
  المكتب: { ku: 'نڤیسینگەهـ', en: 'the office' },
  للمكتب: { ku: 'بۆ نڤیسینگەهێ', en: 'to the office' },
  عقد: { ku: 'گرێبەست', en: 'contract' },
  العقد: { ku: 'گرێبەست', en: 'the contract' },
  التعاقد: { ku: 'گرێبەستێ', en: 'signing' },
  كفيل: { ku: 'کەفیل', en: 'guarantor' },
  الكفيل: { ku: 'کەفیل', en: 'the Guarantor' },
  ضامن: { ku: 'گەرەنتی', en: 'surety' },
  ايجار: { ku: 'کرێ', en: 'rental' },
  الايجار: { ku: 'کرێیێ', en: 'the rent' },
  تامين: { ku: 'بارمتە', en: 'insurance' },
  تامينات: { ku: 'بارمتە', en: 'deposit' },
  التامينات: { ku: 'بارمتێ', en: 'the deposit' },
  مؤمنه: { ku: 'دڵنیاکری', en: 'insured' },
  غرامه: { ku: 'سزا', en: 'fine' },
  غرامات: { ku: 'سزا', en: 'fines' },
  الغرامات: { ku: 'سزایان', en: 'fines' },
  مخالفه: { ku: 'سەرپێچی', en: 'violation' },
  مخالفات: { ku: 'سەرپێچی', en: 'violations' },
  المخالفات: { ku: 'سەرپێچییان', en: 'violations' },
  ضرر: { ku: 'زیان', en: 'damage' },
  اضرار: { ku: 'زیان', en: 'damages' },
  الاضرار: { ku: 'زیانان', en: 'damages' },
  صيانه: { ku: 'چاودێری', en: 'maintenance' },
  الصيانه: { ku: 'چاودێریێ', en: 'maintenance' },
  تصليح: { ku: 'چاککرن', en: 'repair' },
  تنظيف: { ku: 'پاقژکرن', en: 'cleaning' },
  نظافه: { ku: 'پاقژی', en: 'cleanliness' },
  النظافه: { ku: 'پاقژیێ', en: 'cleanliness' },
  نظيفه: { ku: 'پاقژ', en: 'clean' },
  مغسوله: { ku: 'شووشتی', en: 'washed' },
  غسيل: { ku: 'شووشتن', en: 'washing' },
  الغسيل: { ku: 'شووشتنێ', en: 'washing' },
  وقود: { ku: 'بەنزین', en: 'fuel' },
  الوقود: { ku: 'بەنزینێ', en: 'fuel' },
  بنزين: { ku: 'بەنزین', en: 'petrol' },
  زيت: { ku: 'ڕۆن', en: 'oil' },
  محرك: { ku: 'مەکینە', en: 'engine' },
  المحرك: { ku: 'مەکینێ', en: 'the engine' },
  اطارات: { ku: 'تایر', en: 'tires' },
  الاطارات: { ku: 'تایران', en: 'tires' },
  زجاج: { ku: 'شووشە', en: 'glass' },
  الزجاج: { ku: 'شووشە', en: 'glass' },
  مفتاح: { ku: 'کلیل', en: 'key' },
  المفتاح: { ku: 'کلیلێ', en: 'the key' },
  مفاتيح: { ku: 'کلیلان', en: 'keys' },
  سنويه: { ku: 'ساڵنامە', en: 'registration card' },
  السنويه: { ku: 'ساڵناما ترۆمبێلێ', en: 'registration card' },
  سبير: { ku: 'تایرێ یەدەگ', en: 'spare tire' },
  السبير: { ku: 'تایرێ یەدەگ', en: 'the spare tire' },
  سائق: { ku: 'شۆفێر', en: 'driver' },
  السائق: { ku: 'شۆفێر', en: 'the driver' },
  قياده: { ku: 'شۆفێری', en: 'driving' },
  القياده: { ku: 'شۆفێریێ', en: 'driving' },
  سرعه: { ku: 'لەزاتی', en: 'speed' },
  السرعه: { ku: 'لەزاتیێ', en: 'speed' },
  كيلومتر: { ku: 'کیلۆمەتر', en: 'kilometer' },
  كيلومترات: { ku: 'کیلۆمەتران', en: 'kilometers' },
  عداد: { ku: 'گێج', en: 'odometer' },
  العداد: { ku: 'گێجێ', en: 'the odometer' },
  يوم: { ku: 'ڕۆژ', en: 'day' },
  ايام: { ku: 'ڕۆژان', en: 'days' },
  يوما: { ku: 'ڕۆژان', en: 'days' },
  ساعه: { ku: 'دەمژمێر', en: 'hour' },
  ساعات: { ku: 'دەمژمێران', en: 'hours' },
  مده: { ku: 'ماوە', en: 'period' },
  فتره: { ku: 'ماوە', en: 'duration' },
  تاريخ: { ku: 'مێژوو', en: 'date' },
  موعد: { ku: 'ژڤان', en: 'scheduled time' },
  دفع: { ku: 'دان', en: 'payment' },
  سداد: { ku: 'دان', en: 'settlement' },
  استرجاع: { ku: 'زڤڕاندن', en: 'return' },
  ارجاع: { ku: 'زڤڕاندن', en: 'returning' },
  تسليم: { ku: 'ڕادەستکرن', en: 'handover' },
  استلام: { ku: 'وەرگرتن', en: 'receipt' },
  عوده: { ku: 'زڤڕین', en: 'return' },
  تمديد: { ku: 'درێژکرن', en: 'extension' },
  فحص: { ku: 'پشکنین', en: 'inspection' },
  معاينه: { ku: 'پشکنین', en: 'inspection' },
  المعاينه: { ku: 'پشکنینێ', en: 'inspection' },
  ابلاغ: { ku: 'ئاگەهدارکرن', en: 'notifying' },
  تاخير: { ku: 'گیرۆبوون', en: 'delay' },
  التاخير: { ku: 'گیرۆبوونێ', en: 'delay' },
  فقدان: { ku: 'بەرزەبوون', en: 'loss' },
  ضياع: { ku: 'بەرزەبوون', en: 'loss' },
  تلف: { ku: 'تێکچوون', en: 'damage' },
  عطل: { ku: 'کێشە', en: 'fault' },
  حادث: { ku: 'رویدان', en: 'accident' },
  شرطه: { ku: 'پۆلیس', en: 'police' },
  الشرطه: { ku: 'پۆلیس', en: 'the police' },
  تقرير: { ku: 'ڕاپۆرت', en: 'report' },
  محكمه: { ku: 'دادگەهـ', en: 'court' },
  محاكم: { ku: 'دادگەهێن', en: 'courts' },
  قانون: { ku: 'یاسا', en: 'law' },
  قانونيه: { ku: 'یاسایی', en: 'legal' },
  مبلغ: { ku: 'کۆژم', en: 'amount' },
  قيمه: { ku: 'بها', en: 'value' },
  كلفه: { ku: 'تێچوو', en: 'cost' },
  تكاليف: { ku: 'تێچوویێن', en: 'costs' },
  تكلفه: { ku: 'تێچوو', en: 'cost' },
  مصاريف: { ku: 'خەرجی', en: 'expenses' },
  رسوم: { ku: 'کرێ', en: 'fees' },
  دولار: { ku: 'دۆلار', en: 'USD' },
  دينار: { ku: 'دینار', en: 'IQD' },
  يورو: { ku: 'یۆرۆ', en: 'EUR' },
  اجره: { ku: 'کرێ', en: 'fee' },
  اضافي: { ku: 'زێدە', en: 'extra' },
  اضافيه: { ku: 'زێدە', en: 'additional' },
  كامل: { ku: 'تەمام', en: 'full' },
  كامله: { ku: 'تەمام', en: 'complete' },
  كافه: { ku: 'هەمی', en: 'all' },
  جميع: { ku: 'هەمی', en: 'all' },
  كل: { ku: 'هەر', en: 'every' },
  اي: { ku: 'هەر', en: 'any' },
  بعض: { ku: 'هندەک', en: 'some' },
  نفس: { ku: 'هەمان', en: 'same' },
  مماثل: { ku: 'هەمان', en: 'similar' },
  فورا: { ku: 'دەملدەست', en: 'immediately' },
  مباشره: { ku: 'ڕاستەوخۆ', en: 'directly' },
  مسبقا: { ku: 'پێشوەخت', en: 'in advance' },
  مسبقه: { ku: 'پێشوەخت', en: 'prior' },
  موافقه: { ku: 'ڕەزامەندی', en: 'consent' },
  خطيه: { ku: 'نڤیسکی', en: 'written' },
  يمنع: { ku: 'قەدەغەیە', en: 'prohibited' },
  محظور: { ku: 'قەدەغەکری', en: 'forbidden' },
  يلتزم: { ku: 'پابەندە', en: 'must' },
  يجب: { ku: 'پێدڤیە', en: 'must' },
  يتحمل: { ku: 'بەرپرسیارە ژ', en: 'bears' },
  يدفع: { ku: 'ددەت', en: 'pays' },
  يسدد: { ku: 'ددەت', en: 'settles' },
  يسترد: { ku: 'دهێتە زڤڕاندن', en: 'refunded' },
  يحسم: { ku: 'دهێتە دەرئێخستن', en: 'deducted' },
  حسم: { ku: 'دەرئێخستن', en: 'deduction' },
  استقطاعات: { ku: 'لێبڕین', en: 'deductions' },
  يحتسب: { ku: 'دهێتە هەژمارتن', en: 'calculated' },
  بسبب: { ku: 'ژ ئەگەرێ', en: 'due to' },
  نتيجه: { ku: 'ژ ئەنجامێ', en: 'resulting from' },
  ناتج: { ku: 'دروستبووی', en: 'resulting' },
  ناتجه: { ku: 'دروستبووین', en: 'resulting' },
  داخل: { ku: 'د ناڤ', en: 'inside' },
  خارج: { ku: 'دەرڤەی', en: 'outside' },
  قبل: { ku: 'بەری', en: 'before' },
  بعد: { ku: 'پشتی', en: 'after' },
  خلال: { ku: 'د ماوێ', en: 'during' },
  طيله: { ku: 'د هەمی ماوێ', en: 'throughout' },
  حتى: { ku: 'هەتا', en: 'until' },
  الى: { ku: 'بۆ', en: 'to' },
  من: { ku: 'ژ', en: 'from' },
  في: { ku: 'د', en: 'in' },
  على: { ku: 'لسەر', en: 'on' },
  عن: { ku: 'ژ', en: 'about' },
  مع: { ku: 'دگەل', en: 'with' },
  دون: { ku: 'بێ', en: 'without' },
  بدون: { ku: 'بێ', en: 'without' },
  غير: { ku: 'نە', en: 'non' },
  عدم: { ku: 'نەبوونا', en: 'not' },
  او: { ku: 'یان', en: 'or' },
  و: { ku: 'و', en: 'and' },
  لا: { ku: 'نا', en: 'no' },
  اذا: { ku: 'ئەگەر', en: 'if' },
  عند: { ku: 'ل دەمێ', en: 'upon' },
  حيث: { ku: 'کو', en: 'where' },
  كما: { ku: 'هەروەسا', en: 'as well as' },
  فان: { ku: 'ئینجا', en: 'then' },
  ان: { ku: 'کو', en: 'that' },
  التي: { ku: 'یا کو', en: 'which' },
  الذي: { ku: 'یێ کو', en: 'which' },
  الغير: { ku: 'کەسێ سێیەم', en: 'third party' },
  الحدود: { ku: 'سنوور', en: 'borders' },
  حدود: { ku: 'سنوورێ', en: 'borders of' },
  المحافظه: { ku: 'پارێزگەهـ', en: 'governorate' },
  الاقليم: { ku: 'هەرێم', en: 'the region' },
  القطر: { ku: 'وەڵات', en: 'the country' },
  كردستان: { ku: 'کوردستان', en: 'Kurdistan' },
  العراق: { ku: 'عێراق', en: 'Iraq' },
  حجز: { ku: 'دەستبسەرداگرتن', en: 'impoundment' },
  سفر: { ku: 'سەفەر', en: 'travel' },
  السفر: { ku: 'سەفەرکرن', en: 'traveling' },
  استخدام: { ku: 'بکارئینان', en: 'using' },
  استعمال: { ku: 'بکارئینان', en: 'use' },
  تدخين: { ku: 'جگارەکێشان', en: 'smoking' },
  التدخين: { ku: 'کێشانا جگارێ', en: 'smoking' },
  سريان: { ku: 'کارابوون', en: 'validity' },
  ساريه: { ku: 'کارا', en: 'valid' },
  العمل: { ku: 'کارکرن', en: 'work' },
  الطرق: { ku: 'ڕێکان', en: 'roads' },
  حموله: { ku: 'بار', en: 'load' },
  ركاب: { ku: 'سەرنشین', en: 'passengers' },
  بضائع: { ku: 'کەلوپەل', en: 'goods' },
  ممنوعه: { ku: 'قەدەغەکری', en: 'prohibited' },
  خطره: { ku: 'مەترسیدار', en: 'hazardous' },
  سباق: { ku: 'پێشبڕکێ', en: 'racing' },
  تفحيط: { ku: 'نمایشێن خراب', en: 'drifting' },
  نقل: { ku: 'ڤەگوهاستن', en: 'transporting' },
  تغيير: { ku: 'گوهۆڕین', en: 'changing' },
  تبديل: { ku: 'گوهۆڕین', en: 'replacing' },
  فقد: { ku: 'بەرزەکرن', en: 'losing' },
  ضمان: { ku: 'گەرەنتی', en: 'guarantee' },
  توقيع: { ku: 'ئیمزا', en: 'signature' },
  بند: { ku: 'مەرج', en: 'clause' },
  بنود: { ku: 'مەرجێن', en: 'clauses' },
  شروط: { ku: 'مەرج', en: 'terms' },
  الشرط: { ku: 'مەرج', en: 'condition' },
  تعويض: { ku: 'قەرەبوو', en: 'compensation' },
  نسبه: { ku: 'ڕێژە', en: 'percentage' },
  حد: { ku: 'سنوور', en: 'limit' },
  الحد: { ku: 'سنوور', en: 'the limit' },
  اعلى: { ku: 'بلندتر', en: 'higher' },
  اقل: { ku: 'کێمتر', en: 'less' },
  اكثر: { ku: 'زێدەتر', en: 'more' },
  بين: { ku: 'د ناڤبەرا', en: 'between' },
  لغايه: { ku: 'هەتا', en: 'up to' },
};

function composeClauseTranslation(body: string, targetLang: 'ku' | 'en'): string {
  let working = toAsciiDigits(body)
    .replace(/[،]/g, ',')
    .replace(/[؛]/g, ';');

  // Sort phrases longest first
  const sortedPhrases = [...PHRASE_DICT].sort((a, b) => b[0].length - a[0].length);
  const placeholders: string[] = [];

  for (const [arPhrase, kuPhrase, enPhrase] of sortedPhrases) {
    const normPhrase = normalizeClauseCompare(arPhrase);
    const words = normPhrase.split(' ');
    // Build flexible regex matching optional tashkeel/tanween/hamza variants for each word
    const pattern = words
      .map((w) =>
        w
          .split('')
          .map((ch) => {
            if (ch === 'ا') return '[اأإآٱ][\\u064B-\\u065F\\u0670\\u0640]*';
            if (ch === 'ه') return '[هة][\\u064B-\\u065F\\u0670\\u0640]*';
            if (ch === 'ي') return '[ييىئ][\\u064B-\\u065F\\u0670\\u0640]*';
            if (ch === 'و') return '[وؤ][\\u064B-\\u065F\\u0670\\u0640]*';
            if (ch === 'ك') return '[كک][\\u064B-\\u065F\\u0670\\u0640]*';
            return `${ch}[\\u064B-\\u065F\\u0670\\u0640]*`;
          })
          .join('')
      )
      .join('\\s+');
    const regex = new RegExp(`(^|\\s|[،,;.])${pattern}(?=$|\\s|[،,;.:])`, 'g');
    const replacement = targetLang === 'ku' ? kuPhrase : enPhrase;
    working = working.replace(regex, (_full, lead) => {
      const idx = placeholders.length;
      placeholders.push(replacement);
      return `${lead}__PH${idx}__`;
    });
  }

  // Translate remaining Arabic tokens word-by-word
  const tokens = working.split(/(\s+|[.,;:!?()[\]{}«»"'\/]+)/);
  const mappedTokens = tokens.map((tok) => {
    if (!tok || /^[\s.,;:!?()[\]{}«»"'\/]+$/.test(tok)) return tok;
    if (/^__PH\d+__$/.test(tok)) {
      const idx = Number(tok.slice(4, -2));
      return placeholders[idx] ?? tok;
    }
    if (!/[\u0600-\u06FF]/.test(tok)) return tok;

    const clean = normalizeClauseCompare(tok);
    if (WORD_DICT[clean]) return WORD_DICT[clean][targetLang];

    // Try stripping single-letter Arabic prefixes (و / ب / ل / ف)
    if (clean.length > 3 && /^[وبلف]/.test(clean)) {
      const pref = clean[0];
      const stem = clean.slice(1);
      if (WORD_DICT[stem]) {
        const prefMap: Record<string, { ku: string; en: string }> = {
          و: { ku: 'و', en: 'and' },
          ب: { ku: 'ب', en: 'with' },
          ل: { ku: 'بۆ', en: 'for' },
          ف: { ku: 'ئینجا', en: 'then' },
        };
        return `${prefMap[pref][targetLang]} ${WORD_DICT[stem][targetLang]}`;
      }
    }

    // Try stripping 'ال' definite article
    if (clean.startsWith('ال') && clean.length > 3) {
      const bare = clean.slice(2);
      if (WORD_DICT[bare]) {
        return targetLang === 'en' ? `the ${WORD_DICT[bare].en}` : WORD_DICT[bare].ku;
      }
    }

    return tok;
  });

  let out = mappedTokens.join('').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
  if (targetLang === 'en' && out) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  return out;
}

export function translateTermLine(line: string, targetLang: PrintLanguage): string {
  const { prefix, body } = stripClausePrefix(line);
  if (!body) return line;

  if (targetLang === 'ar') {
    return `${prefix}${body}`;
  }

  // Already in target script -> avoid corrupting existing Kurdish or English text
  if (targetLang === 'en' && isPurelyLatin(body)) {
    return `${prefix}${body}`;
  }
  if (targetLang === 'ku' && isLikelyKurdish(body)) {
    return `${prefix}${body}`;
  }

  const knownDirect = KNOWN_CLAUSES[body]?.[targetLang];
  if (knownDirect) return `${prefix}${knownDirect}`;

  const normBody = normalizeClauseCompare(body);
  // Tier 1: Exact normalized clause library match
  for (const item of STANDARD_CLAUSE_LIBRARY) {
    if (
      normalizeClauseCompare(item.ar) === normBody ||
      normalizeClauseCompare(item.ku) === normBody ||
      normalizeClauseCompare(item.en) === normBody
    ) {
      return `${prefix}${item[targetLang]}`;
    }
  }

  // Tier 2: High-similarity fuzzy match against standard clauses
  const bodyTokens = tokenizeArabicClause(body);
  let bestScore = 0;
  let bestItem: Record<PrintLanguage, string> | null = null;
  for (const item of STANDARD_CLAUSE_LIBRARY) {
    const score = jaccardSimilarity(bodyTokens, tokenizeArabicClause(item.ar));
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }
  if (bestItem && bestScore >= 0.62) {
    return `${prefix}${bestItem[targetLang]}`;
  }

  // Tier 3: Compositional legal/rental phrase + vocabulary translator
  return `${prefix}${composeClauseTranslation(body, targetLang)}`;
}

export function findExactStandardTermTranslation(
  line: string,
  targetLang: 'ku' | 'en'
): string | null {
  const { prefix, body } = stripClausePrefix(line);
  if (!body) return line;
  if (targetLang === 'en' && isPurelyLatin(body)) return `${prefix}${body}`;
  if (targetLang === 'ku' && isLikelyKurdish(body)) return `${prefix}${body}`;

  const knownDirect = KNOWN_CLAUSES[body]?.[targetLang];
  if (knownDirect) return `${prefix}${knownDirect}`;

  const normBody = normalizeClauseCompare(body);
  for (const item of STANDARD_CLAUSE_LIBRARY) {
    if (
      normalizeClauseCompare(item.ar) === normBody ||
      normalizeClauseCompare(item.ku) === normBody ||
      normalizeClauseCompare(item.en) === normBody
    ) {
      return `${prefix}${item[targetLang]}`;
    }
  }
  return null;
}
