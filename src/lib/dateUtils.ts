import { Currency, PrintLanguage } from '../types/rental';

const WEEKDAYS_BY_LANG: Record<PrintLanguage, string[]> = {
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  ku: ['ئێکشەمب', 'دووشەمب', 'سێشەمب', 'چوارشەمب', 'پێنجشەمب', 'ئەینی', 'شەمبی'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime12h(date: Date, lang: PrintLanguage = 'ar'): string {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const period =
    lang === 'en'
      ? hours >= 12
        ? 'PM'
        : 'AM'
      : lang === 'ku'
        ? hours >= 12
          ? 'ئێڤار'
          : 'سپێدە'
        : hours >= 12
          ? 'م'
          : 'ص';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, '0')}:${minutes}:${seconds} ${period}`;
}

export function addDaysISO(startDateStr: string, days: number): string {
  if (!startDateStr) return '';
  const parsed = new Date(`${startDateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  parsed.setDate(parsed.getDate() + Math.max(0, Math.floor(days)));
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addHoursToTime(startTime24: string, hoursToAdd: number): string {
  if (!startTime24) return '';
  const parts = startTime24.split(':');
  if (parts.length < 2) return '';
  const base = new Date();
  base.setHours(Number(parts[0]) || 0, Number(parts[1]) || 0, Number(parts[2]) || 0, 0);
  base.setTime(base.getTime() + hoursToAdd * 3600 * 1000);
  return formatTime12h(base);
}

export function formatDateOnly(dateStr: string): string {
  if (!dateStr) return '—';
  const clean = dateStr.trim().split('T')[0].split(' ')[0].replace(/\//g, '-').slice(0, 10);
  const parsed = new Date(`${clean}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${d}-${m}-${y}`;
}

export function formatDayDate(dateStr: string, lang: PrintLanguage = 'ar'): string {
  if (!dateStr) return '—';
  const clean = dateStr.trim().split('T')[0].split(' ')[0].replace(/\//g, '-').slice(0, 10);
  const parsed = new Date(`${clean}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const days = WEEKDAYS_BY_LANG[lang] || WEEKDAYS_BY_LANG.ar;
  const dayName = days[parsed.getDay()];
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${dayName} / ${d}-${m}-${y}`;
}

export function getDaysDifferenceFromToday(targetDateStr: string): number | null {
  if (!targetDateStr) return null;
  const clean = targetDateStr.split('T')[0];
  const target = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getInsuranceCountdownLabel(
  reviewDateStr: string,
  lang: PrintLanguage = 'ar'
): {
  label: string;
  tone: 'due' | 'overdue' | 'upcoming';
  days: number;
} {
  const diff = getDaysDifferenceFromToday(reviewDateStr);
  if (diff === null) {
    return {
      label: lang === 'en' ? 'Unspecified' : lang === 'ku' ? 'دیارکری نینە' : 'غير محدد',
      tone: 'upcoming',
      days: 0,
    };
  }
  if (diff === 0) {
    return {
      label: lang === 'en' ? 'Due Today' : lang === 'ku' ? 'ئەڤرۆ دەمێ وێ یە' : 'ينتهي اليوم',
      tone: 'due',
      days: 0,
    };
  }
  if (diff > 0) {
    return {
      label:
        lang === 'en'
          ? `${diff} day(s) left`
          : lang === 'ku'
            ? `${diff} ڕۆژ ماینە`
            : `باقي ${diff} يوم`,
      tone: 'upcoming',
      days: diff,
    };
  }
  const abs = Math.abs(diff);
  return {
    label:
      lang === 'en'
        ? `Overdue by ${abs} day(s)`
        : lang === 'ku'
          ? `${abs} ڕۆژە دەمێ وێ بۆریە`
          : `مستحق منذ ${abs} يوم`,
    tone: 'overdue',
    days: diff,
  };
}

export function formatMoney(amount: number | undefined | null, currency: Currency | string = '$'): string {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: currency === 'IQD' ? 0 : 0,
    maximumFractionDigits: currency === 'IQD' ? 0 : 2,
  });
  return currency === '$' || currency === '€' || currency === '£'
    ? `${currency}${formatted}`
    : `${formatted} ${currency}`;
}
