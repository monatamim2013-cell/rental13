export type Currency = '$' | '€' | '£' | 'IQD';
export type CurrencyCode = Currency;
export type VehicleStatus = 'available' | 'rented' | 'booked' | 'cleaning' | 'maintenance';
export type VehicleCategory = 'compact' | 'sedan' | 'suv' | 'luxury' | 'van' | 'pickup';
export type TransmissionType = 'automatic' | 'manual';
export type FuelType = 'petrol' | 'hybrid' | 'electric' | 'diesel';

export type ContractStatus = 'active' | 'completed' | 'cancelled';
export type RentalMode = 'days' | 'hours';
export type BookingStatus = 'active' | 'pending' | 'confirmed' | 'converted' | 'cancelled';
export type InsuranceStatus = 'pending' | 'returned' | 'transferred';
export type DepositStatus = 'none' | 'held' | 'refunded' | 'deducted';
export type MediaKind =
  | 'vehicle_front'
  | 'vehicle_back'
  | 'client_photo'
  | 'booking_photo'
  | 'vehicle_doc';
export type PrintLanguage = 'ar' | 'ku' | 'en';
export type AppLanguage = 'ar' | 'ku' | 'en';
export type ThemeMode = 'navy' | 'warm' | 'dark';
export type ActorRole = 'ADMIN' | 'EMPLOYEE';

export interface SessionActor {
  role: ActorRole;
  name: string;
  employeeId?: string;
}

export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'transfer'
  | 'wallet'
  | 'fib'
  | 'zaincash'
  | 'fastpay'
  | 'qcard';

export type PaymentKind =
  | 'rental_payment'
  | 'deposit_in'
  | 'deposit_refund'
  | 'extension_fee'
  | 'fine_deduction';

export type TrafficFineResponsibility = 'customer' | 'office_custody' | 'unknown';
export type TrafficFineStatus = 'pending' | 'charged' | 'paid_by_office' | 'appealed';
export type ExpenseCategory = string;
export type VoucherKind = 'receipt' | 'payment' | 'journal';
export type HrEntryKind = 'advance' | 'deduction' | 'bonus' | 'leave';
export type AuditLogCategory =
  | 'contract'
  | 'booking'
  | 'return'
  | 'extend'
  | 'fine'
  | 'expense'
  | 'vehicle'
  | 'admin'
  | 'hr';

export interface PrivateSecurityConfig {
  exists: boolean;
  hasAdminPin: boolean;
  adminPinHash: string;
  taxPercent: number;
  licenseActive: boolean;
  licenseExpiryDate: string;
}

