import type {
  AppLanguage,
  AuditLogCategory,
  BookingStatus,
  ContractStatus,
  FuelType,
  HrEntryKind,
  PaymentKind,
  PaymentMethod,
  TrafficFineStatus,
  TransmissionType,
  VehicleCategory,
  VehicleStatus,
} from '../types/rental';

export function pickText<T>(lang: AppLanguage, map: Record<AppLanguage, T>): T {
  return map[lang] ?? map.ar;
}

export const VEHICLE_STATUS_I18N: Record<AppLanguage, Record<VehicleStatus, string>> = {
  ar: {
    available: 'متاحة',
    rented: 'مؤجرة',
    booked: 'محجوزة',
    cleaning: 'تجهيز',
    maintenance: 'صيانة',
  },
  ku: {
    available: 'بەردەست',
    rented: 'ب كرێ',
    booked: 'حەجز',
    cleaning: 'شويشتن',
    maintenance: 'صيانە',
  },
  en: {
    available: 'Available',
    rented: 'Rented',
    booked: 'Booked',
    cleaning: 'Prep',
    maintenance: 'Service',
  },
};

export const VEHICLE_CATEGORY_I18N: Record<AppLanguage, Record<VehicleCategory, string>> = {
  ar: {
    compact: 'اقتصادية',
    sedan: 'سيدان',
    suv: 'دفع رباعي',
    luxury: 'VIP',
    van: 'فان',
    pickup: 'بيك أب',
  },
  ku: {
    compact: 'ئابوورى',
    sedan: 'سيدان',
    suv: 'دەبڵ ئەكسڵ',
    luxury: 'VIP',
    van: 'ڤان',
    pickup: 'پيك ئاپ',
  },
  en: {
    compact: 'Compact',
    sedan: 'Sedan',
    suv: 'SUV',
    luxury: 'VIP',
    van: 'Van',
    pickup: 'Pickup',
  },
};

export const TRANSMISSION_I18N: Record<AppLanguage, Record<TransmissionType, string>> = {
  ar: { automatic: 'أوتوماتيك', manual: 'عادي' },
  ku: { automatic: 'ئوتوماتيك', manual: 'عادى' },
  en: { automatic: 'Auto', manual: 'Manual' },
};

export const FUEL_I18N: Record<AppLanguage, Record<FuelType, string>> = {
  ar: { petrol: 'بنزين', hybrid: 'هايبرد', electric: 'كهربائي', diesel: 'ديزل' },
  ku: { petrol: 'بەنزين', hybrid: 'هايبرد', electric: 'كارەبايى', diesel: 'گاز' },
  en: { petrol: 'Petrol', hybrid: 'Hybrid', electric: 'Electric', diesel: 'Diesel' },
};

export const PAYMENT_METHOD_I18N: Record<AppLanguage, Record<PaymentMethod, string>> = {
  ar: {
    cash: 'نقدي',
    card: 'بطاقة',
    transfer: 'حوالة',
    wallet: 'محفظة',
    fib: 'FIB',
    zaincash: 'ZainCash',
    fastpay: 'FastPay',
    qcard: 'QCard',
  },
  ku: {
    cash: 'كاش',
    card: 'كارت',
    transfer: 'حەوالە',
    wallet: 'جزدان',
    fib: 'FIB',
    zaincash: 'ZainCash',
    fastpay: 'FastPay',
    qcard: 'QCard',
  },
  en: {
    cash: 'Cash',
    card: 'Card',
    transfer: 'Transfer',
    wallet: 'Wallet',
    fib: 'FIB',
    zaincash: 'ZainCash',
    fastpay: 'FastPay',
    qcard: 'QCard',
  },
};

export const PAYMENT_KIND_I18N: Record<AppLanguage, Record<PaymentKind, string>> = {
  ar: {
    rental_payment: 'دفعة إيجار',
    deposit_in: 'استلام تأمين',
    deposit_refund: 'إرجاع تأمين',
    extension_fee: 'تمديد',
    fine_deduction: 'خصم غرامة',
  },
  ku: {
    rental_payment: 'پارێ كرێيێ',
    deposit_in: 'وەرگرتنا تەئمينێ',
    deposit_refund: 'زڤڕاندنا تەئمينێ',
    extension_fee: 'درێژكرن',
    fine_deduction: 'بڕينا غەرامێ',
  },
  en: {
    rental_payment: 'Rent',
    deposit_in: 'Deposit In',
    deposit_refund: 'Refund',
    extension_fee: 'Extension',
    fine_deduction: 'Fine',
  },
};

