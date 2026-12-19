import {
  collection,
  deleteDoc,
  doc,
  type DocumentSnapshot,
  getDoc,
  getDocs,
  limit,
  query,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, isOfflineNetworkError, OperationType } from './firebase';
import {
  getCachedMediaOffline,
  putCachedMediaOffline,
  registerOutboxExecutor,
  type OutboxOperation,
  type SyncExecutionResult,
} from './offlineSyncEngine';
import { addDaysISO, getTodayISO } from './dateUtils';
import { generateSafeId, hashPin } from './crypto';
import {
  INITIAL_TRIAL_DAYS,
  checkLicenseEffective,
  cleanIsoDate,
  getIsoDateDaysFromNow,
  isSystemDeveloperEmail,
  type LicenseVerificationResult,
} from './licensing';
import {
  extractDatePart,
  extractTimePart,
  getVehicleDisplayTitle,
  MAX_SHOWCASE_IMAGES,
  normalizeTimeHms,
  nowTimeHms,
  todayIsoDate,
} from './rentalUtils';
import type {
  ActorRole,
  AuditLogCategory,
  AuditLogRecord,
  Booking,
  Contract,
  ContractSwapEntry,
  Currency,
  Customer,
  DepositStatus,
  EmployeeAccount,
  Expense,
  HrEntry,
  HrEntryKind,
  InsuranceRecord,
  MediaKind,
  OfficeSettings,
  Payment,
  PaymentKind,
  PaymentMethod,
  PrivateSecurityConfig,
  PublicOfficeState,
  PublicVehicleSummary,
  SessionActor,
  TrafficFine,
  TrafficFineStatus,
  Vehicle,
  VehicleStatus,
  VoucherKind,
  VoucherRecord,
} from '../types/rental';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