export interface OfficeSettings {
  id: string;
  ownerId: string;
  officeNameAr: string;
  officeSubtitleAr?: string;
  officeAddressAr?: string;
  officeNameKu?: string;
  officeSubtitleKu?: string;
  officeAddressKu?: string;
  officeNameEn?: string;
  officeSubtitleEn?: string;
  officeAddressEn?: string;
  phones?: string;
  phone2?: string;
  city?: string;
  email?: string;
  mapUrl?: string;
  websiteUrl?: string;
  logoUrl?: string;
  logoMediaId?: string;
  officeBarcode?: string;
  officeLocationQr?: string;
  taxNumber?: string;
  currency?: Currency;
  depositHoldDays?: number;
  defaultKmLimitPerDay?: number;
  contractTerms?: string;
  contractTermsKu?: string;
  contractTermsEn?: string;
  carouselTexts?: string[];
  carouselImages?: string[];
  carouselMediaIds?: string[];
  expenseCategories?: string[];
  taxPercent?: number;
  managerName: string;
  nextContractNo: number;
  nextBookingNo: number;
  nextPaymentNo?: number;
  extraConfigJson?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Vehicle {
  id: string;
  ownerId: string;
  code?: string;
  regNo: string;
  brand: string;
  group?: string;
  color?: string;
  modelYear?: string;
  category?: VehicleCategory;
  transmission?: TransmissionType;
  fuelType?: FuelType;
  vehicleValue?: string;
  chassisNo?: string;
  registrationNo?: string;
  registrationExpiry?: string;
  insuranceExpiry?: string;
  currentKm?: string;
  nextOilChangeKm?: number;
  currentFuel?: string;
  defaultDailyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  hourlyRate?: number;
  defaultCurrency?: Currency;
  notes?: string;
  imageUrl?: string;
  showcaseImages?: string[];
  showcaseMediaIds?: string[];
  documentImages?: string[];
  frontRegMediaId?: string;
  backRegMediaId?: string;
  status: VehicleStatus;
  activeContractId?: string;
  detailsJson?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  ownerId: string;
  fullName: string;
  phone: string;
  phone2?: string;
  photoUrl?: string;
  photoMediaId?: string;
  idType?: string;
  nationalId?: string;
  idIssuePlace?: string;
  idIssueDate?: string;
  idExpiryDate?: string;
  licenseNumber?: string;
  licenseIssueDate?: string;
  licenseExpiry?: string;
  address?: string;
  nationality?: string;
  isBlacklisted: boolean;
  blacklistReason?: string;
  notes?: string;
  totalRentals: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContractSwapEntry {
  id: string;
  swappedAtDate: string;
  swappedAtTime: string;
  fromVehicleId: string;
  fromVehicleCode: string;
  fromPlateNumber: string;
  fromVehicleLabel: string;
  toVehicleId: string;
  toVehicleCode: string;
  toPlateNumber: string;
  toVehicleLabel: string;
  reason: string;
  problemNote?: string;
  odometerIn?: number;
  odometerOut?: number;
}

export interface Contract {
  id: string;
  ownerId: string;
  contractNo: number;
  status: ContractStatus;
  rentalMode: RentalMode;
  vehicleId: string;
  vehicleCode?: string;
  regNo: string;
  brand?: string;
  group?: string;
  color?: string;
  modelYear?: string;
  vehicleValue?: string;
  chassisNo?: string;
  kmOut?: string;
  kmExtra?: string;
  fuelOut?: string;
  customerId?: string;
  lesseeName: string;
  nationality?: string;
  idType?: string;
  idNo?: string;
  idIssueDate?: string;
  idExpireDate?: string;
  address?: string;
  phone?: string;
  altPhone?: string;
  licenseNo?: string;
  licenseIssueDate?: string;
  licenseExpireDate?: string;
  extraDriverName?: string;
  extraDriverLicenseNo?: string;
  extraDriverIssueDate?: string;
  extraDriverExpireDate?: string;
  guarantorName?: string;
  guarantorRelation?: string;
  guarantorPhone?: string;
  guarantorIdType?: string;
  guarantorIdNo?: string;
  guarantorAddress?: string;
  durationCount: number;
  startDateTime: string;
  endDateTime: string;
  startTime?: string;
  endTime?: string;
  currency: Currency;
  unitRate?: number;
  extraCharges?: number;
  extraChargesNote?: string;
  totalAmount: number;
  paidAmount?: number;
  remainingAmount?: number;
  insuranceAmount?: number;
  insuranceCurrency?: Currency;
  depositStatus?: DepositStatus;
  depositDeduction?: number;
  depositDueDate?: string;
  depositRefundedAt?: string;
  insuranceNote?: string;
  earlyReturnClause?: string;
  contractNotes?: string;
  carriedFromContractNo?: string;
  paymentMethod?: PaymentMethod;
  createdBy?: string;
  clientPhotoMediaId?: string;
  frontRegMediaId?: string;
  backRegMediaId?: string;
  actualReturnDateTime?: string;
  actualReturnTime?: string;
  kmIn?: string;
  fuelIn?: string;
  damageReport?: string;
  returnIssueType?: string;
  finesAmount?: string;
  receiverName?: string;
  swapHistory?: ContractSwapEntry[];
  extraJson?: string;
  returnJson?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  ownerId: string;
  bookingNo: number;
  status: BookingStatus;
  vehicleId: string;
  regNo: string;
  brand?: string;
  group?: string;
  color?: string;
  modelYear?: string;
  lesseeName: string;
  applicantName?: string;
  phone?: string;
  days: number;
  startDate: string;
  endDate: string;
  expiryDate?: string;
  currency: Currency;
  dailyRate?: number;
  totalAmount: number;
  depositAmount?: string;
  notes?: string;
  photoMediaId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InsuranceRecord {
  id: string;
  ownerId: string;
  contractId: string;
  contractNo: number;
  regNo: string;
  brand?: string;
  group?: string;
  color?: string;
  modelYear?: string;
  lesseeName: string;
  phone?: string;
  altPhone?: string;
  exitDate?: string;
  returnDate: string;
  reviewDate: string;
  depositAmount: number;
  depositCurrency: Currency;
  status: InsuranceStatus;
  receiverName?: string;
  deductionNotes?: string;
  returnedAmount?: number;
  transferredToContractNo?: number;
  deliveredAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrafficFine {
  id: string;
  ownerId: string;
  fineNo: string;
  vehicleId: string;
  vehicleCode: string;
  plateNumber: string;
  vehicleLabel: string;
  violationDate: string;
  violationTime: string;
  amount: number;
  currency: Currency;
  location: string;
  reason: string;
  matchedContractId: string;
  matchedContractNo?: number;
  matchedCustomerId: string;
  matchedCustomerName: string;
  matchedCustomerPhone: string;
  responsibility: TrafficFineResponsibility;
  status: TrafficFineStatus;
  deductedFromDeposit: number;
  notes: string;
  recordedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FineLookupResult {
  status: 'matched_contract' | 'office_custody';
  fineMs: number;
  matchedContract: Contract | null;
  custodyVia?: 'initial' | 'swap_in';
  custodySwappedOutAt?: string;
  nearestBefore: {
    contract: Contract;
    diffMs: number;
    diffText: string;
  } | null;
  nearestAfter: {
    contract: Contract;
    diffMs: number;
    diffText: string;
  } | null;
}

export interface Payment {
  id: string;
  ownerId: string;
  receiptNo: number;
  contractId: string;
  contractNo: number;
  customerName: string;
  kind: PaymentKind;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  paymentDate: string;
  note: string;
  recordedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  ownerId: string;
  vehicleId: string;
  vehicleCode: string;
  vehicleLabel: string;
  category: ExpenseCategory;
  title: string;
  vendor: string;
  amount: number;
  currency: Currency;
  odometer: number;
  expenseDate: string;
  note: string;
  recordedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmployeeAccount {
  id: string;
  ownerId: string;
  name: string;
  pinHash?: string;
  salary: number;
  salaryCurrency?: Currency;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HrEntry {
  id: string;
  ownerId: string;
  employeeId: string;
  employeeName: string;
  kind: HrEntryKind;
  amount: number;
  currency: Currency;
  entryDate: string;
  note: string;
  recordedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VoucherRecord {
  id: string;
  ownerId: string;
  voucherNo: string;
  kind: VoucherKind;
  amount: number;
  currency: Currency;
  partyName: string;
  description: string;
  method: PaymentMethod;
  voucherDate: string;
  recordedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  ownerId: string;
  action: string;
  category: AuditLogCategory;
  actorName: string;
  actorRole: ActorRole;
  target: string;
  details: string;
  timestampDisplay: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicVehicleSummary {
  id: string;
  code: string;
  plateNumber: string;
  make: string;
  model: string;
  year: string;
  color?: string;
  category: VehicleCategory;
  transmission: TransmissionType;
  fuelType: FuelType;
  dailyRate: number;
  weeklyRate: number;
  monthlyRate: number;
  hourlyRate: number;
  currency: Currency;
  status: VehicleStatus;
  imageUrl?: string;
  showcaseImages: string[];
  notes?: string;
}

export interface PublicOfficeState {
  officeId: string;
  officeNameAr: string;
  officeNameKu?: string;
  officeNameEn?: string;
  city?: string;
  address?: string;
  kurdishAddress?: string;
  englishAddress?: string;
  phones?: string;
  whatsapp?: string;
  email?: string;
  mapUrl?: string;
  websiteUrl?: string;
  logoUrl?: string;
  currency: Currency;
  carouselTexts: string[];
  carouselImages: string[];
  vehicles: PublicVehicleSummary[];
  totalFleetCount: number;
  availableCount: number;
  isSetup?: boolean;
  isExpired?: boolean;
  isActivated?: boolean;
  expiryMessage?: string;
}

export const NATIONALITIES = [
  'عراقي',
  'سوري',
  'أردني',
  'مصري',
  'لبناني',
  'تركي',
  'إيراني',
  'سعودي',
  'إماراتي',
  'قطري',
  'كويتي',
  'بحريني',
  'عُماني',
  'سويدي',
  'نرويجي',
  'هولندي',
  'دنماركي',
  'بولندي',
  'فرنسي',
  'إيطالي',
  'ألماني',
  'بريطاني',
  'أمريكي',
  'كندي',
  'أسترالي',
];

export const ID_TYPES = [
  'جواز سفر',
  'بطاقة وطنية',
  'إقامة أوربية',
  'رخصة قيادة',
];

export const CURRENCIES: { value: Currency; label: string }[] = [
  { value: '$', label: '$' },
  { value: 'IQD', label: 'IQD' },
  { value: '€', label: '€' },
  { value: '£', label: '£' },
];