export const EXPENSE_CATEGORY_I18N: Record<AppLanguage, Record<string, string>> = {
  ar: {
    maintenance: 'صيانة',
    oil_tires: 'زيت وإطارات',
    repair: 'تصليح',
    insurance_reg: 'تأمين وسنوية',
    wash: 'غسيل',
    office: 'مصاريف مكتب',
  },
  ku: {
    maintenance: 'صيانە',
    oil_tires: 'ڕۆن و تايەر',
    repair: 'چێكرن',
    insurance_reg: 'تەئمين و ساليانە',
    wash: 'شويشتن',
    office: 'خەرجيێن نڤێسینگەهێ',
  },
  en: {
    maintenance: 'Service',
    oil_tires: 'Oil & Tires',
    repair: 'Repair',
    insurance_reg: 'Insurance',
    wash: 'Wash',
    office: 'Office',
  },
};

export const FINE_STATUS_I18N: Record<AppLanguage, Record<TrafficFineStatus, string>> = {
  ar: {
    pending: 'قيد المتابعة',
    charged: 'على المستأجر',
    paid_by_office: 'مسددة',
    appealed: 'اعتراض',
  },
  ku: {
    pending: 'چاڤەڕێ',
    charged: 'ل سەر كرێگرى',
    paid_by_office: 'هاتە دان',
    appealed: 'نەرازيبوون',
  },
  en: {
    pending: 'Pending',
    charged: 'Charged',
    paid_by_office: 'Paid',
    appealed: 'Appealed',
  },
};

export const CONTRACT_STATUS_I18N: Record<AppLanguage, Record<ContractStatus, string>> = {
  ar: { active: 'ساري', completed: 'مكتمل', cancelled: 'ملغى' },
  ku: { active: 'چالاك', completed: 'تەمام', cancelled: 'هەلوەشاندى' },
  en: { active: 'Active', completed: 'Done', cancelled: 'Cancelled' },
};

export const BOOKING_STATUS_I18N: Record<AppLanguage, Record<BookingStatus, string>> = {
  ar: {
    pending: 'انتظار',
    confirmed: 'مؤكد',
    active: 'نشط',
    converted: 'محوّل لعقد',
    cancelled: 'ملغى',
  },
  ku: {
    pending: 'چاڤەڕێ',
    confirmed: 'پشتڕاست',
    active: 'چالاك',
    converted: 'گرێبەست',
    cancelled: 'هەلوەشاندى',
  },
  en: {
    pending: 'Pending',
    confirmed: 'Confirmed',
    active: 'Active',
    converted: 'Converted',
    cancelled: 'Cancelled',
  },
};

export const AUDIT_CATEGORY_I18N: Record<AppLanguage, Record<'ALL' | AuditLogCategory, string>> = {
  ar: {
    ALL: 'الكل',
    contract: 'العقود',
    extend: 'التمديد',
    return: 'الاسترجاع',
    booking: 'الحجوزات',
    fine: 'الغرامات',
    expense: 'المالية',
    hr: 'الموظفون',
    vehicle: 'المركبات',
    admin: 'الإدارة',
  },
  ku: {
    ALL: 'هەمى',
    contract: 'گرێبەست',
    extend: 'درێژكرن',
    return: 'ڤەگەڕاندن',
    booking: 'حەجز',
    fine: 'غەرامە',
    expense: 'دارايى',
    hr: 'كارمەند',
    vehicle: 'تورمبێل',
    admin: 'رێڤەبەرى',
  },
  en: {
    ALL: 'All',
    contract: 'Contracts',
    extend: 'Extensions',
    return: 'Returns',
    booking: 'Bookings',
    fine: 'Fines',
    expense: 'Finance',
    hr: 'HR',
    vehicle: 'Fleet',
    admin: 'Admin',
  },
};