function clampStr(val: unknown, maxLen: number): string {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

function clampOptStr(val: unknown, maxLen: number, omitEmpty = false): string | undefined {
  if (val === undefined || val === null) return undefined;
  const s = clampStr(val, maxLen);
  if (omitEmpty && s === '') return undefined;
  return s;
}

function toFiniteNonNeg(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function normalizeCurrency(val: unknown): Currency {
  if (val === '$' || val === '€' || val === '£' || val === 'IQD') return val;
  return '$';
}

function safeParseJsonObject(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'string' || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // ignore malformed json
  }
  return {};
}

function toEpochMs(ts: unknown): number {
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

async function fetchAllOwnedDocs(
  collectionName: string,
  uid: string,
  pageSize = 300,
  maxPages = 15
): Promise<QueryDocumentSnapshot[]> {
  const docs: QueryDocumentSnapshot[] = [];
  let lastDoc: QueryDocumentSnapshot | null = null;
  for (let page = 0; page < maxPages; page++) {
    const constraints: QueryConstraint[] = [where('ownerId', '==', uid)];
    if (lastDoc) constraints.push(startAfter(lastDoc));
    constraints.push(limit(pageSize));
    const snap = await getDocs(
      query(collection(db, 'workspaces', uid, collectionName), ...constraints)
    );
    if (snap.empty) break;
    docs.push(...snap.docs);
    if (snap.docs.length < pageSize) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
  return docs;
}

function prepareNextPaymentNoUpdate(
  settingsSnap: DocumentSnapshot | null,
  fallbackStartNo: number | undefined,
  allocateCount: number
): { startNo: number; nextExtraConfigJson?: string } {
  const raw = settingsSnap?.exists() ? (settingsSnap.data() as Record<string, unknown>) : null;
  const extra = safeParseJsonObject(raw?.extraConfigJson);
  const currentDbNo = Number(extra.nextPaymentNo);
  const startNo =
    Number.isFinite(currentDbNo) && currentDbNo >= 1
      ? Math.floor(currentDbNo)
      : Math.max(1, Math.floor(Number(fallbackStartNo ?? 3001)));

  if (allocateCount <= 0 || !settingsSnap?.exists()) {
    return { startNo };
  }

  const updatedExtra = {
    ...extra,
    nextPaymentNo: startNo + allocateCount,
  };
  const nextExtraConfigJson = JSON.stringify(updatedExtra);
  if (nextExtraConfigJson.length > 24900) {
    return { startNo };
  }
  return { startNo, nextExtraConfigJson };
}

function buildPaymentDocPayload(
  uid: string,
  data: {
    receiptNo: number;
    contractId: string;
    contractNo: number;
    customerName: string;
    kind: PaymentKind;
    amount: number;
    currency: Currency;
    method: PaymentMethod;
    paymentDate: string;
    note?: string;
    recordedBy?: string;
  }
) {
  return stripUndefined({
    ownerId: uid,
    receiptNo: Math.max(1, Math.floor(Number(data.receiptNo || 1))),
    contractId: clampStr(data.contractId, 128),
    contractNo: Math.max(0, Math.floor(Number(data.contractNo || 0))),
    customerName: clampOptStr(data.customerName, 120, true),
    kind: data.kind,
    amount: toFiniteNonNeg(data.amount),
    currency: normalizeCurrency(data.currency),
    method: clampStr(data.method, 30) || 'cash',
    paymentDate: clampStr(data.paymentDate, 30) || todayIsoDate(),
    note: clampOptStr(data.note, 300, true),
    recordedBy: clampOptStr(data.recordedBy, 80, true),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

const CONTRACT_REQUIRED_KEYS = [
  'ownerId', 'contractNo', 'status', 'rentalMode', 'vehicleId',
  'regNo', 'lesseeName', 'durationCount', 'startDateTime',
  'endDateTime', 'currency', 'totalAmount', 'createdAt', 'updatedAt',
] as const;

const CONTRACT_ALLOWED_KEYS = new Set([
  'ownerId', 'contractNo', 'status', 'rentalMode', 'vehicleId',
  'regNo', 'brand', 'lesseeName', 'phone', 'durationCount',
  'startDateTime', 'endDateTime', 'currency', 'unitRate',
  'totalAmount', 'paidAmount', 'remainingAmount',
  'insuranceAmount', 'insuranceCurrency', 'extraJson',
  'returnJson', 'createdAt', 'updatedAt',
]);

const CONTRACT_STRING_LIMITS: Record<string, number> = {
  regNo: 60,
  brand: 80,
  lesseeName: 120,
  phone: 50,
  startDateTime: 60,
  endDateTime: 60,
  extraJson: 20000,
  returnJson: 4000,
};

function validateContractPayloadBeforeWrite(payload: Record<string, unknown>): void {
  for (const reqKey of CONTRACT_REQUIRED_KEYS) {
    if (!(reqKey in payload) || payload[reqKey] === undefined || payload[reqKey] === null) {
      throw new Error(`حقل العقد المطلوب مفقود: ${reqKey}`);
    }
  }
  for (const key of Object.keys(payload)) {
    if (!CONTRACT_ALLOWED_KEYS.has(key)) {
      throw new Error(`حقل غير معرف في العقد: ${key}`);
    }
  }
  if (!SAFE_ID_REGEX.test(String(payload.ownerId || ''))) {
    throw new Error('معرّف المكتب غير صالح لإنشاء العقد');
  }
  if (!SAFE_ID_REGEX.test(String(payload.vehicleId || ''))) {
    throw new Error('معرّف المركبة المختارة غير صالح');
  }
  if (payload.status !== 'active') {
    throw new Error('حالة العقد الأولية غير صالحة');
  }
  if (payload.rentalMode !== 'days' && payload.rentalMode !== 'hours') {
    throw new Error('نوع مدة الإيجار غير صالح');
  }
  if (!String(payload.regNo || '').trim()) {
    throw new Error('رقم لوحة المركبة مطلوب');
  }
  if (!String(payload.lesseeName || '').trim()) {
    throw new Error('اسم المستأجر مطلوب');
  }
  if (Number(payload.contractNo) < 1) {
    throw new Error('رقم العقد التسلسلي غير صالح');
  }
  for (const [strKey, maxLen] of Object.entries(CONTRACT_STRING_LIMITS)) {
    if (strKey in payload) {
      const val = payload[strKey];
      if (typeof val !== 'string' || val.length > maxLen) {
        throw new Error(`نص غير صالح أو يتجاوز الطول المسموح للحقل: ${strKey}`);
      }
    }
  }
}

export function formatFirestoreActionError(err: unknown, fallback: string): string {
  console.error(fallback, err);
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string; path?: string; operationType?: string };
      if (parsed && parsed.error) {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return `${fallback}: صلاحيات غير كافية (${parsed.operationType || ''} ${parsed.path || ''})`;
        }
        if (parsed.error.toLowerCase().includes('quota')) {
          return `${fallback}: تم تجاوز الحد اليومي المجاني لقاعدة البيانات`;
        }
        return `${fallback}: ${parsed.error}`;
      }
    } catch {
      if (err.message) {
        return `${fallback}: ${err.message}`;
      }
    }
  }
  return fallback;
}

export const ACTIVE_OFFICE_STORAGE_KEY = 'rtm_active_office_id';

export function getOfficeShareUrl(uid: string): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/?office=${encodeURIComponent(uid)}`;
}

export function readOfficeIdFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sp = new URLSearchParams(window.location.search);
    const val = (sp.get('office') || '').trim();
    return SAFE_ID_REGEX.test(val) ? val : '';
  } catch {
    return '';
  }
}

export function getSavedActiveOfficeId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const val = (localStorage.getItem(ACTIVE_OFFICE_STORAGE_KEY) || '').trim();
    return SAFE_ID_REGEX.test(val) ? val : '';
  } catch {
    return '';
  }
}

export function saveActiveOfficeId(officeId: string): void {
  if (typeof window === 'undefined' || !SAFE_ID_REGEX.test(officeId)) return;
  try {
    localStorage.setItem(ACTIVE_OFFICE_STORAGE_KEY, officeId);
  } catch {
    // ignore
  }
}

export function clearSavedActiveOfficeId(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ACTIVE_OFFICE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function syncOfficeUrlParam(officeId: string): void {
  if (typeof window === 'undefined' || !SAFE_ID_REGEX.test(officeId)) return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('office') !== officeId) {
      url.searchParams.set('office', officeId);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // ignore
  }
}

export function clearOfficeUrlParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('office')) {
      url.searchParams.delete('office');
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', next || '/');
    }
  } catch {
    // ignore
  }
}

export function resetActiveOfficeSelection(): void {
  clearSavedActiveOfficeId();
  clearOfficeUrlParam();
}

// ==================== Public Showcase & Public Media ====================

const MAX_MEDIA_CACHE_ENTRIES = 400;
const mediaDataUrlCache = new Map<string, string>();
const inFlightMediaReads = new Map<string, Promise<string>>();

function getCachedMediaDataUrl(cacheKey: string): string | undefined {
  const hit = mediaDataUrlCache.get(cacheKey);
  if (hit !== undefined) {
    mediaDataUrlCache.delete(cacheKey);
    mediaDataUrlCache.set(cacheKey, hit);
  }
  return hit;
}

function setCachedMediaDataUrl(cacheKey: string, dataUrl: string): void {
  if (!dataUrl) return;
  if (mediaDataUrlCache.has(cacheKey)) {
    mediaDataUrlCache.delete(cacheKey);
  } else if (mediaDataUrlCache.size >= MAX_MEDIA_CACHE_ENTRIES) {
    const oldestKey = mediaDataUrlCache.keys().next().value;
    if (oldestKey !== undefined) {
      mediaDataUrlCache.delete(oldestKey);
    }
  }
  mediaDataUrlCache.set(cacheKey, dataUrl);
}

export async function savePublicMediaItem(
  uid: string,
  kind: 'logo' | 'carousel' | 'vehicle_showcase',
  dataUrl: string
): Promise<string> {
  const mediaId = generateSafeId('pubm');
  const path = `publicShowcases/${uid}/publicMedia/${mediaId}`;
  const clamped = clampStr(dataUrl, 395000);
  try {
    await setDoc(doc(db, 'publicShowcases', uid, 'publicMedia', mediaId), {
      ownerId: uid,
      dataUrl: clamped,
      kind,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setCachedMediaDataUrl(`pub:${uid}:${mediaId}`, clamped);
    return mediaId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicMediaDataUrl(uid: string, mediaId?: string): Promise<string> {
  if (!uid || !mediaId || !SAFE_ID_REGEX.test(mediaId)) return '';
  const cacheKey = `pub:${uid}:${mediaId}`;
  const cached = getCachedMediaDataUrl(cacheKey);
  if (cached !== undefined) return cached;

  const existing = inFlightMediaReads.get(cacheKey);
  if (existing) return existing;

  const req = (async () => {
    try {
      const snap = await getDoc(doc(db, 'publicShowcases', uid, 'publicMedia', mediaId));
      if (!snap.exists()) return '';
      const dataUrl = String(snap.data().dataUrl || '');
      setCachedMediaDataUrl(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      return '';
    } finally {
      inFlightMediaReads.delete(cacheKey);
    }
  })();

  inFlightMediaReads.set(cacheKey, req);
  return req;
}

export async function syncPublicShowcase(
  uid: string,
  settings: OfficeSettings,
  vehicles: Vehicle[]
): Promise<void> {
  const path = `publicShowcases/${uid}`;
  try {
    const availableVehicles: PublicVehicleSummary[] = vehicles
      .filter((v) => v.status === 'available' || v.status === 'booked')
      .map((v) => ({
        id: v.id,
        code: v.code || v.regNo,
        plateNumber: v.regNo,
        make: v.brand,
        model: v.group || '',
        year: v.modelYear || '',
        color: v.color || undefined,
        category: v.category || 'sedan',
        transmission: v.transmission || 'automatic',
        fuelType: v.fuelType || 'petrol',
        dailyRate: Number(v.defaultDailyRate || 0),
        weeklyRate: Number(v.weeklyRate || 0),
        monthlyRate: Number(v.monthlyRate || 0),
        hourlyRate: Number(v.hourlyRate || 0),
        currency: v.defaultCurrency || settings.currency || '$',
        status: v.status,
        imageUrl: v.imageUrl && !v.imageUrl.startsWith('data:') ? v.imageUrl : undefined,
        showcaseImages: (v.showcaseMediaIds || []).slice(0, MAX_SHOWCASE_IMAGES),
        notes: clampOptStr(v.notes, 200, true),
      }));

    const showcasePayload = JSON.stringify({
      whatsapp: clampOptStr(settings.phone2, 40, true),
      carouselTexts: (settings.carouselTexts || []).slice(0, 8),
      carouselMediaIds: (settings.carouselMediaIds || []).slice(0, 8),
      vehicles: availableVehicles.slice(0, 80),
    }).slice(0, 44500);

    const ref = doc(db, 'publicShowcases', uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const updatePayload = stripUndefined({
        officeNameAr: clampStr(settings.officeNameAr || 'rTm لتأجير السيارات', 120),
        officeNameKu: clampOptStr(settings.officeNameKu, 120, false),
        officeNameEn: clampOptStr(settings.officeNameEn, 120, false),
        city: clampOptStr(settings.city, 80, false),
        address: clampOptStr(settings.officeAddressAr, 250, false),
        kurdishAddress: clampOptStr(settings.officeAddressKu, 250, false),
        englishAddress: clampOptStr(settings.officeAddressEn, 250, false),
        phones: clampOptStr(settings.phones, 120, false),
        email: clampOptStr(settings.email, 160, false),
        mapUrl: clampOptStr(settings.mapUrl, 800, false),
        websiteUrl: clampOptStr(settings.websiteUrl || getOfficeShareUrl(uid), 800, false),
        logoMediaId: clampOptStr(settings.logoMediaId, 128, false),
        currency: normalizeCurrency(settings.currency),
        totalFleetCount: vehicles.length,
        availableCount: vehicles.filter((v) => v.status === 'available').length,
        showcaseJson: showcasePayload,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload = stripUndefined({
        ownerId: uid,
        officeNameAr: clampStr(settings.officeNameAr || 'rTm لتأجير السيارات', 120),
        officeNameKu: clampOptStr(settings.officeNameKu, 120, true),
        officeNameEn: clampOptStr(settings.officeNameEn, 120, true),
        city: clampOptStr(settings.city, 80, true),
        address: clampOptStr(settings.officeAddressAr, 250, true),
        kurdishAddress: clampOptStr(settings.officeAddressKu, 250, true),
        englishAddress: clampOptStr(settings.officeAddressEn, 250, true),
        phones: clampOptStr(settings.phones, 120, true),
        email: clampOptStr(settings.email, 160, true),
        mapUrl: clampOptStr(settings.mapUrl, 800, true),
        websiteUrl: clampOptStr(settings.websiteUrl || getOfficeShareUrl(uid), 800, true),
        logoMediaId: clampOptStr(settings.logoMediaId, 128, true),
        currency: normalizeCurrency(settings.currency),
        totalFleetCount: vehicles.length,
        availableCount: vehicles.filter((v) => v.status === 'available').length,
        showcaseJson: showcasePayload,
        isSetup: true,
        isExpired: false,
        isActivated: true,
        expiryMessage: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(ref, createPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicShowcase(officeId: string): Promise<PublicOfficeState | null> {
  if (!officeId || !SAFE_ID_REGEX.test(officeId)) return null;
  const path = `publicShowcases/${officeId}`;
  try {
    const snap = await getDoc(doc(db, 'publicShowcases', officeId));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    const parsed = safeParseJsonObject(d.showcaseJson);
    const logoMediaId = clampStr(d.logoMediaId, 128);
    const carouselMediaIds = Array.isArray(parsed.carouselMediaIds)
      ? parsed.carouselMediaIds.map((x) => String(x || '')).filter(Boolean)
      : [];

    const [logoUrl, carouselImages] = await Promise.all([
      logoMediaId ? fetchPublicMediaDataUrl(officeId, logoMediaId) : Promise.resolve(''),
      Promise.all(carouselMediaIds.map((id) => fetchPublicMediaDataUrl(officeId, id))).then((l) =>
        l.filter(Boolean)
      ),
    ]);

    const rawVehicles = Array.isArray(parsed.vehicles)
      ? (parsed.vehicles as PublicVehicleSummary[])
      : [];
    const vehicles: PublicVehicleSummary[] = await Promise.all(
      rawVehicles.map(async (v) => {
        const imgs = await Promise.all(
          (v.showcaseImages || []).map((id) =>
            SAFE_ID_REGEX.test(id) ? fetchPublicMediaDataUrl(officeId, id) : Promise.resolve(id)
          )
        ).then((arr) => arr.filter(Boolean));
        return {
          ...v,
          showcaseImages: imgs,
          imageUrl: imgs[0] || v.imageUrl,
        };
      })
    );

    const isSetup = d.isSetup === undefined ? true : Boolean(d.isSetup);
    const isExpired =
      d.isExpired !== undefined ? Boolean(d.isExpired) : Boolean(parsed.licenseInvalid);
    const isActivated = d.isActivated !== undefined ? Boolean(d.isActivated) : !isExpired;
    const expiryMessage = clampOptStr(d.expiryMessage, 500, true);

    return {
      officeId,
      officeNameAr: clampStr(d.officeNameAr, 120) || 'rTm لتأجير السيارات',
      officeNameKu: clampOptStr(d.officeNameKu, 120, true),
      officeNameEn: clampOptStr(d.officeNameEn, 120, true),
      city: clampOptStr(d.city, 80, true),
      address: clampOptStr(d.address, 250, true),
      kurdishAddress: clampOptStr(d.kurdishAddress, 250, true),
      englishAddress: clampOptStr(d.englishAddress, 250, true),
      phones: clampOptStr(d.phones, 120, true),
      whatsapp: clampOptStr(parsed.whatsapp, 40, true),
      email: clampOptStr(d.email, 160, true),
      mapUrl: clampOptStr(d.mapUrl, 800, true),
      websiteUrl: clampOptStr(d.websiteUrl, 800, true) || getOfficeShareUrl(officeId),
      logoUrl: logoUrl || undefined,
      currency: normalizeCurrency(d.currency),
      carouselTexts: Array.isArray(parsed.carouselTexts)
        ? parsed.carouselTexts.map((x) => String(x || '')).filter(Boolean)
        : [],
      carouselImages,
      vehicles,
      totalFleetCount: Number(d.totalFleetCount || vehicles.length),
      availableCount: Number(
        d.availableCount || vehicles.filter((v) => v.status === 'available').length
      ),
      isSetup,
      isExpired,
      isActivated,
      expiryMessage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ==================== Workspace & Office Settings ====================

async function parseOfficeSettingsSnapshot(
  uid: string,
  settingsSnapId: string,
  raw: Record<string, unknown>
): Promise<OfficeSettings> {
  const extra = safeParseJsonObject(raw.extraConfigJson);
  const logoMediaId = clampStr(extra.logoMediaId, 128);
  const carouselMediaIds = Array.isArray(extra.carouselMediaIds)
    ? extra.carouselMediaIds.map((x) => String(x || '')).filter(Boolean)
    : [];

  const [logoUrl, carouselImages] = await Promise.all([
    logoMediaId ? fetchPublicMediaDataUrl(uid, logoMediaId) : Promise.resolve(''),
    Promise.all(carouselMediaIds.map((id) => fetchPublicMediaDataUrl(uid, id))).then((l) =>
      l.filter(Boolean)
    ),
  ]);

  return {
    id: settingsSnapId,
    ownerId: uid,
    officeNameAr: clampStr(raw.officeNameAr, 120) || 'rTm لتأجير السيارات',
    officeSubtitleAr: clampOptStr(raw.officeSubtitleAr, 120, true),
    officeAddressAr: clampOptStr(raw.officeAddressAr, 200, true),
    officeNameKu: clampOptStr(raw.officeNameKu, 120, true),
    officeSubtitleKu: clampOptStr(raw.officeSubtitleKu, 120, true),
    officeAddressKu: clampOptStr(raw.officeAddressKu, 200, true),
    officeNameEn: clampOptStr(raw.officeNameEn, 120, true),
    officeSubtitleEn: clampOptStr(raw.officeSubtitleEn, 120, true),
    officeAddressEn: clampOptStr(raw.officeAddressEn, 200, true),
    phones: clampOptStr(raw.phones, 120, true),
    managerName: clampStr(raw.managerName, 120) || 'المدير العام',
    nextContractNo: Number(raw.nextContractNo || 1),
    nextBookingNo: Number(raw.nextBookingNo || 1),
    phone2: clampOptStr(extra.phone2, 40, true),
    city: clampOptStr(extra.city, 80, true),
    email: clampOptStr(extra.email, 160, true),
    mapUrl: clampOptStr(extra.mapUrl, 800, true),
    websiteUrl: clampOptStr(extra.websiteUrl, 800, true) || getOfficeShareUrl(uid),
    logoMediaId: logoMediaId || undefined,
    logoUrl: logoUrl || undefined,
    officeBarcode: clampOptStr(extra.officeBarcode, 800, true) || getOfficeShareUrl(uid),
    taxNumber: clampOptStr(extra.taxNumber, 60, true),
    currency: normalizeCurrency(extra.currency),
    depositHoldDays: Number(extra.depositHoldDays ?? 20),
    defaultKmLimitPerDay: Number(extra.defaultKmLimitPerDay ?? 250),
    contractTerms: clampOptStr(extra.contractTerms, 3000, true),
    contractTermsKu: clampOptStr(extra.contractTermsKu, 3000, true),
    contractTermsEn: clampOptStr(extra.contractTermsEn, 3000, true),
    carouselTexts: Array.isArray(extra.carouselTexts)
      ? extra.carouselTexts.map((x) => String(x || ''))
      : [],
    carouselMediaIds,
    carouselImages,
    expenseCategories: Array.isArray(extra.expenseCategories)
      ? extra.expenseCategories.map((x) => String(x || ''))
      : ['maintenance', 'oil_tires', 'repair', 'insurance_reg', 'wash', 'office'],
    nextPaymentNo: Number(extra.nextPaymentNo ?? 3001),
    taxPercent: Number(extra.taxPercent ?? 0),
  };
}

export async function fetchExistingWorkspaceOffice(uid: string): Promise<OfficeSettings | null> {
  if (!uid || !SAFE_ID_REGEX.test(uid)) return null;
  const settingsPath = `workspaces/${uid}/settings/office`;
  try {
    const settingsSnap = await getDoc(doc(db, 'workspaces', uid, 'settings', 'office'));
    if (!settingsSnap.exists()) return null;
    return await parseOfficeSettingsSnapshot(
      uid,
      settingsSnap.id,
      settingsSnap.data() as Record<string, unknown>
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }
}

export async function setupOfficeWorkspace(
  uid: string,
  input: {
    officeNameAr: string;
    officeAddressAr?: string;
    phone1?: string;
    phone2?: string;
    whatsapp?: string;
    email?: string;
    currency?: Currency;
    managerName?: string;
    adminPassword: string;
  }
): Promise<OfficeSettings> {
  const wsPath = `workspaces/${uid}`;
  const cleanName = clampStr(input.officeNameAr, 120);
  const cleanPass = String(input.adminPassword || '').trim();
  if (!cleanName || cleanPass.length < 4) {
    throw new Error('يرجى إدخال اسم المكتب وكلمة مرور المدير (4 أحرف أو أرقام على الأقل).');
  }

  try {
    const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');
    const existingSnap = await getDoc(settingsRef);
    if (existingSnap.exists()) {
      throw new Error('يوجد مكتب مهيّأ مسبقاً لهذا الحساب. لا يمكن إعادة التهيئة.');
    }

    const wsRef = doc(db, 'workspaces', uid);
    await setDoc(wsRef, {
      ownerId: uid,
      name: cleanName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const phonesList = [input.phone1, input.phone2]
      .map((p) => clampStr(p, 35))
      .filter(Boolean);
    const combinedPhones = phonesList.join(' / ');
    const chosenCurrency = normalizeCurrency(input.currency);
    const trialExpiryDate = getIsoDateDaysFromNow(INITIAL_TRIAL_DAYS);

    const defaults: OfficeSettings = {
      id: 'office',
      ownerId: uid,
      officeNameAr: cleanName,
      officeSubtitleAr: 'تأجير السيارات الحديثة',
      officeAddressAr: clampOptStr(input.officeAddressAr, 200, true),
      officeNameKu: cleanName,
      officeSubtitleKu: 'كرێكرنا تورمبێلێن نوى',
      officeAddressKu: clampOptStr(input.officeAddressAr, 200, true),
      officeNameEn: cleanName,
      officeSubtitleEn: 'Modern Fleet Services',
      officeAddressEn: clampOptStr(input.officeAddressAr, 200, true),
      phones: combinedPhones || undefined,
      phone2: clampOptStr(input.whatsapp || input.phone1, 40, true),
      email: clampOptStr(input.email, 160, true),
      websiteUrl: getOfficeShareUrl(uid),
      officeBarcode: getOfficeShareUrl(uid),
      managerName: clampStr(input.managerName || 'المدير العام', 120) || 'المدير العام',
      nextContractNo: 1,
      nextBookingNo: 1,
      nextPaymentNo: 3001,
      currency: chosenCurrency,
      depositHoldDays: 20,
      defaultKmLimitPerDay: 250,
      taxPercent: 0,
      expenseCategories: ['maintenance', 'oil_tires', 'repair', 'insurance_reg', 'wash', 'office'],
      carouselTexts: [`أهلاً بكم في ${cleanName} — أحدث السيارات بأسعار تنافسية`],
    };

    const extraConfigJson = JSON.stringify(
      stripUndefined({
        phone2: defaults.phone2,
        email: defaults.email,
        websiteUrl: defaults.websiteUrl,
        officeBarcode: defaults.officeBarcode,
        currency: defaults.currency,
        depositHoldDays: defaults.depositHoldDays,
        defaultKmLimitPerDay: defaults.defaultKmLimitPerDay,
        nextPaymentNo: defaults.nextPaymentNo,
        expenseCategories: defaults.expenseCategories,
        carouselTexts: defaults.carouselTexts,
      })
    );

    const adminPinHash = await hashPin(cleanPass);
    const securityRef = doc(db, 'workspaces', uid, 'private', 'security');

    await Promise.all([
      setDoc(
        settingsRef,
        stripUndefined({
          ownerId: uid,
          officeNameAr: defaults.officeNameAr,
          officeSubtitleAr: defaults.officeSubtitleAr,
          officeAddressAr: defaults.officeAddressAr,
          officeNameKu: defaults.officeNameKu,
          officeSubtitleKu: defaults.officeSubtitleKu,
          officeAddressKu: defaults.officeAddressKu,
          officeNameEn: defaults.officeNameEn,
          officeSubtitleEn: defaults.officeSubtitleEn,
          officeAddressEn: defaults.officeAddressEn,
          phones: defaults.phones,
          managerName: defaults.managerName,
          nextContractNo: defaults.nextContractNo,
          nextBookingNo: defaults.nextBookingNo,
          extraConfigJson,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      ),
      setDoc(securityRef, {
        ownerId: uid,
        adminPinHash,
        taxPercent: 0,
        licenseActive: true,
        licenseExpiryDate: trialExpiryDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    ]);

    saveActiveOfficeId(uid);
    syncOfficeUrlParam(uid);
    await syncPublicShowcase(uid, defaults, []);

    return defaults;
  } catch (error) {
    if (error instanceof Error && error.message.includes('يوجد مكتب مهيّأ')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, wsPath);
  }
}

export async function updateOfficeSettings(
  uid: string,
  updates: Partial<Omit<OfficeSettings, 'id' | 'ownerId'>>,
  currentSettings?: OfficeSettings | null
): Promise<OfficeSettings> {
  const path = `workspaces/${uid}/settings/office`;
  try {
    const ref = doc(db, 'workspaces', uid, 'settings', 'office');
    const merged: OfficeSettings = {
      ...(currentSettings || {
        id: 'office',
        ownerId: uid,
        officeNameAr: 'rTm لتأجير السيارات',
        managerName: 'مدير المكتب',
        nextContractNo: 1,
        nextBookingNo: 1,
      }),
      ...updates,
    };

    const extraConfig = stripUndefined({
      phone2: clampOptStr(merged.phone2, 40, true),
      city: clampOptStr(merged.city, 80, true),
      email: clampOptStr(merged.email, 160, true),
      mapUrl: clampOptStr(merged.mapUrl, 800, true),
      websiteUrl: clampOptStr(merged.websiteUrl || getOfficeShareUrl(uid), 800, true),
      logoMediaId: clampOptStr(merged.logoMediaId, 128, true),
      officeBarcode: clampOptStr(merged.officeBarcode || getOfficeShareUrl(uid), 800, true),
      taxNumber: clampOptStr(merged.taxNumber, 60, true),
      currency: normalizeCurrency(merged.currency),
      depositHoldDays: Math.max(0, Math.round(Number(merged.depositHoldDays ?? 20))),
      defaultKmLimitPerDay: Math.max(0, Math.round(Number(merged.defaultKmLimitPerDay ?? 250))),
      contractTerms: clampOptStr(merged.contractTerms, 3000, true),
      contractTermsKu: clampOptStr(merged.contractTermsKu, 3000, true),
      contractTermsEn: clampOptStr(merged.contractTermsEn, 3000, true),
      carouselTexts: (merged.carouselTexts || []).slice(0, 10).map((s) => clampStr(s, 300)),
      carouselMediaIds: (merged.carouselMediaIds || []).slice(0, 10),
      expenseCategories: (
        merged.expenseCategories || ['maintenance', 'oil_tires', 'repair', 'insurance_reg', 'wash', 'office']
      ).slice(0, 40),
      nextPaymentNo: Math.max(1, Math.round(Number(merged.nextPaymentNo ?? 3001))),
      taxPercent: Math.max(0, Math.min(100, Number(merged.taxPercent ?? 0))),
    });

    const extraConfigJson = JSON.stringify(extraConfig);
    if (extraConfigJson.length > 24800) {
      throw new Error(
        'حجم الشروط والإعدادات الإضافية يتجاوز الحد المسموح (24 كيلوبايت). يرجى اختصار بعض النصوص.'
      );
    }

    await updateDoc(
      ref,
      stripUndefined({
        officeNameAr: clampStr(merged.officeNameAr, 120),
        officeSubtitleAr: clampOptStr(merged.officeSubtitleAr, 120),
        officeAddressAr: clampOptStr(merged.officeAddressAr, 200),
        officeNameKu: clampOptStr(merged.officeNameKu, 120),
        officeSubtitleKu: clampOptStr(merged.officeSubtitleKu, 120),
        officeAddressKu: clampOptStr(merged.officeAddressKu, 200),
        officeNameEn: clampOptStr(merged.officeNameEn, 120),
        officeSubtitleEn: clampOptStr(merged.officeSubtitleEn, 120),
        officeAddressEn: clampOptStr(merged.officeAddressEn, 200),
        phones: clampOptStr(merged.phones, 120),
        managerName: clampStr(merged.managerName, 120),
        nextContractNo: Math.max(1, Math.floor(Number(merged.nextContractNo || 1))),
        nextBookingNo: Math.max(1, Math.floor(Number(merged.nextBookingNo || 1))),
        extraConfigJson,
        updatedAt: serverTimestamp(),
      })
    );
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== Private Security Config (Admin PIN, Tax & License) ====================

export async function fetchPrivateConfig(uid: string): Promise<PrivateSecurityConfig> {
  const path = `workspaces/${uid}/private/security`;
  try {
    const snap = await getDoc(doc(db, 'workspaces', uid, 'private', 'security'));
    if (!snap.exists()) {
      return {
        exists: false,
        hasAdminPin: false,
        adminPinHash: '',
        taxPercent: 0,
        licenseActive: true,
        licenseExpiryDate: '',
      };
    }
    const d = snap.data() as Record<string, unknown>;
    const adminPinHash = clampStr(d.adminPinHash, 300);
    return {
      exists: true,
      hasAdminPin: Boolean(adminPinHash),
      adminPinHash,
      taxPercent: Number(d.taxPercent ?? 0),
      licenseActive: d.licenseActive === undefined ? true : Boolean(d.licenseActive),
      licenseExpiryDate: cleanIsoDate(
        typeof d.licenseExpiryDate === 'string' ? d.licenseExpiryDate : ''
      ),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAdminPin(uid: string, newPin: string): Promise<string> {
  const path = `workspaces/${uid}/private/security`;
  try {
    const clean = newPin.trim();
    const adminPinHash = clean ? await hashPin(clean) : '';
    const ref = doc(db, 'workspaces', uid, 'private', 'security');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        adminPinHash,
        taxPercent: 0,
        licenseActive: true,
        licenseExpiryDate: getIsoDateDaysFromNow(INITIAL_TRIAL_DAYS),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        adminPinHash,
        updatedAt: serverTimestamp(),
      });
    }
    return adminPinHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== Media Items ====================

export async function saveMediaItem(uid: string, kind: MediaKind, dataUrl: string): Promise<string> {
  const mediaId = generateSafeId('med');
  const path = `workspaces/${uid}/media/${mediaId}`;
  const clamped = clampStr(dataUrl, 395000);
  try {
    await setDoc(doc(db, 'workspaces', uid, 'media', mediaId), {
      ownerId: uid,
      dataUrl: clamped,
      kind,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setCachedMediaDataUrl(`priv:${uid}:${mediaId}`, clamped);
    void putCachedMediaOffline(`priv:${uid}:${mediaId}`, clamped);
    return mediaId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMediaDataUrl(uid: string, mediaId?: string): Promise<string> {
  if (!uid || !mediaId || !SAFE_ID_REGEX.test(mediaId)) return '';
  const cacheKey = `priv:${uid}:${mediaId}`;
  const cached = getCachedMediaDataUrl(cacheKey);
  if (cached !== undefined) return cached;

  const existing = inFlightMediaReads.get(cacheKey);
  if (existing) return existing;

  const path = `workspaces/${uid}/media/${mediaId}`;
  const req = (async () => {
    try {
      const offlineCached = await getCachedMediaOffline(cacheKey);
      if (offlineCached && typeof navigator !== 'undefined' && !navigator.onLine) {
        setCachedMediaDataUrl(cacheKey, offlineCached);
        return offlineCached;
      }
      const snap = await getDoc(doc(db, 'workspaces', uid, 'media', mediaId));
      if (!snap.exists()) {
        if (offlineCached) {
          setCachedMediaDataUrl(cacheKey, offlineCached);
          return offlineCached;
        }
        return '';
      }
      const dataUrl = String(snap.data().dataUrl || '');
      setCachedMediaDataUrl(cacheKey, dataUrl);
      if (dataUrl) {
        void putCachedMediaOffline(cacheKey, dataUrl);
      }
      return dataUrl;
    } catch (error) {
      const offlineCached = await getCachedMediaOffline(cacheKey);
      if (offlineCached) {
        setCachedMediaDataUrl(cacheKey, offlineCached);
        return offlineCached;
      }
      if (isOfflineNetworkError(error)) return '';
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      inFlightMediaReads.delete(cacheKey);
    }
  })();

  inFlightMediaReads.set(cacheKey, req);
  return req;
}

// ==================== Vehicles ====================

function buildVehicleDetailsJson(
  data: Partial<Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): string | undefined {
  const obj = stripUndefined({
    code: clampOptStr(data.code, 40, true),
    category: data.category,
    transmission: data.transmission,
    fuelType: data.fuelType,
    insuranceExpiry: clampOptStr(data.insuranceExpiry, 30, true),
    nextOilChangeKm:
      data.nextOilChangeKm !== undefined ? toFiniteNonNeg(data.nextOilChangeKm) : undefined,
    weeklyRate: data.weeklyRate !== undefined ? toFiniteNonNeg(data.weeklyRate) : undefined,
    monthlyRate: data.monthlyRate !== undefined ? toFiniteNonNeg(data.monthlyRate) : undefined,
    hourlyRate: data.hourlyRate !== undefined ? toFiniteNonNeg(data.hourlyRate) : undefined,
    showcaseMediaIds: Array.isArray(data.showcaseMediaIds)
      ? data.showcaseMediaIds.slice(0, MAX_SHOWCASE_IMAGES)
      : undefined,
  });
  if (Object.keys(obj).length === 0) return undefined;
  return JSON.stringify(obj).slice(0, 11900);
}

export async function fetchVehicles(uid: string): Promise<Vehicle[]> {
  const path = `workspaces/${uid}/vehicles`;
  try {
    const docs = await fetchAllOwnedDocs('vehicles', uid, 200, 10);
    const list = await Promise.all(
      docs.map(async (d) => {
        const raw = d.data() as Record<string, unknown>;
        const details = safeParseJsonObject(raw.detailsJson);
        const showcaseMediaIds = Array.isArray(details.showcaseMediaIds)
          ? details.showcaseMediaIds.map((x) => String(x || '')).filter(Boolean)
          : [];
        const showcaseImages = await Promise.all(
          showcaseMediaIds.map((id) => fetchPublicMediaDataUrl(uid, id))
        ).then((arr) => arr.filter(Boolean));

        const { detailsJson: _dj, ...rest } = raw;
        return {
          id: d.id,
          ...details,
          ...rest,
          showcaseMediaIds,
          showcaseImages,
          imageUrl: showcaseImages[0] || undefined,
        } as unknown as Vehicle;
      })
    );
    return list.sort((a, b) => toEpochMs(b.createdAt) - toEpochMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createVehicle(
  uid: string,
  data: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const vehicleId = generateSafeId('veh');
  const path = `workspaces/${uid}/vehicles/${vehicleId}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'vehicles', vehicleId),
      stripUndefined({
        ownerId: uid,
        regNo: clampStr(data.regNo, 60),
        brand: clampStr(data.brand, 80),
        group: clampOptStr(data.group, 80, true),
        color: clampOptStr(data.color, 60, true),
        modelYear: clampOptStr(data.modelYear, 20, true),
        vehicleValue: clampOptStr(data.vehicleValue, 40, true),
        chassisNo: clampOptStr(data.chassisNo, 80, true),
        registrationNo: clampOptStr(data.registrationNo, 80, true),
        registrationExpiry: clampOptStr(data.registrationExpiry, 40, true),
        currentKm: clampOptStr(data.currentKm, 40, true),
        currentFuel: clampOptStr(data.currentFuel, 40, true),
        defaultDailyRate:
          data.defaultDailyRate !== undefined ? toFiniteNonNeg(data.defaultDailyRate) : undefined,
        defaultCurrency: data.defaultCurrency ? normalizeCurrency(data.defaultCurrency) : undefined,
        notes: clampOptStr(data.notes, 500, true),
        frontRegMediaId: clampOptStr(data.frontRegMediaId, 128, true),
        backRegMediaId: clampOptStr(data.backRegMediaId, 128, true),
        status: data.status,
        detailsJson: buildVehicleDetailsJson(data),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return vehicleId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVehicle(
  uid: string,
  vehicleId: string,
  updates: Partial<Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  baseVehicle?: Vehicle
): Promise<void> {
  const path = `workspaces/${uid}/vehicles/${vehicleId}`;
  try {
    const merged = baseVehicle ? { ...baseVehicle, ...updates } : updates;
    await updateDoc(
      doc(db, 'workspaces', uid, 'vehicles', vehicleId),
      stripUndefined({
        regNo: updates.regNo !== undefined ? clampStr(updates.regNo, 60) : undefined,
        brand: updates.brand !== undefined ? clampStr(updates.brand, 80) : undefined,
        group: clampOptStr(updates.group, 80),
        color: clampOptStr(updates.color, 60),
        modelYear: clampOptStr(updates.modelYear, 20),
        vehicleValue: clampOptStr(updates.vehicleValue, 40),
        chassisNo: clampOptStr(updates.chassisNo, 80),
        registrationNo: clampOptStr(updates.registrationNo, 80),
        registrationExpiry: clampOptStr(updates.registrationExpiry, 40),
        currentKm: clampOptStr(updates.currentKm, 40),
        currentFuel: clampOptStr(updates.currentFuel, 40),
        defaultDailyRate:
          updates.defaultDailyRate !== undefined
            ? toFiniteNonNeg(updates.defaultDailyRate)
            : undefined,
        defaultCurrency: updates.defaultCurrency
          ? normalizeCurrency(updates.defaultCurrency)
          : undefined,
        notes: clampOptStr(updates.notes, 500),
        frontRegMediaId: clampOptStr(updates.frontRegMediaId, 128),
        backRegMediaId: clampOptStr(updates.backRegMediaId, 128),
        status: updates.status,
        detailsJson: buildVehicleDetailsJson(merged),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeVehicle(uid: string, vehicleId: string): Promise<void> {
  const path = `workspaces/${uid}/vehicles/${vehicleId}`;
  try {
    const [contractDocs, bookingDocs, vehicleSnap] = await Promise.all([
      fetchAllOwnedDocs('contracts', uid, 300, 15),
      fetchAllOwnedDocs('bookings', uid, 200, 10),
      getDoc(doc(db, 'workspaces', uid, 'vehicles', vehicleId)),
    ]);

    const hasActiveContract = contractDocs.some((d) => {
      const raw = d.data() as Record<string, unknown>;
      return raw.vehicleId === vehicleId && raw.status === 'active';
    });
    if (hasActiveContract) {
      throw new Error('لا يمكن حذف المركبة لأنها مرتبطة بعقد إيجار نشط.');
    }

    const hasActiveBooking = bookingDocs.some((d) => {
      const raw = d.data() as Record<string, unknown>;
      const st = String(raw.status || '');
      return (
        raw.vehicleId === vehicleId &&
        (st === 'active' || st === 'pending' || st === 'confirmed')
      );
    });
    if (hasActiveBooking) {
      throw new Error('لا يمكن حذف المركبة لوجود حجز نشط مرتبط بها.');
    }

    const vData = vehicleSnap.exists() ? (vehicleSnap.data() as Record<string, unknown>) : null;
    await deleteDoc(doc(db, 'workspaces', uid, 'vehicles', vehicleId));

    if (vData) {
      const details = safeParseJsonObject(vData.detailsJson);
      const showcaseMediaIds = Array.isArray(details.showcaseMediaIds)
        ? details.showcaseMediaIds.map((x) => String(x || '')).filter((id) => SAFE_ID_REGEX.test(id))
        : [];
      const privIds = [vData.frontRegMediaId, vData.backRegMediaId]
        .map((x) => String(x || ''))
        .filter((id) => SAFE_ID_REGEX.test(id));
      await Promise.all([
        ...privIds.map((id) => deleteDoc(doc(db, 'workspaces', uid, 'media', id)).catch(() => {})),
        ...showcaseMediaIds.map((id) =>
          deleteDoc(doc(db, 'publicShowcases', uid, 'publicMedia', id)).catch(() => {})
        ),
      ]);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('لا يمكن حذف المركبة')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== Customers ====================

export async function fetchCustomers(uid: string): Promise<Customer[]> {
  const path = `workspaces/${uid}/customers`;
  try {
    const docs = await fetchAllOwnedDocs('customers', uid, 300, 15);
    return docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        const extra = safeParseJsonObject(raw.dataJson);
        const { dataJson: _dj, ...rest } = raw;
        return { id: d.id, ...extra, ...rest } as unknown as Customer;
      })
      .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'ar'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomerRecord(
  uid: string,
  data: Omit<Customer, 'id' | 'ownerId' | 'totalRentals' | 'createdAt' | 'updatedAt'> & {
    totalRentals?: number;
  },
  existingId?: string
): Promise<string> {
  const customerId = existingId || generateSafeId('cust');
  const path = `workspaces/${uid}/customers/${customerId}`;
  const dataJson = JSON.stringify(
    stripUndefined({
      phone2: clampOptStr(data.phone2, 40, true),
      photoMediaId: clampOptStr(data.photoMediaId, 128, true),
      idType: clampOptStr(data.idType, 60, true),
      nationalId: clampOptStr(data.nationalId, 60, true),
      idIssuePlace: clampOptStr(data.idIssuePlace, 80, true),
      idIssueDate: clampOptStr(data.idIssueDate, 30, true),
      idExpiryDate: clampOptStr(data.idExpiryDate, 30, true),
      licenseNumber: clampOptStr(data.licenseNumber, 60, true),
      licenseIssueDate: clampOptStr(data.licenseIssueDate, 30, true),
      licenseExpiry: clampOptStr(data.licenseExpiry, 30, true),
      address: clampOptStr(data.address, 250, true),
      nationality: clampOptStr(data.nationality, 60, true),
      blacklistReason: clampOptStr(data.blacklistReason, 300, true),
      notes: clampOptStr(data.notes, 600, true),
    })
  ).slice(0, 7900);

  try {
    if (existingId) {
      await updateDoc(doc(db, 'workspaces', uid, 'customers', customerId), {
        fullName: clampStr(data.fullName, 120),
        phone: clampStr(data.phone, 50),
        isBlacklisted: Boolean(data.isBlacklisted),
        totalRentals: Math.max(0, Math.floor(Number(data.totalRentals || 0))),
        dataJson,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'workspaces', uid, 'customers', customerId), {
        ownerId: uid,
        fullName: clampStr(data.fullName, 120),
        phone: clampStr(data.phone, 50),
        isBlacklisted: Boolean(data.isBlacklisted),
        totalRentals: Math.max(0, Math.floor(Number(data.totalRentals || 0))),
        dataJson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return customerId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeCustomerRecord(uid: string, customerId: string): Promise<void> {
  const path = `workspaces/${uid}/customers/${customerId}`;
  try {
    const [contractDocs, custSnap] = await Promise.all([
      fetchAllOwnedDocs('contracts', uid, 300, 15),
      getDoc(doc(db, 'workspaces', uid, 'customers', customerId)),
    ]);

    const cData = custSnap.exists() ? (custSnap.data() as Record<string, unknown>) : null;
    const custExtra = safeParseJsonObject(cData?.dataJson);
    const custPhotoId = clampStr(custExtra.photoMediaId, 128);

    let photoUsedByContract = false;
    for (const d of contractDocs) {
      const raw = d.data() as Record<string, unknown>;
      const extra = safeParseJsonObject(raw.extraJson);
      if (raw.status === 'active' && extra.customerId === customerId) {
        throw new Error('لا يمكن حذف العميل لأن لديه عقد إيجار نشط حالياً.');
      }
      if (custPhotoId && extra.clientPhotoMediaId === custPhotoId) {
        photoUsedByContract = true;
      }
    }

    await deleteDoc(doc(db, 'workspaces', uid, 'customers', customerId));

    if (custPhotoId && SAFE_ID_REGEX.test(custPhotoId) && !photoUsedByContract) {
      await deleteDoc(doc(db, 'workspaces', uid, 'media', custPhotoId)).catch(() => {});
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('لا يمكن حذف العميل')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== Contracts ====================

export async function fetchContracts(uid: string): Promise<Contract[]> {
  const path = `workspaces/${uid}/contracts`;
  try {
    const docs = await fetchAllOwnedDocs('contracts', uid, 300, 15);
    return docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        const extra = safeParseJsonObject(raw.extraJson);
        const ret = safeParseJsonObject(raw.returnJson);
        const { extraJson: _ej, returnJson: _rj, ...rest } = raw;
        return {
          id: d.id,
          ...extra,
          ...ret,
          ...rest,
        } as unknown as Contract;
      })
      .sort((a, b) => (b.contractNo || 0) - (a.contractNo || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildContractExtraJson(
  contractData: Partial<Omit<Contract, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): string | undefined {
  const extra = stripUndefined({
    vehicleCode: clampOptStr(contractData.vehicleCode, 40, true),
    customerId: clampOptStr(contractData.customerId, 128, true),
    startTime: clampOptStr(contractData.startTime, 20, true),
    endTime: clampOptStr(contractData.endTime, 20, true),
    paymentMethod: contractData.paymentMethod,
    createdBy: clampOptStr(contractData.createdBy, 80, true),
    extraCharges:
      contractData.extraCharges !== undefined ? toFiniteNonNeg(contractData.extraCharges) : undefined,
    extraChargesNote: clampOptStr(contractData.extraChargesNote, 300, true),
    depositStatus: contractData.depositStatus,
    depositDeduction:
      contractData.depositDeduction !== undefined
        ? toFiniteNonNeg(contractData.depositDeduction)
        : undefined,
    depositDueDate: clampOptStr(contractData.depositDueDate, 30, true),
    depositRefundedAt: clampOptStr(contractData.depositRefundedAt, 30, true),
    swapHistory: Array.isArray(contractData.swapHistory)
      ? contractData.swapHistory.slice(-20)
      : undefined,
    group: clampOptStr(contractData.group, 80, true),
    color: clampOptStr(contractData.color, 60, true),
    modelYear: clampOptStr(contractData.modelYear, 20, true),
    vehicleValue: clampOptStr(contractData.vehicleValue, 40, true),
    chassisNo: clampOptStr(contractData.chassisNo, 80, true),
    kmOut: clampOptStr(contractData.kmOut, 40, true),
    kmExtra: clampOptStr(contractData.kmExtra, 40, true),
    fuelOut: clampOptStr(contractData.fuelOut, 40, true),
    nationality: clampOptStr(contractData.nationality, 60, true),
    idType: clampOptStr(contractData.idType, 60, true),
    idNo: clampOptStr(contractData.idNo, 80, true),
    idIssueDate: clampOptStr(contractData.idIssueDate, 40, true),
    idExpireDate: clampOptStr(contractData.idExpireDate, 40, true),
    address: clampOptStr(contractData.address, 200, true),
    altPhone: clampOptStr(contractData.altPhone, 50, true),
    licenseNo: clampOptStr(contractData.licenseNo, 80, true),
    licenseIssueDate: clampOptStr(contractData.licenseIssueDate, 40, true),
    licenseExpireDate: clampOptStr(contractData.licenseExpireDate, 40, true),
    extraDriverName: clampOptStr(contractData.extraDriverName, 120, true),
    extraDriverLicenseNo: clampOptStr(contractData.extraDriverLicenseNo, 80, true),
    extraDriverIssueDate: clampOptStr(contractData.extraDriverIssueDate, 40, true),
    extraDriverExpireDate: clampOptStr(contractData.extraDriverExpireDate, 40, true),
    guarantorName: clampOptStr(contractData.guarantorName, 120, true),
    guarantorRelation: clampOptStr(contractData.guarantorRelation, 80, true),
    guarantorPhone: clampOptStr(contractData.guarantorPhone, 50, true),
    guarantorIdType: clampOptStr(contractData.guarantorIdType, 60, true),
    guarantorIdNo: clampOptStr(contractData.guarantorIdNo, 80, true),
    guarantorAddress: clampOptStr(contractData.guarantorAddress, 200, true),
    insuranceNote: clampOptStr(contractData.insuranceNote, 300, true),
    earlyReturnClause: clampOptStr(contractData.earlyReturnClause, 300, true),
    contractNotes: clampOptStr(contractData.contractNotes, 500, true),
    carriedFromContractNo: clampOptStr(contractData.carriedFromContractNo, 40, true),
    clientPhotoMediaId: clampOptStr(contractData.clientPhotoMediaId, 128, true),
    frontRegMediaId: clampOptStr(contractData.frontRegMediaId, 128, true),
    backRegMediaId: clampOptStr(contractData.backRegMediaId, 128, true),
  });
  if (Object.keys(extra).length === 0) return undefined;
  const serialized = JSON.stringify(extra);
  if (serialized.length > 20000) {
    throw new Error('بيانات العقد الإضافية تتجاوز الحد المسموح');
  }
  return serialized;
}

function sanitizeContractCoreFields(
  contractData: Partial<Omit<Contract, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
  omitEmpty = false
): Record<string, unknown> {
  return stripUndefined({
    contractNo:
      contractData.contractNo !== undefined
        ? Math.max(1, Math.floor(toFiniteNonNeg(contractData.contractNo, 1)))
        : undefined,
    rentalMode:
      contractData.rentalMode === 'hours'
        ? 'hours'
        : contractData.rentalMode === 'days'
          ? 'days'
          : undefined,
    vehicleId: contractData.vehicleId !== undefined ? clampStr(contractData.vehicleId, 128) : undefined,
    regNo: contractData.regNo !== undefined ? clampStr(contractData.regNo, 60) : undefined,
    brand: clampOptStr(contractData.brand, 80, omitEmpty),
    lesseeName:
      contractData.lesseeName !== undefined ? clampStr(contractData.lesseeName, 120) : undefined,
    phone: clampOptStr(contractData.phone, 50, omitEmpty),
    durationCount:
      contractData.durationCount !== undefined
        ? toFiniteNonNeg(contractData.durationCount, 1)
        : undefined,
    startDateTime:
      contractData.startDateTime !== undefined
        ? clampStr(contractData.startDateTime, 60)
        : undefined,
    endDateTime:
      contractData.endDateTime !== undefined ? clampStr(contractData.endDateTime, 60) : undefined,
    currency: contractData.currency ? normalizeCurrency(contractData.currency) : undefined,
    unitRate: contractData.unitRate !== undefined ? toFiniteNonNeg(contractData.unitRate) : undefined,
    totalAmount:
      contractData.totalAmount !== undefined ? toFiniteNonNeg(contractData.totalAmount) : undefined,
    paidAmount:
      contractData.paidAmount !== undefined ? toFiniteNonNeg(contractData.paidAmount) : undefined,
    remainingAmount:
      contractData.remainingAmount !== undefined
        ? toFiniteNonNeg(contractData.remainingAmount)
        : undefined,
    insuranceAmount:
      contractData.insuranceAmount !== undefined
        ? toFiniteNonNeg(contractData.insuranceAmount)
        : undefined,
    insuranceCurrency: contractData.insuranceCurrency
      ? normalizeCurrency(contractData.insuranceCurrency)
      : undefined,
    extraJson: buildContractExtraJson(contractData),
  });
}

export async function createRentalContract(
  uid: string,
  contractData: Omit<Contract, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>,
  transferredFromInsuranceId?: string,
  convertingBookingId?: string,
  options?: {
    contractId?: string;
    nextPaymentNo?: number;
    actorName?: string;
    createPaymentReceipts?: boolean;
  }
): Promise<{ id: string; contractNo: number; alreadyExists?: boolean }> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('انتهت جلسة الحساب، يرجى تسجيل الدخول مجدداً');
  }

  const contractId =
    options?.contractId && SAFE_ID_REGEX.test(options.contractId)
      ? options.contractId
      : generateSafeId('con');
  const contractPath = `workspaces/${uid}/contracts/${contractId}`;
  const enrichedBase: Omit<Contract, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'> = {
    ...contractData,
    startTime: extractTimePart(contractData.startDateTime, contractData.startTime, nowTimeHms()),
    endTime: extractTimePart(contractData.endDateTime, contractData.endTime, '18:00:00'),
    depositStatus:
      toFiniteNonNeg(contractData.insuranceAmount) > 0
        ? contractData.depositStatus || 'held'
        : 'none',
    depositDeduction: toFiniteNonNeg(contractData.depositDeduction),
    extraCharges: toFiniteNonNeg(contractData.extraCharges),
    createdBy: contractData.createdBy || options?.actorName,
  };

  const vehicleId = clampStr(contractData.vehicleId, 128);
  const contractRef = doc(db, 'workspaces', uid, 'contracts', contractId);
  const vehicleRef = doc(db, 'workspaces', uid, 'vehicles', vehicleId);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');
  const insRef =
    transferredFromInsuranceId && SAFE_ID_REGEX.test(transferredFromInsuranceId)
      ? doc(db, 'workspaces', uid, 'insuranceRecords', transferredFromInsuranceId)
      : null;
  const bookingRef =
    convertingBookingId && SAFE_ID_REGEX.test(convertingBookingId)
      ? doc(db, 'workspaces', uid, 'bookings', convertingBookingId)
      : null;

  try {
    const txResult = await runTransaction(db, async (tx) => {
      const [existingContractSnap, settingsSnap, vehicleSnap, insSnap, bookingSnap] =
        await Promise.all([
          tx.get(contractRef),
          tx.get(settingsRef),
          tx.get(vehicleRef),
          insRef ? tx.get(insRef) : Promise.resolve(null),
          bookingRef ? tx.get(bookingRef) : Promise.resolve(null),
        ]);

      // Idempotency guard: if retrying an already-committed contract ID, return its official number
      if (existingContractSnap.exists()) {
        const existingData = existingContractSnap.data() as Record<string, unknown>;
        return {
          contractNo: Math.max(1, Math.floor(Number(existingData.contractNo || 1))),
          alreadyExists: true,
        };
      }

      if (!vehicleSnap.exists()) {
        throw new Error('المركبة المختارة غير موجودة');
      }
      const vData = vehicleSnap.data() as Record<string, unknown>;
      if (vData.status === 'rented') {
        const activeId = String(vData.activeContractId || '');
        throw new Error(
          activeId
            ? `تعارض: هذه المركبة مؤجرة حالياً بعقد نشط آخر (${activeId})`
            : 'تعارض: هذه المركبة مؤجرة حالياً بعقد آخر نشط'
        );
      }

      const rawSettings = settingsSnap.exists()
        ? (settingsSnap.data() as Record<string, unknown>)
        : null;
      const safeContractNo = rawSettings
        ? Math.max(1, Math.floor(Number(rawSettings.nextContractNo || contractData.contractNo || 1)))
        : Math.max(1, Math.floor(toFiniteNonNeg(contractData.contractNo, 1)));

      const clean = sanitizeContractCoreFields(
        { ...enrichedBase, contractNo: safeContractNo },
        true
      );
      const createPayload = {
        ...clean,
        ownerId: uid,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      validateContractPayloadBeforeWrite(createPayload);

      const shouldCreateReceipts = options?.createPaymentReceipts !== false;
      const paid = shouldCreateReceipts ? toFiniteNonNeg(contractData.paidAmount) : 0;
      const deposit = shouldCreateReceipts ? toFiniteNonNeg(contractData.insuranceAmount) : 0;
      const receiptsCount = (paid > 0 ? 1 : 0) + (deposit > 0 ? 1 : 0);

      const payAlloc = prepareNextPaymentNoUpdate(
        settingsSnap,
        options?.nextPaymentNo,
        receiptsCount
      );
      let nextPayNo = payAlloc.startNo;

      tx.set(contractRef, createPayload);

      tx.update(vehicleRef, {
        status: 'rented',
        activeContractId: contractId,
        currentKm: clampStr(contractData.kmOut, 40),
        currentFuel: clampStr(contractData.fuelOut, 40),
        updatedAt: serverTimestamp(),
      });

      if (settingsSnap.exists()) {
        tx.update(
          settingsRef,
          stripUndefined({
            nextContractNo: safeContractNo + 1,
            extraConfigJson: payAlloc.nextExtraConfigJson,
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (insRef && insSnap?.exists() && insSnap.data()?.status === 'pending') {
        tx.update(insRef, {
          status: 'transferred',
          transferredToContractNo: safeContractNo,
          deductionNotes: clampStr(`تم تحويل التأمينات إلى العقد رقم ${safeContractNo}`, 500),
          updatedAt: serverTimestamp(),
        });
      }

      if (bookingRef && bookingSnap?.exists()) {
        const bStatus = String(bookingSnap.data()?.status || '');
        if (bStatus === 'active' || bStatus === 'pending' || bStatus === 'confirmed') {
          tx.update(bookingRef, {
            status: 'converted',
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (paid > 0) {
        const payRef = doc(db, 'workspaces', uid, 'payments', `${contractId}_pay_init`);
        tx.set(
          payRef,
          buildPaymentDocPayload(uid, {
            receiptNo: nextPayNo++,
            contractId,
            contractNo: safeContractNo,
            customerName: clampStr(contractData.lesseeName, 120),
            kind: 'rental_payment',
            amount: paid,
            currency: normalizeCurrency(contractData.currency),
            method: contractData.paymentMethod || 'cash',
            paymentDate: todayIsoDate(),
            note: `دفعة مقدمة للعقد #${safeContractNo}`,
            recordedBy: options?.actorName,
          })
        );
      }

      if (deposit > 0) {
        const depRef = doc(db, 'workspaces', uid, 'payments', `${contractId}_dep_init`);
        tx.set(
          depRef,
          buildPaymentDocPayload(uid, {
            receiptNo: nextPayNo++,
            contractId,
            contractNo: safeContractNo,
            customerName: clampStr(contractData.lesseeName, 120),
            kind: 'deposit_in',
            amount: deposit,
            currency: normalizeCurrency(contractData.insuranceCurrency || contractData.currency),
            method: contractData.paymentMethod || 'cash',
            paymentDate: todayIsoDate(),
            note: `تأمين مسترد للعقد #${safeContractNo}`,
            recordedBy: options?.actorName,
          })
        );
      }

      return { contractNo: safeContractNo, alreadyExists: false };
    });

    return {
      id: contractId,
      contractNo: txResult.contractNo,
      alreadyExists: txResult.alreadyExists,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('مؤجرة حالياً') ||
        error.message.includes('تعارض:') ||
        error.message.includes('غير موجودة') ||
        error.message.includes('غير صالح'))
    ) {
      throw error;
    }
    const diag = `uidMatch=${auth.currentUser?.uid === uid},verified=${auth.currentUser?.emailVerified}`;
    const baseMsg = error instanceof Error ? error.message : String(error);
    handleFirestoreError(new Error(`${baseMsg} [${diag}]`), OperationType.CREATE, contractPath);
  }
}

export async function updateActiveContract(
  uid: string,
  contractId: string,
  updates: Partial<Omit<Contract, 'id' | 'ownerId' | 'contractNo' | 'status' | 'createdAt' | 'updatedAt'>>,
  baseContract?: Contract
): Promise<void> {
  const path = `workspaces/${uid}/contracts/${contractId}`;
  try {
    const mergedForExtra = baseContract ? { ...baseContract, ...updates } : updates;
    const clean = stripUndefined({
      rentalMode:
        updates.rentalMode === 'hours'
          ? 'hours'
          : updates.rentalMode === 'days'
            ? 'days'
            : undefined,
      lesseeName: updates.lesseeName !== undefined ? clampStr(updates.lesseeName, 120) : undefined,
      phone: clampOptStr(updates.phone, 50),
      durationCount:
        updates.durationCount !== undefined ? toFiniteNonNeg(updates.durationCount, 1) : undefined,
      startDateTime:
        updates.startDateTime !== undefined ? clampStr(updates.startDateTime, 60) : undefined,
      endDateTime:
        updates.endDateTime !== undefined ? clampStr(updates.endDateTime, 60) : undefined,
      currency: updates.currency ? normalizeCurrency(updates.currency) : undefined,
      unitRate: updates.unitRate !== undefined ? toFiniteNonNeg(updates.unitRate) : undefined,
      totalAmount:
        updates.totalAmount !== undefined ? toFiniteNonNeg(updates.totalAmount) : undefined,
      paidAmount: updates.paidAmount !== undefined ? toFiniteNonNeg(updates.paidAmount) : undefined,
      remainingAmount:
        updates.remainingAmount !== undefined ? toFiniteNonNeg(updates.remainingAmount) : undefined,
      insuranceAmount:
        updates.insuranceAmount !== undefined ? toFiniteNonNeg(updates.insuranceAmount) : undefined,
      insuranceCurrency: updates.insuranceCurrency
        ? normalizeCurrency(updates.insuranceCurrency)
        : undefined,
      extraJson: buildContractExtraJson(mergedForExtra) || '{}',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'workspaces', uid, 'contracts', contractId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function replaceContractVehicle(
  uid: string,
  contract: Contract,
  newVehicle: Vehicle,
  swapDetails?: {
    oldVehicleNextStatus?: 'available' | 'cleaning' | 'maintenance';
    reason?: string;
    problemNote?: string;
    swappedAtDate?: string;
    swappedAtTime?: string;
    odometerIn?: number;
    odometerOut?: number;
  }
): Promise<Contract> {
  const path = `workspaces/${uid}/contracts/${contract.id}`;
  try {
    const batch = writeBatch(db);
    const swappedAtDate = clampStr(swapDetails?.swappedAtDate, 20) || todayIsoDate();
    const swappedAtTime = normalizeTimeHms(swapDetails?.swappedAtTime, nowTimeHms());
    const reason = clampStr(swapDetails?.reason, 120) || 'استبدال مركبة خلال العقد';
    const problemNote = clampStr(swapDetails?.problemNote, 300);

    const swapEntry: ContractSwapEntry = {
      id: generateSafeId('swp'),
      swappedAtDate,
      swappedAtTime,
      fromVehicleId: contract.vehicleId,
      fromVehicleCode: clampStr(contract.vehicleCode || contract.regNo, 30),
      fromPlateNumber: clampStr(contract.regNo, 40),
      fromVehicleLabel: clampStr(
        [contract.brand, contract.group, contract.modelYear].filter(Boolean).join(' '),
        120
      ),
      toVehicleId: newVehicle.id,
      toVehicleCode: clampStr(newVehicle.code || newVehicle.regNo, 30),
      toPlateNumber: clampStr(newVehicle.regNo, 40),
      toVehicleLabel: clampStr(getVehicleDisplayTitle(newVehicle), 120),
      reason,
      problemNote: problemNote || undefined,
      odometerIn: swapDetails?.odometerIn,
      odometerOut: swapDetails?.odometerOut,
    };

    const oldVehicleRef = doc(db, 'workspaces', uid, 'vehicles', contract.vehicleId);
    batch.update(oldVehicleRef, {
      status: swapDetails?.oldVehicleNextStatus || 'available',
      activeContractId: '',
      currentKm: swapDetails?.odometerIn
        ? String(swapDetails.odometerIn)
        : clampStr(contract.kmOut, 40),
      updatedAt: serverTimestamp(),
    });

    const newVehicleRef = doc(db, 'workspaces', uid, 'vehicles', newVehicle.id);
    batch.update(newVehicleRef, {
      status: 'rented',
      activeContractId: contract.id,
      currentKm: swapDetails?.odometerOut
        ? String(swapDetails.odometerOut)
        : clampStr(newVehicle.currentKm, 40),
      updatedAt: serverTimestamp(),
    });

    const mergedContract: Contract = {
      ...contract,
      vehicleId: newVehicle.id,
      vehicleCode: newVehicle.code || newVehicle.regNo,
      regNo: newVehicle.regNo,
      brand: newVehicle.brand,
      group: newVehicle.group || '',
      color: newVehicle.color || '',
      modelYear: newVehicle.modelYear || '',
      vehicleValue: newVehicle.vehicleValue || '',
      chassisNo: newVehicle.chassisNo || '',
      kmOut: swapDetails?.odometerOut ? String(swapDetails.odometerOut) : newVehicle.currentKm || '',
      frontRegMediaId: newVehicle.frontRegMediaId || '',
      backRegMediaId: newVehicle.backRegMediaId || '',
      swapHistory: [...(contract.swapHistory || []), swapEntry].slice(-20),
      contractNotes: clampStr(
        `${contract.contractNotes ? `${contract.contractNotes} | ` : ''}استبدال من ${contract.regNo} إلى ${newVehicle.regNo} — ${reason}`,
        500
      ),
    };

    const contractRef = doc(db, 'workspaces', uid, 'contracts', contract.id);
    batch.update(
      contractRef,
      stripUndefined({
        vehicleId: clampStr(newVehicle.id, 128),
        regNo: clampStr(newVehicle.regNo, 60),
        brand: clampOptStr(newVehicle.brand, 80),
        extraJson: buildContractExtraJson(mergedContract) || '{}',
        updatedAt: serverTimestamp(),
      })
    );

    await batch.commit();
    return mergedContract;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function completeRentalContract(
  uid: string,
  contract: Contract,
  returnDetails: {
    actualReturnDateTime: string;
    actualReturnTime?: string;
    kmIn: string;
    fuelIn: string;
    damageReport: string;
    finesAmount: string;
    receiverName: string;
    extraCharges?: number;
    extraChargesNote?: string;
    paidAtReturn?: number;
    paidAtReturnCurrency?: Currency;
    paymentMethod?: PaymentMethod;
    depositAction?: 'hold' | 'refund_now' | 'deduct_now';
    depositDeduction?: number;
    nextVehicleStatus?: VehicleStatus;
    returnIssueType?: string;
  },
  options?: {
    depositHoldDays?: number;
    nextPaymentNo?: number;
    actorName?: string;
  }
): Promise<string | null> {
  const path = `workspaces/${uid}/contracts/${contract.id}`;
  const contractRef = doc(db, 'workspaces', uid, 'contracts', contract.id);
  const vehicleRef = doc(db, 'workspaces', uid, 'vehicles', contract.vehicleId);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');

  try {
    const actualReturnTime = extractTimePart(
      returnDetails.actualReturnDateTime,
      returnDetails.actualReturnTime,
      nowTimeHms()
    );
    const returnPayload = stripUndefined({
      actualReturnDateTime: clampOptStr(returnDetails.actualReturnDateTime, 60, true),
      actualReturnTime,
      kmIn: clampOptStr(returnDetails.kmIn, 40, true),
      fuelIn: clampOptStr(returnDetails.fuelIn, 40, true),
      damageReport: clampOptStr(returnDetails.damageReport, 500, true),
      finesAmount: clampOptStr(returnDetails.finesAmount, 60, true),
      receiverName: clampOptStr(returnDetails.receiverName, 120, true),
      returnIssueType: clampOptStr(returnDetails.returnIssueType, 120, true),
    });
    const serializedReturn = JSON.stringify(returnPayload);
    if (serializedReturn.length > 4000) {
      throw new Error('بيانات استلام المركبة تتجاوز الحد المسموح');
    }

    const createdInsuranceId = await runTransaction(db, async (tx) => {
      const [contractSnap, vehicleSnap, settingsSnap] = await Promise.all([
        tx.get(contractRef),
        tx.get(vehicleRef),
        tx.get(settingsRef),
      ]);

      if (!contractSnap.exists()) {
        throw new Error('العقد غير موجود');
      }
      const cData = contractSnap.data() as Record<string, unknown>;
      if (cData.status !== 'active') {
        throw new Error('تم إغلاق هذا العقد أو إلغاؤه مسبقاً');
      }

      const dbExtra = safeParseJsonObject(cData.extraJson);
      const existingExtraCharges = toFiniteNonNeg(dbExtra.extraCharges ?? contract.extraCharges);
      const extraCharges = toFiniteNonNeg(returnDetails.extraCharges ?? 0);
      const baseTotal = Math.max(0, toFiniteNonNeg(cData.totalAmount) - existingExtraCharges);
      const newTotal = baseTotal + extraCharges;
      const paidAtReturn = toFiniteNonNeg(returnDetails.paidAtReturn ?? 0);
      const newPaid = Math.min(newTotal, toFiniteNonNeg(cData.paidAmount) + paidAtReturn);
      const newRemaining = Math.max(0, newTotal - newPaid);

      const depositAmount = toFiniteNonNeg(cData.insuranceAmount ?? contract.insuranceAmount);
      const depositAction = returnDetails.depositAction || 'hold';
      const holdDays = options?.depositHoldDays ?? 20;
      const retDateIso = extractDatePart(returnDetails.actualReturnDateTime) || getTodayISO();

      let depositStatus: DepositStatus =
        (dbExtra.depositStatus as DepositStatus) ||
        contract.depositStatus ||
        (depositAmount > 0 ? 'held' : 'none');
      let depositDeduction = toFiniteNonNeg(dbExtra.depositDeduction ?? contract.depositDeduction);
      let depositDueDate = clampStr(dbExtra.depositDueDate ?? contract.depositDueDate, 30);
      let depositRefundedAt = clampStr(dbExtra.depositRefundedAt ?? contract.depositRefundedAt, 30);

      if (depositAmount > 0) {
        if (depositAction === 'hold') {
          depositStatus = 'held';
          depositDueDate = addDaysISO(retDateIso, holdDays);
        } else if (depositAction === 'refund_now') {
          depositStatus = 'refunded';
          depositRefundedAt = retDateIso;
        } else if (depositAction === 'deduct_now') {
          depositStatus = 'deducted';
          depositDeduction = Math.min(depositAmount, toFiniteNonNeg(returnDetails.depositDeduction));
          depositRefundedAt = retDateIso;
        }
      }

      const updatedContractForExtra: Contract = {
        ...contract,
        ...(dbExtra as Partial<Contract>),
        extraCharges,
        extraChargesNote: clampOptStr(returnDetails.extraChargesNote, 300, true),
        depositStatus,
        depositDeduction,
        depositDueDate,
        depositRefundedAt,
        actualReturnTime,
        returnIssueType: clampOptStr(returnDetails.returnIssueType, 120, true),
      };

      const refundAmt =
        depositAmount > 0 && (depositAction === 'refund_now' || depositAction === 'deduct_now')
          ? Math.max(0, depositAmount - depositDeduction)
          : 0;
      const receiptsCount = (paidAtReturn > 0 ? 1 : 0) + (refundAmt > 0 ? 1 : 0);
      const payAlloc = prepareNextPaymentNoUpdate(
        settingsSnap,
        options?.nextPaymentNo,
        receiptsCount
      );
      let nextPayNo = payAlloc.startNo;

      tx.update(contractRef, {
        status: 'completed',
        totalAmount: newTotal,
        paidAmount: newPaid,
        remainingAmount: newRemaining,
        extraJson: buildContractExtraJson(updatedContractForExtra) || '{}',
        returnJson: serializedReturn,
        updatedAt: serverTimestamp(),
      });

      if (vehicleSnap.exists()) {
        tx.update(vehicleRef, {
          status: returnDetails.nextVehicleStatus || 'available',
          activeContractId: '',
          currentKm: clampStr(returnDetails.kmIn || contract.kmOut, 40),
          currentFuel: clampStr(returnDetails.fuelIn || contract.fuelOut, 40),
          updatedAt: serverTimestamp(),
        });
      }

      let insId: string | null = null;
      if (depositAmount > 0 && depositAction === 'hold') {
        insId = generateSafeId('ins');
        const reviewDate = addDaysISO(retDateIso, holdDays);
        const insRef = doc(db, 'workspaces', uid, 'insuranceRecords', insId);
        tx.set(
          insRef,
          stripUndefined({
            ownerId: uid,
            contractId: contract.id,
            contractNo: contract.contractNo,
            regNo: clampStr(contract.regNo, 60),
            brand: clampOptStr(contract.brand, 80, true),
            group: clampOptStr(contract.group, 80, true),
            color: clampOptStr(contract.color, 60, true),
            modelYear: clampOptStr(contract.modelYear, 20, true),
            lesseeName: clampStr(contract.lesseeName, 120),
            phone: clampOptStr(contract.phone, 50, true),
            altPhone: clampOptStr(contract.altPhone, 50, true),
            exitDate: clampOptStr(contract.startDateTime, 60, true),
            returnDate: retDateIso,
            reviewDate,
            depositAmount,
            depositCurrency: normalizeCurrency(contract.insuranceCurrency || contract.currency),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (paidAtReturn > 0) {
        const payRef = doc(db, 'workspaces', uid, 'payments', generateSafeId('pay'));
        tx.set(
          payRef,
          buildPaymentDocPayload(uid, {
            receiptNo: nextPayNo++,
            contractId: contract.id,
            contractNo: contract.contractNo,
            customerName: clampStr(contract.lesseeName, 120),
            kind: 'rental_payment',
            amount: paidAtReturn,
            currency: normalizeCurrency(returnDetails.paidAtReturnCurrency || contract.currency),
            method: returnDetails.paymentMethod || 'cash',
            paymentDate: retDateIso,
            note: `تسوية إغلاق العقد #${contract.contractNo}`,
            recordedBy: options?.actorName,
          })
        );
      }

      if (refundAmt > 0) {
        const depRef = doc(db, 'workspaces', uid, 'payments', generateSafeId('pay'));
        tx.set(
          depRef,
          buildPaymentDocPayload(uid, {
            receiptNo: nextPayNo++,
            contractId: contract.id,
            contractNo: contract.contractNo,
            customerName: clampStr(contract.lesseeName, 120),
            kind: 'deposit_refund',
            amount: refundAmt,
            currency: normalizeCurrency(contract.insuranceCurrency || contract.currency),
            method: returnDetails.paymentMethod || 'cash',
            paymentDate: retDateIso,
            note:
              depositDeduction > 0
                ? `إرجاع المتبقي من التأمين بعد خصم ${depositDeduction} (عقد #${contract.contractNo})`
                : `إرجاع كامل مبلغ التأمين (عقد #${contract.contractNo})`,
            recordedBy: options?.actorName,
          })
        );
      }

      if (receiptsCount > 0 && settingsSnap.exists() && payAlloc.nextExtraConfigJson) {
        tx.update(settingsRef, {
          extraConfigJson: payAlloc.nextExtraConfigJson,
          updatedAt: serverTimestamp(),
        });
      }

      return insId;
    });

    return createdInsuranceId;
  } catch (error) {
    if (error instanceof Error && error.message.includes('مسبقاً')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cancelRentalContract(uid: string, contract: Contract): Promise<void> {
  const path = `workspaces/${uid}/contracts/${contract.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', uid, 'contracts', contract.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workspaces', uid, 'vehicles', contract.vehicleId), {
      status: 'available',
      activeContractId: '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function collectContractPayment(
  uid: string,
  contract: Contract,
  amount: number,
  method: PaymentMethod,
  note: string,
  nextReceiptNo: number,
  actorName?: string
): Promise<void> {
  const path = `workspaces/${uid}/contracts/${contract.id}`;
  if ((Number(amount) || 0) <= 0) return;

  const contractRef = doc(db, 'workspaces', uid, 'contracts', contract.id);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');
  try {
    await runTransaction(db, async (tx) => {
      const [contractSnap, settingsSnap] = await Promise.all([
        tx.get(contractRef),
        tx.get(settingsRef),
      ]);
      if (!contractSnap.exists()) {
        throw new Error('العقد غير موجود');
      }
      const cData = contractSnap.data() as Record<string, unknown>;
      if (cData.status === 'cancelled') {
        throw new Error('لا يمكن تحصيل دفعة لعقد ملغي');
      }
      const curTotal = toFiniteNonNeg(cData.totalAmount);
      const curPaid = toFiniteNonNeg(cData.paidAmount);
      const curRemaining = Math.max(0, curTotal - curPaid);
      const payAmt = Math.max(0, Math.min(curRemaining, Number(amount) || 0));
      if (payAmt <= 0) return;

      const newPaid = curPaid + payAmt;
      const newRemaining = Math.max(0, curTotal - newPaid);

      const payAlloc = prepareNextPaymentNoUpdate(settingsSnap, nextReceiptNo, 1);

      tx.update(contractRef, {
        paidAmount: newPaid,
        remainingAmount: newRemaining,
        updatedAt: serverTimestamp(),
      });

      const payRef = doc(db, 'workspaces', uid, 'payments', generateSafeId('pay'));
      tx.set(
        payRef,
        buildPaymentDocPayload(uid, {
          receiptNo: payAlloc.startNo,
          contractId: contract.id,
          contractNo: contract.contractNo,
          customerName: clampStr(contract.lesseeName, 120),
          kind: 'rental_payment',
          amount: payAmt,
          currency: normalizeCurrency(cData.currency ?? contract.currency),
          method,
          paymentDate: todayIsoDate(),
          note: clampStr(note || `سداد دفعة للعقد #${contract.contractNo}`, 300),
          recordedBy: actorName,
        })
      );

      if (settingsSnap.exists() && payAlloc.nextExtraConfigJson) {
        tx.update(settingsRef, {
          extraConfigJson: payAlloc.nextExtraConfigJson,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function settleHeldDeposit(
  uid: string,
  contract: Contract,
  deductionAmount: number,
  method: PaymentMethod,
  note: string,
  nextReceiptNo: number,
  actorName?: string
): Promise<void> {
  const path = `workspaces/${uid}/contracts/${contract.id}`;
  const today = todayIsoDate();
  const contractRef = doc(db, 'workspaces', uid, 'contracts', contract.id);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');

  try {
    const insDocs = await fetchAllOwnedDocs('insuranceRecords', uid, 200, 10);
    const pendingInsDoc = insDocs.find((d) => {
      const r = d.data() as Record<string, unknown>;
      return r.contractId === contract.id && r.status === 'pending';
    });
    const insRef = pendingInsDoc
      ? doc(db, 'workspaces', uid, 'insuranceRecords', pendingInsDoc.id)
      : null;

    await runTransaction(db, async (tx) => {
      const [contractSnap, insSnap, settingsSnap] = await Promise.all([
        tx.get(contractRef),
        insRef ? tx.get(insRef) : Promise.resolve(null),
        tx.get(settingsRef),
      ]);

      if (!contractSnap.exists()) {
        throw new Error('العقد غير موجود');
      }
      const cData = contractSnap.data() as Record<string, unknown>;
      if (cData.status === 'cancelled') {
        throw new Error('لا يمكن تسوية تأمين لعقد ملغي');
      }

      const dbExtra = safeParseJsonObject(cData.extraJson);
      const totalDeposit = toFiniteNonNeg(cData.insuranceAmount ?? contract.insuranceAmount);
      const deduction = Math.max(0, Math.min(totalDeposit, Number(deductionAmount) || 0));
      const refundAmount = Math.max(0, totalDeposit - deduction);

      const merged: Contract = {
        ...contract,
        ...(dbExtra as Partial<Contract>),
        depositStatus: deduction > 0 ? 'deducted' : 'refunded',
        depositDeduction: deduction,
        depositRefundedAt: today,
        contractNotes: clampOptStr(note || (dbExtra.contractNotes as string) || contract.contractNotes, 500, true),
      };

      tx.update(contractRef, {
        extraJson: buildContractExtraJson(merged) || '{}',
        updatedAt: serverTimestamp(),
      });

      if (insRef && insSnap?.exists() && insSnap.data()?.status === 'pending') {
        tx.update(insRef, {
          status: 'returned',
          receiverName: clampStr(contract.lesseeName, 120),
          deductionNotes: clampStr(
            note ||
              (deduction > 0
                ? `تسوية مالية مع استقطاع ${deduction}`
                : 'تم تسليم كامل التأمين من الإدارة المالية'),
            500
          ),
          returnedAmount: refundAmount,
          deliveredAt: today,
          updatedAt: serverTimestamp(),
        });
      }

      if (refundAmount > 0) {
        const payAlloc = prepareNextPaymentNoUpdate(settingsSnap, nextReceiptNo, 1);
        const payRef = doc(db, 'workspaces', uid, 'payments', generateSafeId('pay'));
        tx.set(
          payRef,
          buildPaymentDocPayload(uid, {
            receiptNo: payAlloc.startNo,
            contractId: contract.id,
            contractNo: contract.contractNo,
            customerName: clampStr(contract.lesseeName, 120),
            kind: 'deposit_refund',
            amount: refundAmount,
            currency: normalizeCurrency(cData.insuranceCurrency ?? contract.insuranceCurrency ?? contract.currency),
            method,
            paymentDate: today,
            note: clampStr(note || `تسوية تأمين عقد #${contract.contractNo}`, 300),
            recordedBy: actorName,
          })
        );

        if (settingsSnap.exists() && payAlloc.nextExtraConfigJson) {
          tx.update(settingsRef, {
            extraConfigJson: payAlloc.nextExtraConfigJson,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== Bookings ====================

export async function fetchBookings(uid: string): Promise<Booking[]> {
  const path = `workspaces/${uid}/bookings`;
  try {
    const docs = await fetchAllOwnedDocs('bookings', uid, 200, 10);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      .sort((a, b) => (b.bookingNo || 0) - (a.bookingNo || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBooking(
  uid: string,
  bookingData: Omit<Booking, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>,
  _vehicleCurrentStatus: Vehicle['status']
): Promise<{ id: string; bookingNo: number }> {
  const bookingId = generateSafeId('bok');
  const bookingPath = `workspaces/${uid}/bookings/${bookingId}`;
  const bookingRef = doc(db, 'workspaces', uid, 'bookings', bookingId);
  const vehicleRef = doc(db, 'workspaces', uid, 'vehicles', bookingData.vehicleId);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');

  try {
    const finalBookingNo = await runTransaction(db, async (tx) => {
      const [settingsSnap, vehicleSnap] = await Promise.all([
        tx.get(settingsRef),
        tx.get(vehicleRef),
      ]);
      const rawSettings = settingsSnap.exists()
        ? (settingsSnap.data() as Record<string, unknown>)
        : null;
      const safeBookingNo = rawSettings
        ? Math.max(1, Math.floor(Number(rawSettings.nextBookingNo || bookingData.bookingNo || 1)))
        : Math.max(1, Math.floor(toFiniteNonNeg(bookingData.bookingNo, 1)));

      tx.set(
        bookingRef,
        stripUndefined({
          ownerId: uid,
          bookingNo: safeBookingNo,
          status: 'active',
          vehicleId: clampStr(bookingData.vehicleId, 128),
          regNo: clampStr(bookingData.regNo, 60),
          brand: clampOptStr(bookingData.brand, 80, true),
          group: clampOptStr(bookingData.group, 80, true),
          color: clampOptStr(bookingData.color, 60, true),
          modelYear: clampOptStr(bookingData.modelYear, 20, true),
          lesseeName: clampStr(bookingData.lesseeName, 120),
          applicantName: clampOptStr(bookingData.applicantName, 120, true),
          phone: clampOptStr(bookingData.phone, 50, true),
          days: Math.max(1, Math.floor(toFiniteNonNeg(bookingData.days, 1))),
          startDate: clampStr(bookingData.startDate, 60),
          endDate: clampStr(bookingData.endDate, 60),
          expiryDate: clampOptStr(bookingData.expiryDate, 60, true),
          currency: normalizeCurrency(bookingData.currency),
          dailyRate:
            bookingData.dailyRate !== undefined ? toFiniteNonNeg(bookingData.dailyRate) : undefined,
          totalAmount: toFiniteNonNeg(bookingData.totalAmount),
          depositAmount: clampOptStr(bookingData.depositAmount, 80, true),
          notes: clampOptStr(bookingData.notes, 500, true),
          photoMediaId: clampOptStr(bookingData.photoMediaId, 128, true),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      if (vehicleSnap.exists() && vehicleSnap.data()?.status === 'available') {
        tx.update(vehicleRef, {
          status: 'booked',
          activeContractId: bookingId,
          updatedAt: serverTimestamp(),
        });
      }

      if (settingsSnap.exists()) {
        tx.update(settingsRef, {
          nextBookingNo: safeBookingNo + 1,
          updatedAt: serverTimestamp(),
        });
      }

      return safeBookingNo;
    });

    return { id: bookingId, bookingNo: finalBookingNo };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bookingPath);
  }
}

export async function updateBooking(
  uid: string,
  bookingId: string,
  updates: Partial<
    Omit<Booking, 'id' | 'ownerId' | 'bookingNo' | 'status' | 'createdAt' | 'updatedAt'>
  >
): Promise<void> {
  const path = `workspaces/${uid}/bookings/${bookingId}`;
  try {
    await updateDoc(
      doc(db, 'workspaces', uid, 'bookings', bookingId),
      stripUndefined({
        vehicleId: updates.vehicleId !== undefined ? clampStr(updates.vehicleId, 128) : undefined,
        regNo: updates.regNo !== undefined ? clampStr(updates.regNo, 60) : undefined,
        brand: clampOptStr(updates.brand, 80),
        group: clampOptStr(updates.group, 80),
        color: clampOptStr(updates.color, 60),
        modelYear: clampOptStr(updates.modelYear, 20),
        lesseeName:
          updates.lesseeName !== undefined ? clampStr(updates.lesseeName, 120) : undefined,
        applicantName: clampOptStr(updates.applicantName, 120),
        phone: clampOptStr(updates.phone, 50),
        days:
          updates.days !== undefined
            ? Math.max(1, Math.floor(toFiniteNonNeg(updates.days, 1)))
            : undefined,
        startDate: updates.startDate !== undefined ? clampStr(updates.startDate, 60) : undefined,
        endDate: updates.endDate !== undefined ? clampStr(updates.endDate, 60) : undefined,
        expiryDate: clampOptStr(updates.expiryDate, 60),
        currency: updates.currency ? normalizeCurrency(updates.currency) : undefined,
        dailyRate: updates.dailyRate !== undefined ? toFiniteNonNeg(updates.dailyRate) : undefined,
        totalAmount:
          updates.totalAmount !== undefined ? toFiniteNonNeg(updates.totalAmount) : undefined,
        depositAmount: clampOptStr(updates.depositAmount, 80),
        notes: clampOptStr(updates.notes, 500),
        photoMediaId: clampOptStr(updates.photoMediaId, 128),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookingStatus(
  uid: string,
  booking: Booking,
  nextStatus: 'converted' | 'cancelled',
  vehicleStatus?: Vehicle['status'],
  vehicleActiveId?: string
): Promise<void> {
  const path = `workspaces/${uid}/bookings/${booking.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', uid, 'bookings', booking.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (nextStatus === 'cancelled' && vehicleStatus === 'booked' && vehicleActiveId === booking.id) {
      batch.update(doc(db, 'workspaces', uid, 'vehicles', booking.vehicleId), {
        status: 'available',
        activeContractId: '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== Insurance Records ====================

export async function fetchInsuranceRecords(uid: string): Promise<InsuranceRecord[]> {
  const path = `workspaces/${uid}/insuranceRecords`;
  try {
    const docs = await fetchAllOwnedDocs('insuranceRecords', uid, 200, 10);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<InsuranceRecord, 'id'>) }))
      .sort((a, b) => (b.contractNo || 0) - (a.contractNo || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deliverInsuranceDeposit(
  uid: string,
  recordId: string,
  details: {
    receiverName: string;
    deductionNotes: string;
    returnedAmount: number;
    deliveredAt: string;
    returnedCurrency?: Currency;
    method?: PaymentMethod;
    actorName?: string;
  }
): Promise<void> {
  const path = `workspaces/${uid}/insuranceRecords/${recordId}`;
  const insRef = doc(db, 'workspaces', uid, 'insuranceRecords', recordId);
  const settingsRef = doc(db, 'workspaces', uid, 'settings', 'office');

  try {
    await runTransaction(db, async (tx) => {
      const insSnap = await tx.get(insRef);
      if (!insSnap.exists()) {
        throw new Error('سجل التأمين غير موجود');
      }
      const insData = insSnap.data() as Record<string, unknown>;
      if (insData.status !== 'pending') {
        throw new Error('تم تسليم أو ترحيل هذا التأمين مسبقاً');
      }

      const contractId = clampStr(insData.contractId, 128);
      const contractRef =
        contractId && SAFE_ID_REGEX.test(contractId)
          ? doc(db, 'workspaces', uid, 'contracts', contractId)
          : null;

      const [contractSnap, settingsSnap] = await Promise.all([
        contractRef ? tx.get(contractRef) : Promise.resolve(null),
        tx.get(settingsRef),
      ]);

      const depositAmount = toFiniteNonNeg(insData.depositAmount);
      const returnedAmount = toFiniteNonNeg(details.returnedAmount);
      const deduction = Math.max(0, depositAmount - returnedAmount);
      const deliveredAt = clampStr(details.deliveredAt, 60) || todayIsoDate();

      tx.update(insRef, {
        status: 'returned',
        receiverName: clampStr(details.receiverName, 120),
        deductionNotes: clampStr(details.deductionNotes, 500),
        returnedAmount,
        deliveredAt,
        updatedAt: serverTimestamp(),
      });

      if (contractRef && contractSnap?.exists()) {
        const cData = contractSnap.data() as Record<string, unknown>;
        if (cData.status !== 'cancelled') {
          const dbExtra = safeParseJsonObject(cData.extraJson);
          const mergedContract: Partial<Contract> = {
            ...(dbExtra as Partial<Contract>),
            depositStatus: deduction > 0 ? 'deducted' : 'refunded',
            depositDeduction: deduction,
            depositRefundedAt: deliveredAt,
            contractNotes: details.deductionNotes
              ? clampStr(
                  `${dbExtra.contractNotes ? `${String(dbExtra.contractNotes)} | ` : ''}${details.deductionNotes}`,
                  500
                )
              : (dbExtra.contractNotes as string | undefined),
          };
          tx.update(contractRef, {
            extraJson: buildContractExtraJson(mergedContract) || '{}',
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (returnedAmount > 0) {
        const payAlloc = prepareNextPaymentNoUpdate(settingsSnap, 3001, 1);
        const payRef = doc(db, 'workspaces', uid, 'payments', generateSafeId('pay'));
        tx.set(
          payRef,
          buildPaymentDocPayload(uid, {
            receiptNo: payAlloc.startNo,
            contractId: contractId || recordId,
            contractNo: Math.max(0, Math.floor(Number(insData.contractNo || 0))),
            customerName: clampStr(insData.lesseeName || details.receiverName, 120),
            kind: 'deposit_refund',
            amount: returnedAmount,
            currency: normalizeCurrency(details.returnedCurrency || insData.depositCurrency),
            method: details.method || 'cash',
            paymentDate: extractDatePart(deliveredAt) || todayIsoDate(),
            note: clampStr(
              details.deductionNotes || `تسليم تأمين عقد #${insData.contractNo || ''} إلى ${details.receiverName}`,
              300
            ),
            recordedBy: details.actorName,
          })
        );

        if (settingsSnap.exists() && payAlloc.nextExtraConfigJson) {
          tx.update(settingsRef, {
            extraConfigJson: payAlloc.nextExtraConfigJson,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== Traffic Fines (Exact Custody Attribution) ====================

export async function fetchFines(uid: string): Promise<TrafficFine[]> {
  const path = `workspaces/${uid}/fines`;
  try {
    const docs = await fetchAllOwnedDocs('fines', uid, 300, 15);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TrafficFine, 'id'>) }))
      .sort((a, b) =>
        `${b.violationDate} ${b.violationTime}`.localeCompare(
          `${a.violationDate} ${a.violationTime}`
        )
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTrafficFineRecord(
  uid: string,
  data: Omit<TrafficFine, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  contracts: Contract[],
  insuranceRecords: InsuranceRecord[],
  options?: {
    chargeToContractExtra?: boolean;
    deductFromDeposit?: boolean;
    actorName?: string;
  }
): Promise<string> {
  const fineId = generateSafeId('fine');
  const path = `workspaces/${uid}/fines/${fineId}`;

  let status: TrafficFineStatus = data.status;
  let deductedFromDeposit = toFiniteNonNeg(data.deductedFromDeposit);
  const amount = toFiniteNonNeg(data.amount);
  const fineNo = clampStr(data.fineNo, 60) || `TF-${Date.now().toString().slice(-6)}`;

  const matchedContract = data.matchedContractId
    ? contracts.find((c) => c.id === data.matchedContractId)
    : undefined;

  try {
    if (matchedContract && amount > 0 && matchedContract.status !== 'cancelled') {
      if (options?.deductFromDeposit) {
        const totalDep = toFiniteNonNeg(matchedContract.insuranceAmount);
        const alreadyDeducted = toFiniteNonNeg(matchedContract.depositDeduction);
        const availableDep = Math.max(0, totalDep - alreadyDeducted);
        const deduct = Math.min(availableDep, amount);
        if (deduct > 0) {
          deductedFromDeposit = deduct;
          if (deduct >= amount) status = 'charged';
          const nextDeductedTotal = alreadyDeducted + deduct;
          const nextDepStatus: DepositStatus =
            nextDeductedTotal >= totalDep ? 'deducted' : matchedContract.depositStatus || 'held';

          const merged: Contract = {
            ...matchedContract,
            depositDeduction: nextDeductedTotal,
            depositStatus: nextDepStatus,
            contractNotes: clampStr(
              `${matchedContract.contractNotes ? `${matchedContract.contractNotes} | ` : ''}خصم غرامة مرورية #${fineNo} (${deduct})`,
              500
            ),
          };
          await updateDoc(doc(db, 'workspaces', uid, 'contracts', matchedContract.id), {
            extraJson: buildContractExtraJson(merged) || '{}',
            updatedAt: serverTimestamp(),
          });

          const insRec = insuranceRecords.find(
            (r) => r.contractId === matchedContract.id && r.status === 'pending'
          );
          if (insRec) {
            const remainingIns = Math.max(
              0,
              (insRec.returnedAmount ?? insRec.depositAmount) - deduct
            );
            await updateDoc(doc(db, 'workspaces', uid, 'insuranceRecords', insRec.id), {
              returnedAmount: remainingIns,
              deductionNotes: clampStr(
                `${insRec.deductionNotes ? `${insRec.deductionNotes} | ` : ''}خصم غرامة #${fineNo} (${deduct})`,
                500
              ),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      } else if (options?.chargeToContractExtra) {
        status = 'charged';
        const nextExtra = toFiniteNonNeg(matchedContract.extraCharges) + amount;
        const nextTotal = toFiniteNonNeg(matchedContract.totalAmount) + amount;
        const nextRemaining = Math.max(0, nextTotal - toFiniteNonNeg(matchedContract.paidAmount));
        const merged: Contract = {
          ...matchedContract,
          extraCharges: nextExtra,
          extraChargesNote: clampStr(
            `${matchedContract.extraChargesNote ? `${matchedContract.extraChargesNote} + ` : ''}غرامة مرورية #${fineNo}`,
            300
          ),
        };
        await updateDoc(doc(db, 'workspaces', uid, 'contracts', matchedContract.id), {
          totalAmount: nextTotal,
          remainingAmount: nextRemaining,
          extraJson: buildContractExtraJson(merged) || '{}',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await setDoc(
      doc(db, 'workspaces', uid, 'fines', fineId),
      stripUndefined({
        ownerId: uid,
        fineNo,
        vehicleId: clampStr(data.vehicleId, 128),
        vehicleCode: clampOptStr(data.vehicleCode, 40, true),
        plateNumber: clampOptStr(data.plateNumber, 40, true),
        vehicleLabel: clampOptStr(data.vehicleLabel, 140, true),
        violationDate: clampStr(data.violationDate, 20),
        violationTime: normalizeTimeHms(data.violationTime, '00:00:00'),
        amount,
        currency: normalizeCurrency(data.currency),
        location: clampOptStr(data.location, 160, true),
        reason: clampOptStr(data.reason, 200, true),
        matchedContractId: clampOptStr(data.matchedContractId, 128, true),
        matchedContractNo:
          data.matchedContractNo !== undefined ? Number(data.matchedContractNo) : undefined,
        matchedCustomerId: clampOptStr(data.matchedCustomerId, 128, true),
        matchedCustomerName: clampOptStr(data.matchedCustomerName, 120, true),
        matchedCustomerPhone: clampOptStr(data.matchedCustomerPhone, 50, true),
        responsibility: data.responsibility,
        status,
        deductedFromDeposit,
        notes: clampOptStr(data.notes, 500, true),
        recordedBy: clampOptStr(data.recordedBy || options?.actorName, 80, true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return fineId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTrafficFineStatus(
  uid: string,
  fineId: string,
  status: TrafficFineStatus
): Promise<void> {
  const path = `workspaces/${uid}/fines/${fineId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'fines', fineId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTrafficFineRecord(uid: string, fineId: string): Promise<void> {
  const path = `workspaces/${uid}/fines/${fineId}`;
  const fineRef = doc(db, 'workspaces', uid, 'fines', fineId);
  try {
    const insDocs = await fetchAllOwnedDocs('insuranceRecords', uid, 200, 10);

    await runTransaction(db, async (tx) => {
      const fineSnap = await tx.get(fineRef);
      if (!fineSnap.exists()) return;

      const fData = fineSnap.data() as Record<string, unknown>;
      const matchedContractId = clampStr(fData.matchedContractId, 128);
      const fineAmt = toFiniteNonNeg(fData.amount);
      const deductedFromDeposit = toFiniteNonNeg(fData.deductedFromDeposit);
      const fineStatus = String(fData.status || '');

      if (matchedContractId && SAFE_ID_REGEX.test(matchedContractId)) {
        const contractRef = doc(db, 'workspaces', uid, 'contracts', matchedContractId);
        const pendingInsDoc =
          deductedFromDeposit > 0
            ? insDocs.find((d) => {
                const r = d.data() as Record<string, unknown>;
                return r.contractId === matchedContractId && r.status === 'pending';
              })
            : undefined;
        const insRef = pendingInsDoc
          ? doc(db, 'workspaces', uid, 'insuranceRecords', pendingInsDoc.id)
          : null;

        const [contractSnap, insSnap] = await Promise.all([
          tx.get(contractRef),
          insRef ? tx.get(insRef) : Promise.resolve(null),
        ]);

        if (contractSnap.exists()) {
          const cData = contractSnap.data() as Record<string, unknown>;
          if (cData.status !== 'cancelled') {
            const dbExtra = safeParseJsonObject(cData.extraJson);

            if (deductedFromDeposit > 0) {
              const curDed = toFiniteNonNeg(dbExtra.depositDeduction);
              const nextDed = Math.max(0, curDed - deductedFromDeposit);
              const totalDep = toFiniteNonNeg(cData.insuranceAmount);
              const prevDepStatus = dbExtra.depositStatus as DepositStatus | undefined;
              const nextDepStatus: DepositStatus =
                prevDepStatus === 'refunded'
                  ? 'refunded'
                  : nextDed >= totalDep && totalDep > 0
                    ? 'deducted'
                    : 'held';

              const updatedExtra: Partial<Contract> = {
                ...(dbExtra as Partial<Contract>),
                depositDeduction: nextDed,
                depositStatus: nextDepStatus,
              };
              tx.update(contractRef, {
                extraJson: buildContractExtraJson(updatedExtra) || '{}',
                updatedAt: serverTimestamp(),
              });

              if (insRef && insSnap?.exists() && insSnap.data()?.status === 'pending') {
                const insRaw = insSnap.data() as Record<string, unknown>;
                const curRet = toFiniteNonNeg(insRaw.returnedAmount ?? insRaw.depositAmount);
                const maxDep = toFiniteNonNeg(insRaw.depositAmount);
                tx.update(insRef, {
                  returnedAmount: Math.min(maxDep, curRet + deductedFromDeposit),
                  updatedAt: serverTimestamp(),
                });
              }
            } else if (fineStatus === 'charged' && fineAmt > 0) {
              const curExtra = toFiniteNonNeg(dbExtra.extraCharges);
              const curTotal = toFiniteNonNeg(cData.totalAmount);
              const curPaid = toFiniteNonNeg(cData.paidAmount);
              if (curExtra >= fineAmt && curTotal >= fineAmt) {
                const nextExtra = Math.max(0, curExtra - fineAmt);
                const nextTotal = Math.max(0, curTotal - fineAmt);
                const nextRemaining = Math.max(0, nextTotal - curPaid);
                const updatedExtra: Partial<Contract> = {
                  ...(dbExtra as Partial<Contract>),
                  extraCharges: nextExtra,
                };
                tx.update(contractRef, {
                  totalAmount: nextTotal,
                  remainingAmount: nextRemaining,
                  extraJson: buildContractExtraJson(updatedExtra) || '{}',
                  updatedAt: serverTimestamp(),
                });
              }
            }
          }
        }
      }

      tx.delete(fineRef);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== Payments & Expenses ====================

export async function fetchPayments(uid: string): Promise<Payment[]> {
  const path = `workspaces/${uid}/payments`;
  try {
    const docs = await fetchAllOwnedDocs('payments', uid, 300, 15);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) }))
      .sort((a, b) => (b.receiptNo || 0) - (a.receiptNo || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deletePaymentRecord(uid: string, payId: string): Promise<void> {
  const path = `workspaces/${uid}/payments/${payId}`;
  const payRef = doc(db, 'workspaces', uid, 'payments', payId);
  try {
    await runTransaction(db, async (tx) => {
      const paySnap = await tx.get(payRef);
      if (!paySnap.exists()) return;

      const pData = paySnap.data() as Record<string, unknown>;
      const contractId = clampStr(pData.contractId, 128);
      const kind = String(pData.kind || '');
      const payAmt = toFiniteNonNeg(pData.amount);

      if (
        contractId &&
        SAFE_ID_REGEX.test(contractId) &&
        payAmt > 0 &&
        (kind === 'rental_payment' || kind === 'extension_fee')
      ) {
        const contractRef = doc(db, 'workspaces', uid, 'contracts', contractId);
        const contractSnap = await tx.get(contractRef);
        if (contractSnap.exists()) {
          const cData = contractSnap.data() as Record<string, unknown>;
          if (cData.status !== 'cancelled') {
            const curTotal = toFiniteNonNeg(cData.totalAmount);
            const curPaid = toFiniteNonNeg(cData.paidAmount);
            const nextPaid = Math.max(0, curPaid - payAmt);
            const nextRemaining = Math.max(0, curTotal - nextPaid);
            tx.update(contractRef, {
              paidAmount: nextPaid,
              remainingAmount: nextRemaining,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      tx.delete(payRef);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchExpenses(uid: string): Promise<Expense[]> {
  const path = `workspaces/${uid}/expenses`;
  try {
    const docs = await fetchAllOwnedDocs('expenses', uid, 300, 15);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))
      .sort((a, b) => (b.expenseDate || '').localeCompare(a.expenseDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExpenseRecord(
  uid: string,
  data: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  options?: { mode?: 'create' | 'update' }
): Promise<string> {
  const expId = existingId || generateSafeId('exp');
  const path = `workspaces/${uid}/expenses/${expId}`;
  const cleanVehicleId = clampStr(data.vehicleId, 128);
  if (!cleanVehicleId || !SAFE_ID_REGEX.test(cleanVehicleId)) {
    throw new Error('يجب اختيار المركبة المرتبطة بالمصروف.');
  }
  try {
    const payload = stripUndefined({
      vehicleId: cleanVehicleId,
      vehicleCode: clampOptStr(data.vehicleCode, 40, true),
      vehicleLabel: clampOptStr(data.vehicleLabel, 140, true),
      category: clampStr(data.category, 60),
      title: clampStr(data.title, 150),
      vendor: clampOptStr(data.vendor, 120, true),
      amount: toFiniteNonNeg(data.amount),
      currency: normalizeCurrency(data.currency),
      odometer: data.odometer !== undefined ? toFiniteNonNeg(data.odometer) : undefined,
      expenseDate: clampStr(data.expenseDate, 30) || todayIsoDate(),
      note: clampOptStr(data.note, 400, true),
      recordedBy: clampOptStr(data.recordedBy, 80, true),
    });

    if (existingId && options?.mode === 'update') {
      await updateDoc(doc(db, 'workspaces', uid, 'expenses', expId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'workspaces', uid, 'expenses', expId), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return expId;
  } catch (error) {
    handleFirestoreError(error, existingId && options?.mode === 'update' ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteExpenseRecord(uid: string, expId: string): Promise<void> {
  const path = `workspaces/${uid}/expenses/${expId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'expenses', expId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== Employees, HR, Vouchers, Audit Logs ====================

export async function fetchEmployees(uid: string): Promise<EmployeeAccount[]> {
  const path = `workspaces/${uid}/employees`;
  try {
    const docs = await fetchAllOwnedDocs('employees', uid, 100, 5);
    return docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        ownerId: uid,
        name: clampStr(raw.name, 60),
        pinHash: clampStr(raw.pinHash, 300),
        salary: Number(raw.salary || 0),
        salaryCurrency: raw.salaryCurrency ? normalizeCurrency(raw.salaryCurrency) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addEmployeeRecord(
  uid: string,
  name: string,
  pin: string,
  salary: number,
  salaryCurrency: Currency = '$'
): Promise<EmployeeAccount> {
  const empId = generateSafeId('emp');
  const path = `workspaces/${uid}/employees/${empId}`;
  const cleanCurrency = normalizeCurrency(salaryCurrency);
  try {
    const pinHash = await hashPin(pin);
    await setDoc(doc(db, 'workspaces', uid, 'employees', empId), {
      ownerId: uid,
      name: clampStr(name, 60),
      pinHash,
      salary: toFiniteNonNeg(salary),
      salaryCurrency: cleanCurrency,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: empId,
      ownerId: uid,
      name: clampStr(name, 60),
      pinHash,
      salary: toFiniteNonNeg(salary),
      salaryCurrency: cleanCurrency,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEmployeeRecord(
  uid: string,
  empId: string,
  updates: {
    name: string;
    salary: number;
    salaryCurrency?: Currency;
    newPin?: string;
    existingPinHash?: string;
  }
): Promise<string> {
  const path = `workspaces/${uid}/employees/${empId}`;
  try {
    const pinHash = updates.newPin?.trim()
      ? await hashPin(updates.newPin.trim())
      : updates.existingPinHash || (await hashPin('1234'));
    await updateDoc(doc(db, 'workspaces', uid, 'employees', empId), {
      name: clampStr(updates.name, 60),
      salary: toFiniteNonNeg(updates.salary),
      ...(updates.salaryCurrency ? { salaryCurrency: normalizeCurrency(updates.salaryCurrency) } : {}),
      pinHash,
      updatedAt: serverTimestamp(),
    });
    return pinHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEmployeeRecord(uid: string, empId: string): Promise<void> {
  const path = `workspaces/${uid}/employees/${empId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'employees', empId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchHrEntries(uid: string): Promise<HrEntry[]> {
  const path = `workspaces/${uid}/hrEntries`;
  try {
    const docs = await fetchAllOwnedDocs('hrEntries', uid, 300, 10);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<HrEntry, 'id'>) }))
      .sort((a, b) => (b.entryDate || '').localeCompare(a.entryDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addHrEntryRecord(
  uid: string,
  input: {
    employeeId: string;
    employeeName: string;
    kind: HrEntryKind;
    amount: number;
    currency: Currency;
    entryDate: string;
    note?: string;
    recordedBy?: string;
  }
): Promise<string> {
  const entryId = generateSafeId('hr');
  const path = `workspaces/${uid}/hrEntries/${entryId}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'hrEntries', entryId),
      stripUndefined({
        ownerId: uid,
        employeeId: clampStr(input.employeeId, 128),
        employeeName: clampStr(input.employeeName, 80),
        kind: input.kind,
        amount: toFiniteNonNeg(input.amount),
        currency: normalizeCurrency(input.currency),
        entryDate: clampStr(input.entryDate, 30) || todayIsoDate(),
        note: clampOptStr(input.note, 300, true),
        recordedBy: clampOptStr(input.recordedBy, 80, true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHrEntryRecord(uid: string, entryId: string): Promise<void> {
  const path = `workspaces/${uid}/hrEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'hrEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchVouchers(uid: string): Promise<VoucherRecord[]> {
  const path = `workspaces/${uid}/vouchers`;
  try {
    const docs = await fetchAllOwnedDocs('vouchers', uid, 300, 15);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<VoucherRecord, 'id'>) }))
      .sort((a, b) => (b.voucherDate || '').localeCompare(a.voucherDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createVoucherRecord(
  uid: string,
  input: {
    voucherNo: string;
    kind: VoucherKind;
    amount: number;
    currency: Currency;
    partyName: string;
    description?: string;
    method: PaymentMethod;
    voucherDate: string;
    recordedBy?: string;
  }
): Promise<string> {
  const vId = generateSafeId('vch');
  const path = `workspaces/${uid}/vouchers/${vId}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'vouchers', vId),
      stripUndefined({
        ownerId: uid,
        voucherNo: clampStr(input.voucherNo, 40),
        kind: input.kind,
        amount: toFiniteNonNeg(input.amount),
        currency: normalizeCurrency(input.currency),
        partyName: clampStr(input.partyName, 120),
        description: clampOptStr(input.description, 300, true),
        method: clampStr(input.method, 30) || 'cash',
        voucherDate: clampStr(input.voucherDate, 30) || todayIsoDate(),
        recordedBy: clampOptStr(input.recordedBy, 80, true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return vId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteVoucherRecord(uid: string, vId: string): Promise<void> {
  const path = `workspaces/${uid}/vouchers/${vId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'vouchers', vId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAuditLogs(uid: string): Promise<AuditLogRecord[]> {
  const path = `workspaces/${uid}/auditLogs`;
  try {
    const docs = await fetchAllOwnedDocs('auditLogs', uid, 300, 5);
    return docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }))
      .sort((a, b) => (b.timestampDisplay || '').localeCompare(a.timestampDisplay || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordAuditLog(
  uid: string,
  actor: SessionActor,
  entry: {
    action: string;
    category: AuditLogCategory;
    target?: string;
    details?: string;
  }
): Promise<AuditLogRecord | null> {
  const logId = generateSafeId('aud');
  const timestampDisplay = `${todayIsoDate()} ${nowTimeHms()}`;
  const record: AuditLogRecord = {
    id: logId,
    ownerId: uid,
    action: clampStr(entry.action, 200) || 'عملية',
    category: entry.category,
    actorName: clampStr(actor.name, 80) || 'المدير',
    actorRole: (actor.role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE') as ActorRole,
    target: clampStr(entry.target || '', 160),
    details: clampStr(entry.details || '', 400),
    timestampDisplay,
  };
  try {
    await setDoc(doc(db, 'workspaces', uid, 'auditLogs', logId), {
      ownerId: uid,
      action: record.action,
      category: record.category,
      actorName: record.actorName,
      actorRole: record.actorRole,
      target: record.target,
      details: record.details,
      timestampDisplay: record.timestampDisplay,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch {
    return null;
  }
}

// ==================== Developer License Control & Owner Sync ====================

export async function syncOfficePublicLicenseIfOwner(
  officeId: string,
  userUid: string | undefined,
  pub: PublicOfficeState,
  lic: LicenseVerificationResult
): Promise<PublicOfficeState> {
  if (!officeId || !userUid || userUid !== officeId) return pub;
  // Owner client can ONLY lock an expired workspace on publicShowcases (never reactivate)
  if (!lic.expired) return pub;

  const expectedMsg =
    lic.message ||
    'انتهت صلاحية تفعيل النظام. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.';

  if (pub.isExpired === true && pub.isActivated === false && pub.expiryMessage === expectedMsg) {
    return pub;
  }

  try {
    await updateDoc(doc(db, 'publicShowcases', officeId), {
      isExpired: true,
      isActivated: false,
      expiryMessage: clampStr(expectedMsg, 500),
      updatedAt: serverTimestamp(),
    });
    return {
      ...pub,
      isExpired: true,
      isActivated: false,
      expiryMessage: expectedMsg,
    };
  } catch {
    return pub;
  }
}

export async function checkDeveloperAccess(targetUid: string): Promise<{
  success: boolean;
  officeId: string;
  officeName: string;
  expiryDate: string;
  isActive: boolean;
  licenseStatus: LicenseVerificationResult;
  message: string;
}> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !isSystemDeveloperEmail(current.email)) {
    throw new Error('حساب Google الحالي غير مخوّل لتفعيل التراخيص.');
  }
  const cleanUid = clampStr(targetUid, 128);
  if (!cleanUid || !SAFE_ID_REGEX.test(cleanUid)) {
    throw new Error('معرّف المكتب (UID) غير صالح.');
  }

  const [pub, priv] = await Promise.all([
    fetchPublicShowcase(cleanUid).catch(() => null),
    fetchPrivateConfig(cleanUid),
  ]);

  if (!priv.exists && !pub) {
    throw new Error('لم يتم العثور على مكتب مسجل بهذا المعرّف (UID).');
  }

  const lic = checkLicenseEffective(pub, priv);
  return {
    success: true,
    officeId: cleanUid,
    officeName: pub?.officeNameAr || '',
    expiryDate: priv.licenseExpiryDate,
    isActive: lic.active,
    licenseStatus: lic,
    message: 'تم التحقق بحساب المطور بنجاح.',
  };
}

export async function setDeveloperExpiry(payload: {
  targetUid: string;
  newExpiryDate: string;
  isActive: boolean;
}): Promise<{
  success: boolean;
  isActive: boolean;
  isExpired: boolean;
  expiryDate: string;
  expiryMessage: string;
  message: string;
}> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !isSystemDeveloperEmail(current.email)) {
    throw new Error('حساب Google الحالي غير مخوّل لتفعيل التراخيص.');
  }
  const cleanUid = clampStr(payload.targetUid, 128);
  if (!cleanUid || !SAFE_ID_REGEX.test(cleanUid)) {
    throw new Error('معرّف المكتب (UID) غير صالح.');
  }

  const rawDate = String(payload.newExpiryDate || '').trim();
  const newExpiryDate = rawDate ? cleanIsoDate(rawDate) : '';
  if (rawDate && !newExpiryDate) {
    throw new Error('صيغة التاريخ غير صالحة.');
  }

  const isActive = payload.isActive !== false;
  const expMs = newExpiryDate ? new Date(`${newExpiryDate}T23:59:59.999`).getTime() : NaN;
  const isNowExpired =
    !isActive || (Boolean(newExpiryDate) && !Number.isNaN(expMs) && Date.now() > expMs);
  const expiryMessage = isNowExpired
    ? !isActive
      ? 'انتهت صلاحية تفعيل النظام أو تم إيقافه. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.'
      : 'انتهت صلاحية تفعيل النظام. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.'
    : '';

  const privRef = doc(db, 'workspaces', cleanUid, 'private', 'security');
  const pubRef = doc(db, 'publicShowcases', cleanUid);

  try {
    const [privSnap, pubSnap] = await Promise.all([getDoc(privRef), getDoc(pubRef)]);
    if (!privSnap.exists() && !pubSnap.exists()) {
      throw new Error('لم يتم العثور على مكتب مسجل بهذا المعرّف (UID).');
    }

    const batch = writeBatch(db);
    if (privSnap.exists()) {
      batch.update(privRef, {
        licenseActive: isActive,
        licenseExpiryDate: newExpiryDate,
        updatedAt: serverTimestamp(),
      });
    }
    if (pubSnap.exists()) {
      batch.update(pubRef, {
        isSetup: true,
        isExpired: isNowExpired,
        isActivated: !isNowExpired,
        expiryMessage: clampStr(expiryMessage, 500),
        updatedAt: serverTimestamp(),
      });
    }
    // Immutable audit log entry for every developer license action
    const auditLogRef = doc(db, 'workspaces', cleanUid, 'auditLogs', generateSafeId('lic'));
    const timestampDisplay = `${todayIsoDate()} ${nowTimeHms()}`;
    const actionLabel = !isActive
      ? 'إيقاف ترخيص المكتب'
      : newExpiryDate
        ? `تحديث / تمديد ترخيص المكتب حتى ${newExpiryDate}`
        : 'تفعيل ترخيص دائم للمكتب';
    batch.set(auditLogRef, {
      ownerId: cleanUid,
      action: clampStr(actionLabel, 200),
      category: 'admin',
      actorName: clampStr(current.email || 'developer', 80),
      actorRole: 'ADMIN',
      target: clampStr(cleanUid, 160),
      details: clampStr(
        `active=${isActive}, expiry=${newExpiryDate || 'open'}, expired=${isNowExpired}`,
        400
      ),
      timestampDisplay,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      success: true,
      isActive,
      isExpired: isNowExpired,
      expiryDate: newExpiryDate,
      expiryMessage,
      message: isNowExpired
        ? 'تم تحديث الحالة إلى منتهي / موقوف.'
        : newExpiryDate
          ? `تم تفعيل الترخيص بنجاح حتى ${newExpiryDate}.`
          : 'تم تفعيل الترخيص الدائم بنجاح.',
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('لم يتم العثور')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${cleanUid}/private/security`);
  }
}

// ==================== Durable Outbox Sync Executor ====================

async function executeOutboxOperation(op: OutboxOperation): Promise<SyncExecutionResult> {
  const uid = op.uid;
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { outcome: 'retry', errorMessage: 'بانتظار تسجيل الدخول للمزامنة.' };
  }

  const ensureOfflineMediaUploaded = async (mediaId?: string) => {
    if (!mediaId || !SAFE_ID_REGEX.test(mediaId)) return;
    const cachedDataUrl = await getCachedMediaOffline(`priv:${uid}:${mediaId}`);
    if (!cachedDataUrl) return;
    const mediaRef = doc(db, 'workspaces', uid, 'media', mediaId);
    const snap = await getDoc(mediaRef);
    if (!snap.exists()) {
      await setDoc(mediaRef, {
        ownerId: uid,
        dataUrl: clampStr(cachedDataUrl, 900_000),
        kind: 'client_photo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  };

  try {
    if (op.kind === 'create_contract') {
      const p = op.payload as {
        contractData: Omit<Contract, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>;
        transferredFromInsuranceId?: string;
        convertingBookingId?: string;
        nextPaymentNo?: number;
        actorName?: string;
      };
      await ensureOfflineMediaUploaded(p.contractData.clientPhotoMediaId);
      const res = await createRentalContract(
        uid,
        p.contractData,
        p.transferredFromInsuranceId,
        p.convertingBookingId,
        {
          contractId: op.entityId,
          nextPaymentNo: p.nextPaymentNo,
          actorName: p.actorName,
        }
      );
      return { outcome: 'synced', assignedContractNo: res.contractNo };
    }

    if (op.kind === 'update_contract') {
      const p = op.payload as {
        updates: Partial<
          Omit<Contract, 'id' | 'ownerId' | 'contractNo' | 'status' | 'createdAt' | 'updatedAt'>
        >;
        baseContract?: Contract;
      };
      const cSnap = await getDoc(doc(db, 'workspaces', uid, 'contracts', op.entityId));
      if (!cSnap.exists()) {
        return {
          outcome: 'conflict',
          conflict: {
            vehicleId: p.baseContract?.vehicleId,
            regNo: p.baseContract?.regNo,
            lesseeName: p.baseContract?.lesseeName,
            reason: 'العقد غير موجود على الخادم (ربما تم حذفه من جهاز آخر).',
            localSummary: op.summary,
            serverSummary: 'غير موجود',
          },
        };
      }
      const serverStatus = String(cSnap.data()?.status || '');
      if (serverStatus !== 'active') {
        return {
          outcome: 'conflict',
          conflict: {
            vehicleId: p.baseContract?.vehicleId,
            regNo: p.baseContract?.regNo,
            lesseeName: p.baseContract?.lesseeName,
            reason: `لا يمكن تطبيق التعديل لأن العقد على الخادم أصبح بحالة (${serverStatus}).`,
            localSummary: op.summary,
            serverSummary: `حالة الخادم: ${serverStatus}`,
          },
        };
      }
      await ensureOfflineMediaUploaded(p.updates.clientPhotoMediaId);
      await updateActiveContract(uid, op.entityId, p.updates, p.baseContract);
      return { outcome: 'synced' };
    }

    if (op.kind === 'complete_return') {
      const p = op.payload as {
        contract: Contract;
        returnDetails: Parameters<typeof completeRentalContract>[2];
        options?: Parameters<typeof completeRentalContract>[3];
      };
      const cSnap = await getDoc(doc(db, 'workspaces', uid, 'contracts', op.entityId));
      if (cSnap.exists() && String(cSnap.data()?.status || '') === 'completed') {
        // Idempotent: already completed earlier
        return { outcome: 'synced' };
      }
      if (cSnap.exists() && String(cSnap.data()?.status || '') !== 'active') {
        return {
          outcome: 'conflict',
          conflict: {
            vehicleId: p.contract.vehicleId,
            regNo: p.contract.regNo,
            lesseeName: p.contract.lesseeName,
            reason: 'تم إلغاء هذا العقد على الخادم قبل مزامنة الاسترجاع.',
            localSummary: op.summary,
            serverSummary: `حالة الخادم: ${String(cSnap.data()?.status || '')}`,
          },
        };
      }
      await completeRentalContract(uid, p.contract, p.returnDetails, p.options);
      return { outcome: 'synced' };
    }

    if (op.kind === 'save_expense') {
      const p = op.payload as {
        expenseData: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
        isUpdate?: boolean;
      };
      await saveExpenseRecord(uid, p.expenseData, op.entityId, {
        mode: p.isUpdate ? 'update' : 'create',
      });
      return { outcome: 'synced' };
    }

    return { outcome: 'failed', errorMessage: `Unsupported op kind: ${op.kind}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isOfflineNetworkError(err)) {
      return { outcome: 'retry', errorMessage: 'تعذر الوصول إلى الخادم حالياً.' };
    }
    if (
      msg.includes('تعارض:') ||
      msg.includes('مؤجرة حالياً') ||
      msg.includes('إغلاق هذا العقد')
    ) {
      const payloadAny = op.payload as {
        contractData?: Partial<Contract>;
        contract?: Partial<Contract>;
      };
      const cRef = payloadAny.contractData || payloadAny.contract;
      return {
        outcome: 'conflict',
        errorMessage: msg,
        conflict: {
          vehicleId: cRef?.vehicleId,
          regNo: cRef?.regNo,
          lesseeName: cRef?.lesseeName,
          reason: msg,
          localSummary: op.summary,
          serverSummary: 'المركبة مرتبطة بعقد نشط أو مغلق على الخادم',
        },
      };
    }
    return { outcome: 'failed', errorMessage: msg };
  }
}

registerOutboxExecutor(executeOutboxOperation);

export { extractDatePart, extractTimePart };
