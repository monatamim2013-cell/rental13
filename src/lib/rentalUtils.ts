import type {
  AppLanguage,
  Booking,
  Contract,
  Currency,
  FineLookupResult,
  PaymentMethod,
  Vehicle,
  VehicleCategory,
} from '../types/rental';
import { formatDayDate } from './dateUtils';

export const SYSTEM_ICON_URL = '/pwa-512x512.png';

export const APP_IMAGES = {
  heroShowroom: '/assets/showcase/office_hero.jpg',
  sedanExecutive: '/assets/showcase/car_sedan.jpg',
  compactCity: '/assets/showcase/car_compact.jpg',
  suvLuxury: '/assets/showcase/car_suv_luxury.jpg',
  suvMidsize: '/assets/showcase/car_suv_midsize.jpg',
} as const;

export const MAX_SHOWCASE_IMAGES = 5;
export const MAX_DOCUMENT_IMAGES = 2;

export function getVehicleFallbackImage(category?: VehicleCategory): string {
  switch (category) {
    case 'compact':
      return APP_IMAGES.compactCity;
    case 'luxury':
      return APP_IMAGES.suvLuxury;
    case 'suv':
    case 'pickup':
    case 'van':
      return APP_IMAGES.suvMidsize;
    case 'sedan':
    default:
      return APP_IMAGES.sedanExecutive;
  }
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'نقدي',
  card: 'بطاقة بنكية',
  transfer: 'حوالة مصرفية',
  wallet: 'محفظة إلكترونية',
  fib: 'FIB',
  zaincash: 'ZainCash',
  fastpay: 'FastPay',
  qcard: 'QCard',
};

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nowTimeHms(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function normalizeTimeHms(raw?: string, fallback = '00:00:00'): string {
  const clean = String(raw || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(':').map((x) => x.replace(/\D/g, ''));
  if (parts.length >= 2) {
    const hh = String(Math.min(23, Math.max(0, Number(parts[0]) || 0))).padStart(2, '0');
    const mm = String(Math.min(59, Math.max(0, Number(parts[1]) || 0))).padStart(2, '0');
    const ss = String(Math.min(59, Math.max(0, Number(parts[2] ?? 0) || 0))).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return fallback;
}

export function extractDatePart(dateTimeOrDate?: string): string {
  const clean = String(dateTimeOrDate || '').trim();
  if (!clean) return '';
  if (clean.includes('T')) return clean.split('T')[0].slice(0, 10);
  if (clean.includes(' ')) return clean.split(' ')[0].slice(0, 10);
  return clean.slice(0, 10);
}

export function extractTimePart(dateTimeOrDate?: string, explicitTime?: string, fallback = '00:00:00'): string {
  if (explicitTime && explicitTime.trim()) {
    return normalizeTimeHms(explicitTime, fallback);
  }
  const clean = String(dateTimeOrDate || '').trim();
  if (clean.includes('T')) {
    const t = clean.split('T')[1]?.slice(0, 8);
    if (t) return normalizeTimeHms(t, fallback);
  }
  if (clean.includes(' ')) {
    const t = clean.split(' ')[1]?.slice(0, 8);
    if (t && t.includes(':')) return normalizeTimeHms(t, fallback);
  }
  return fallback;
}

export function combineDateTimeMs(dateStr?: string, timeStr?: string, fallbackTime = '00:00:00'): number {
  const datePart = extractDatePart(dateStr);
  if (!datePart) return Number.NaN;
  const normTime = extractTimePart(dateStr, timeStr, fallbackTime);
  const dt = new Date(`${datePart}T${normTime}`);
  return dt.getTime();
}

export function formatDateTimeDisplay(
  dateStr?: string,
  timeStr?: string,
  lang: AppLanguage = 'ar'
): string {
  const datePart = extractDatePart(dateStr);
  if (!datePart) return '—';
  const dayDate = formatDayDate(datePart, lang);
  const timePart = extractTimePart(dateStr, timeStr, '');
  return timePart ? `${dayDate} · ${timePart}` : dayDate;
}

export function addDaysIso(baseIso: string, daysToAdd: number): string {
  const date = new Date(`${extractDatePart(baseIso) || todayIsoDate()}T00:00:00`);
  date.setDate(date.getDate() + daysToAdd);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysUntilDate(targetDate?: string): number | null {
  const dp = extractDatePart(targetDate);
  if (!dp) return null;
  const target = new Date(`${dp}T00:00:00`);
  const today = new Date(`${todayIsoDate()}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function getContractDueStatus(contract: Contract, nowMs = Date.now()): 'today' | 'overdue' | null {
  if (contract.status !== 'active') return null;
  const endMs = combineDateTimeMs(contract.endDateTime, contract.endTime, '23:59:59');
  if (!Number.isNaN(endMs) && nowMs > endMs) return 'overdue';
  const endDateOnly = extractDatePart(contract.endDateTime);
  const today = todayIsoDate();
  if (endDateOnly < today) return 'overdue';
  if (endDateOnly === today) return 'today';
  return null;
}

export function formatDurationSeconds(msDiff: number): string {
  const totalSec = Math.max(0, Math.round(Math.abs(msDiff) / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (mins > 0) parts.push(`${mins} دقيقة`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} ثانية`);
  return parts.join(' و ');
}

/**
 * Exact second-level traffic fine responsibility lookup across active/completed contracts
 * AND chronological vehicle swapHistory segments!
 */
export function lookupFineResponsibility(
  vehicleId: string,
  violationDate: string,
  violationTime: string,
  contracts: Contract[]
): FineLookupResult {
  const fineMs = combineDateTimeMs(violationDate, violationTime, '00:00:00');
  const defaultEndMs = Date.now();

  if (Number.isNaN(fineMs)) {
    return {
      status: 'office_custody',
      fineMs: 0,
      matchedContract: null,
      nearestBefore: null,
      nearestAfter: null,
    };
  }

  interface Segment {
    contract: Contract;
    startMs: number;
    endMs: number;
    custodyVia: 'initial' | 'swap_in';
    custodySwappedOutAt?: string;
  }

  const vehicleSegments: Segment[] = [];

  for (const c of contracts) {
    if (c.status === 'cancelled') continue;
    const contractStartMs = combineDateTimeMs(c.startDateTime, c.startTime, '00:00:00');
    const contractEndMs =
      c.status === 'completed' && c.actualReturnDateTime
        ? combineDateTimeMs(c.actualReturnDateTime, c.actualReturnTime, '23:59:59')
        : c.status === 'completed'
          ? combineDateTimeMs(c.endDateTime, c.endTime, '23:59:59')
          : Math.max(defaultEndMs, combineDateTimeMs(c.endDateTime, c.endTime, '23:59:59'));

    if (Number.isNaN(contractStartMs) || Number.isNaN(contractEndMs)) continue;

    const swaps = [...(c.swapHistory || [])]
      .map((s) => ({
        ...s,
        swapMs: combineDateTimeMs(s.swappedAtDate, s.swappedAtTime, '00:00:00'),
      }))
      .filter((s) => !Number.isNaN(s.swapMs))
      .sort((a, b) => a.swapMs - b.swapMs);

    if (swaps.length === 0) {
      if (c.vehicleId === vehicleId) {
        vehicleSegments.push({
          contract: c,
          startMs: contractStartMs,
          endMs: contractEndMs,
          custodyVia: 'initial',
        });
      }
      continue;
    }

    let cursorMs = contractStartMs;
    let via: 'initial' | 'swap_in' = 'initial';
    for (const sw of swaps) {
      const segEndMs = Math.max(cursorMs, Math.min(contractEndMs, sw.swapMs));
      if (sw.fromVehicleId === vehicleId) {
        vehicleSegments.push({
          contract: c,
          startMs: cursorMs,
          endMs: segEndMs,
          custodyVia: via,
          custodySwappedOutAt: `${sw.swappedAtDate} · ${sw.swappedAtTime}`,
        });
      }
      if (sw.toVehicleId === vehicleId) {
        via = 'swap_in';
      }
      cursorMs = segEndMs;
    }

    if (c.vehicleId === vehicleId && cursorMs <= contractEndMs) {
      vehicleSegments.push({
        contract: c,
        startMs: cursorMs,
        endMs: contractEndMs,
        custodyVia: via,
      });
    }
  }

  vehicleSegments.sort((a, b) => a.startMs - b.startMs);

  const exactMatches = vehicleSegments.filter((x) => fineMs >= x.startMs && fineMs <= x.endMs);
  if (exactMatches.length > 0) {
    const chosen = exactMatches[exactMatches.length - 1];
    return {
      status: 'matched_contract',
      fineMs,
      matchedContract: chosen.contract,
      custodyVia: chosen.custodyVia,
      custodySwappedOutAt: chosen.custodySwappedOutAt,
      nearestBefore: null,
      nearestAfter: null,
    };
  }

  let nearestBefore: FineLookupResult['nearestBefore'] = null;
  let nearestAfter: FineLookupResult['nearestAfter'] = null;
  for (const item of vehicleSegments) {
    if (item.endMs < fineMs) {
      const diffMs = fineMs - item.endMs;
      if (!nearestBefore || diffMs < nearestBefore.diffMs) {
        nearestBefore = {
          contract: item.contract,
          diffMs,
          diffText: formatDurationSeconds(diffMs),
        };
      }
    } else if (item.startMs > fineMs) {
      const diffMs = item.startMs - fineMs;
      if (!nearestAfter || diffMs < nearestAfter.diffMs) {
        nearestAfter = {
          contract: item.contract,
          diffMs,
          diffText: formatDurationSeconds(diffMs),
        };
      }
    }
  }

  return {
    status: 'office_custody',
    fineMs,
    matchedContract: null,
    nearestBefore,
    nearestAfter,
  };
}

export function hasDateTimeOverlap(
  startDateA: string,
  startTimeA: string | undefined,
  endDateA: string,
  endTimeA: string | undefined,
  startDateB: string,
  startTimeB: string | undefined,
  endDateB: string,
  endTimeB: string | undefined
): boolean {
  const a1 = combineDateTimeMs(startDateA, startTimeA, '00:00:00');
  const a2 = combineDateTimeMs(endDateA, endTimeA, '23:59:59');
  const b1 = combineDateTimeMs(startDateB, startTimeB, '00:00:00');
  const b2 = combineDateTimeMs(endDateB, endTimeB, '23:59:59');
  if ([a1, a2, b1, b2].some((x) => Number.isNaN(x))) {
    const d1 = extractDatePart(startDateA);
    const d2 = extractDatePart(endDateA);
    const d3 = extractDatePart(startDateB);
    const d4 = extractDatePart(endDateB);
    return d1 <= d4 && d3 <= d2;
  }
  return a1 < b2 && b1 < a2;
}

export interface ConflictMatch {
  type: 'contract' | 'reservation';
  refNo: number;
  customerName: string;
  startDate: string;
  endDate: string;
}

export function findVehicleConflicts(
  vehicleId: string,
  startDate: string,
  endDate: string,
  contracts: Contract[],
  bookings: Booking[],
  ignoreContractId?: string,
  ignoreBookingId?: string,
  startTime?: string,
  endTime?: string
): ConflictMatch[] {
  const matches: ConflictMatch[] = [];
  for (const c of contracts) {
    if (c.status !== 'active' || c.vehicleId !== vehicleId || c.id === ignoreContractId) continue;
    if (
      hasDateTimeOverlap(
        startDate,
        startTime,
        endDate,
        endTime,
        c.startDateTime,
        c.startTime,
        c.endDateTime,
        c.endTime
      )
    ) {
      matches.push({
        type: 'contract',
        refNo: c.contractNo,
        customerName: c.lesseeName,
        startDate: extractDatePart(c.startDateTime),
        endDate: extractDatePart(c.endDateTime),
      });
    }
  }
  for (const b of bookings) {
    if (
      (b.status !== 'active' && b.status !== 'pending' && b.status !== 'confirmed') ||
      b.vehicleId !== vehicleId ||
      b.id === ignoreBookingId
    ) {
      continue;
    }
    if (
      hasDateTimeOverlap(
        startDate,
        startTime,
        endDate,
        endTime,
        b.startDate,
        undefined,
        b.endDate,
        undefined
      )
    ) {
      matches.push({
        type: 'reservation',
        refNo: b.bookingNo,
        customerName: b.lesseeName,
        startDate: extractDatePart(b.startDate),
        endDate: extractDatePart(b.endDate),
      });
    }
  }
  return matches;
}

export function formatMoney(amount: number, currency: Currency = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: currency === 'IQD' ? 0 : 2,
  }).format(safe);
  return currency === '$' || currency === '€' || currency === '£'
    ? `${currency}${formatted}`
    : `${formatted} ${currency}`;
}

export function formatNumber(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  return new Intl.NumberFormat('en-US').format(safe);
}

export function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function formatWhatsappPhone(phoneRaw: string): string {
  const str = String(phoneRaw || '').trim();
  if (!str) return '';
  let clean = str.replace(/[^\d+]/g, '');
  if (clean.startsWith('+')) clean = clean.slice(1);
  else if (clean.startsWith('00')) clean = clean.slice(2);
  else if (clean.startsWith('07') && clean.length === 11) clean = '964' + clean.slice(1);
  else if (/^(75|77|78|79)\d{8}$/.test(clean)) clean = '964' + clean;
  return clean.replace(/[^\d]/g, '');
}

export function buildWhatsappDirectUrl(phoneRaw: string, text?: string): string {
  const clean = formatWhatsappPhone(phoneRaw);
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  if (clean) return `https://wa.me/${clean}${query}`;
  return text ? `https://wa.me/${query}` : '';
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  const raw = String(url || '').trim();
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeCoordDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[،؛]/g, ',');
}

function isValidLatLng(latStr: string, lngStr: string): boolean {
  const lat = Number(latStr);
  const lng = Number(lngStr);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function buildGoogleMapsCoordsUrl(lat: string | number, lng: string | number): string {
  return `https://www.google.com/maps/search/?api=1&query=${String(lat).trim()},${String(lng).trim()}`;
}

export function extractCoordsFromMapInput(input?: string): { lat: string; lng: string } | null {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const normalized = normalizeCoordDigits(raw);

  const plainMatch = normalized.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (plainMatch && isValidLatLng(plainMatch[1], plainMatch[2])) {
    return { lat: plainMatch[1], lng: plainMatch[2] };
  }

  const geoMatch = normalized.match(/^geo:\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i);
  if (geoMatch && isValidLatLng(geoMatch[1], geoMatch[2])) {
    return { lat: geoMatch[1], lng: geoMatch[2] };
  }

  const decoded = (() => {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  })();

  const pbMatch = decoded.match(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/i);
  if (pbMatch && isValidLatLng(pbMatch[1], pbMatch[2])) {
    return { lat: pbMatch[1], lng: pbMatch[2] };
  }

  const urlMatch = decoded.match(
    /(?:[?&](?:q|query|ll|destination|center|saddr|daddr)=|@)(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i
  );
  if (urlMatch && isValidLatLng(urlMatch[1], urlMatch[2])) {
    return { lat: urlMatch[1], lng: urlMatch[2] };
  }

  return null;
}

export function normalizeMapLocationUrl(input?: string): string {
  const clean = String(input || '').trim();
  if (!clean) return '';

  if (isSafeHttpUrl(clean)) {
    return clean;
  }

  if (
    /^(?:www\.)?(?:google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\.com)/i.test(
      clean
    )
  ) {
    const withScheme = `https://${clean}`;
    if (isSafeHttpUrl(withScheme)) return withScheme;
  }

  const coords = extractCoordsFromMapInput(clean);
  if (coords) {
    return buildGoogleMapsCoordsUrl(coords.lat, coords.lng);
  }

  return clean;
}

export function getVehicleDisplayTitle(v: Vehicle): string {
  return [v.brand, v.group, v.modelYear].filter(Boolean).join(' ').trim() || v.regNo;
}

export async function compressDataUrl(
  dataUrl: string,
  maxDimension = 1280,
  maxDataUrlChars = 220000
): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxDataUrlChars) return dataUrl;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image data URL.'));
    el.src = dataUrl;
  });

  let width = img.naturalWidth || img.width || 640;
  let height = img.naturalHeight || img.height || 480;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(160, Math.round(width * ratio));
    height = Math.max(120, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  let currentWidth = width;
  let currentHeight = height;
  const qualities = [0.88, 0.8, 0.7, 0.58, 0.45];
  for (let scaleAttempt = 0; scaleAttempt < 3; scaleAttempt++) {
    canvas.width = currentWidth;
    canvas.height = currentHeight;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, currentWidth, currentHeight);
    ctx.drawImage(img, 0, 0, currentWidth, currentHeight);
    for (const q of qualities) {
      const out = canvas.toDataURL('image/jpeg', q);
      if (out.length <= maxDataUrlChars) {
        return out;
      }
    }
    currentWidth = Math.max(320, Math.round(currentWidth * 0.78));
    currentHeight = Math.max(240, Math.round(currentHeight * 0.78));
  }
  return canvas.toDataURL('image/jpeg', 0.45);
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 1280,
  maxDataUrlChars = 220000
): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      el.src = bitmapUrl;
    });

    let width = img.naturalWidth || img.width || 640;
    let height = img.naturalHeight || img.height || 480;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(160, Math.round(width * ratio));
      height = Math.max(120, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('المتصفح لا يدعم معالجة الصور.');

    let currentWidth = width;
    let currentHeight = height;
    const qualities = [0.88, 0.8, 0.7, 0.58, 0.45];
    for (let scaleAttempt = 0; scaleAttempt < 3; scaleAttempt++) {
      canvas.width = currentWidth;
      canvas.height = currentHeight;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, currentWidth, currentHeight);
      ctx.drawImage(img, 0, 0, currentWidth, currentHeight);
      for (const q of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        if (dataUrl.length <= maxDataUrlChars) {
          return dataUrl;
        }
      }
      currentWidth = Math.max(320, Math.round(currentWidth * 0.78));
      currentHeight = Math.max(240, Math.round(currentHeight * 0.78));
    }
    return canvas.toDataURL('image/jpeg', 0.45);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