export const HR_KIND_I18N: Record<AppLanguage, Record<HrEntryKind, string>> = {
  ar: { advance: 'سلفة', bonus: 'مكافأة', deduction: 'خصم', leave: 'إجازة' },
  ku: { advance: 'پێشەكى', bonus: 'پاداشت', deduction: 'بڕين', leave: 'مۆڵەت' },
  en: { advance: 'Advance', bonus: 'Bonus', deduction: 'Deduction', leave: 'Leave' },
};

export function getLocalizedVehicleStatus(status: VehicleStatus, lang: AppLanguage): string {
  return VEHICLE_STATUS_I18N[lang]?.[status] || VEHICLE_STATUS_I18N.ar[status] || status;
}

export function getLocalizedVehicleCategory(cat: VehicleCategory, lang: AppLanguage): string {
  return VEHICLE_CATEGORY_I18N[lang]?.[cat] || VEHICLE_CATEGORY_I18N.ar[cat] || cat;
}

export function getLocalizedPaymentMethod(m: PaymentMethod, lang: AppLanguage): string {
  return PAYMENT_METHOD_I18N[lang]?.[m] || PAYMENT_METHOD_I18N.ar[m] || m;
}

export function getLocalizedPaymentKind(k: PaymentKind, lang: AppLanguage): string {
  return PAYMENT_KIND_I18N[lang]?.[k] || PAYMENT_KIND_I18N.ar[k] || k;
}

export function getLocalizedExpenseCategory(c: string, lang: AppLanguage): string {
  return EXPENSE_CATEGORY_I18N[lang]?.[c] || EXPENSE_CATEGORY_I18N.ar[c] || c;
}

export function getLocalizedFineStatus(s: TrafficFineStatus, lang: AppLanguage): string {
  return FINE_STATUS_I18N[lang]?.[s] || FINE_STATUS_I18N.ar[s] || s;
}

export function getLocalizedContractStatus(s: ContractStatus, lang: AppLanguage): string {
  return CONTRACT_STATUS_I18N[lang]?.[s] || CONTRACT_STATUS_I18N.ar[s] || s;
}

export function getLocalizedBookingStatus(s: BookingStatus, lang: AppLanguage): string {
  return BOOKING_STATUS_I18N[lang]?.[s] || BOOKING_STATUS_I18N.ar[s] || s;
}

export function getLocalizedAuditCategory(c: 'ALL' | AuditLogCategory, lang: AppLanguage): string {
  return AUDIT_CATEGORY_I18N[lang]?.[c] || AUDIT_CATEGORY_I18N.ar[c] || c;
}

export function getLocalizedHrKind(k: HrEntryKind, lang: AppLanguage): string {
  return HR_KIND_I18N[lang]?.[k] || HR_KIND_I18N.ar[k] || k;
}

export function formatDurationLocalized(msDiff: number, lang: AppLanguage): string {
  const totalSec = Math.max(0, Math.round(Math.abs(msDiff) / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const units =
    lang === 'en'
      ? { d: 'd', h: 'h', m: 'm', s: 's', sep: ' ' }
      : lang === 'ku'
        ? { d: 'ڕۆژ', h: 'دەمژمێر', m: 'خولەک', s: 'چرکە', sep: ' و ' }
        : { d: 'يوم', h: 'ساعة', m: 'دقيقة', s: 'ثانية', sep: ' و ' };

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${units.d}`);
  if (hours > 0) parts.push(`${hours} ${units.h}`);
  if (mins > 0) parts.push(`${mins} ${units.m}`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} ${units.s}`);
  return parts.join(units.sep);
}

export function getLocalizedOfficeName(
  office: { officeNameAr?: string; officeNameKu?: string; officeNameEn?: string } | null | undefined,
  lang: AppLanguage,
  fallback = 'RTM'
): string {
  if (!office) return fallback;
  if (lang === 'en') return office.officeNameEn || office.officeNameAr || fallback;
  if (lang === 'ku') return office.officeNameKu || office.officeNameAr || fallback;
  return office.officeNameAr || office.officeNameEn || fallback;
}
