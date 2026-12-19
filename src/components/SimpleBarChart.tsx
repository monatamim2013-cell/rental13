import type { AppLanguage, Currency } from '../types/rental';
import { formatMoney } from '../lib/rentalUtils';

export interface UnifiedCurrencySeries {
  currency: Currency;
  totalContracts: number;
  collected: number;
  expensesAndFines: number;
  netProfit: number;
}

const CURRENCY_VISUAL_COLOR: Record<Currency, string> = {
  $: '#2563eb',
  IQD: '#059669',
  '€': '#d97706',
  '£': '#7c3aed',
};

// Visual weight only (used strictly to keep multi-currency slices & bars balanced; exact figures always print verbatim).
function toVisualWeight(amount: number, currency: Currency): number {
  const abs = Math.abs(Number(amount) || 0);
  if (currency === 'IQD') return abs / 1500;
  if (currency === '€') return abs * 1.08;
  if (currency === '£') return abs * 1.26;
  return abs;
}

const CHART_TEXT: Record<
  AppLanguage,
  {
    title: string;
    donutAllCurrencies: string;
    donutSingleCurrency: string;
    currenciesWord: string;
    totalContracts: string;
    collected: string;
    expensesAndFines: string;
    netProfit: string;
    netWord: string;
    noData: string;
  }
> = {
  ar: {
    title: 'الملخص البياني',
    donutAllCurrencies: 'توزيع المبالغ',
    donutSingleCurrency: 'المقبوض والمصاريف',
    currenciesWord: 'عملات',
    totalContracts: 'إجمالي العقود',
    collected: 'المقبوض',
    expensesAndFines: 'المصاريف والغرامات',
    netProfit: 'صافي الربح',
    netWord: 'الصافي',
    noData: 'لا توجد أرقام بعد',
  },
  ku: {
    title: 'پوختەیا گرافێ',
    donutAllCurrencies: 'دابه شكرنا كوژمان',
    donutSingleCurrency: 'وەرگرتی و خەرجی',
    currenciesWord: 'دراڤ',
    totalContracts: 'گشتیێ گرێبەستان',
    collected: 'وەرگرتیێ راستەقینە',
    expensesAndFines: 'خەرجی و غەرامە',
    netProfit: 'قازانجێ صافی',
    netWord: 'صافی',
    noData: 'زانیاری نینن',
  },
  en: {
    title: 'Visual Summary',
    donutAllCurrencies: 'All Currencies',
    donutSingleCurrency: 'Income vs Costs',
    currenciesWord: 'Curr.',
    totalContracts: 'Total Contracts',
    collected: 'Collected',
    expensesAndFines: 'Expenses & Fines',
    netProfit: 'Net Profit',
    netWord: 'Net',
    noData: 'No figures yet',
  },
};

interface DonutSegment {
  key: string;
  label: string;
  weight: number;
  color: string;
}

function buildDonutArcs(segments: DonutSegment[], radius: number) {
  const circumference = 2 * Math.PI * radius;
  const active = segments.filter((s) => s.weight > 0);
  const total = active.reduce((sum, s) => sum + s.weight, 0);

  if (total <= 0) {
    return [];
  }

  // Enforce at least 6% visual arc when >1 segments so smaller active currencies remain visible
  const minFrac = active.length > 1 ? 0.06 : 0;
  const rawFracs = active.map((s) => Math.max(minFrac, s.weight / total));
  const fracSum = rawFracs.reduce((a, b) => a + b, 0);

  let accumulated = 0;
  return active.map((seg, i) => {
    const frac = rawFracs[i] / fracSum;
    const dashLen = frac * circumference;
    const offset = -accumulated * circumference;
    accumulated += frac;
    return {
      ...seg,
      dashArray: `${dashLen} ${circumference}`,
      dashOffset: offset,
    };
  });
}

export function UnifiedFinancialSummaryChart({
  title,
  series,
  lang = 'ar',
}: {
  title?: string;
  series: UnifiedCurrencySeries[];
  lang?: AppLanguage;
}) {
  const tx = CHART_TEXT[lang];
  const validSeries = series.filter(
    (s) =>
      Math.abs(s.totalContracts) > 0 ||
      Math.abs(s.collected) > 0 ||
      Math.abs(s.expensesAndFines) > 0 ||
      Math.abs(s.netProfit) > 0
  );

  if (validSeries.length === 0) {
    return null;
  }

  const isMultiCurrency = validSeries.length > 1;
  const single = !isMultiCurrency ? validSeries[0] : null;

  // Donut construction
  const radius = 40;
  const donutSegments: DonutSegment[] = isMultiCurrency
    ? validSeries.map((s) => ({
        key: s.currency,
        label: s.currency,
        weight: Math.max(
          0.01,
          toVisualWeight(Math.max(s.collected, s.totalContracts, s.expensesAndFines), s.currency)
        ),
        color: CURRENCY_VISUAL_COLOR[s.currency] || '#2563eb',
      }))
    : [
        {
          key: 'collected',
          label: tx.collected,
          weight: Math.max(0, single?.collected || 0),
          color: '#10b981',
        },
        {
          key: 'expenses',
          label: tx.expensesAndFines,
          weight: Math.max(0, single?.expensesAndFines || 0),
          color: '#f43f5e',
        },
      ];

  const arcs = buildDonutArcs(donutSegments, radius);

  const singleProfitPct = single
    ? single.collected > 0
      ? Math.round((single.netProfit / single.collected) * 100)
      : single.expensesAndFines > 0
        ? -100
        : 0
    : 0;

  return (
    <div className="card-custom p-3.5 sm:p-4 space-y-3 [print-color-adjust:exact]">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--theme-border-soft)]">
        <div className="font-display text-xs sm:text-sm font-extrabold text-[var(--theme-heading)] truncate">
          {title || tx.title}
        </div>
        <div className="text-[11px] font-mono-num font-bold text-[var(--theme-text-muted)] shrink-0">
          {validSeries.map((s) => s.currency).join(' · ')}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-8 py-1">
        {/* Unified Donut Circle */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--app-surface-muted)"
              strokeWidth="13"
            />
            {arcs.map((arc) => (
              <circle
                key={arc.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth="13"
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            {isMultiCurrency ? (
              <>
                <span className="font-mono-num text-base font-extrabold leading-none">
                  {validSeries.length}
                </span>
                <span className="text-[10px] font-bold text-[var(--theme-text-muted)] mt-0.5">
                  {tx.currenciesWord}
                </span>
              </>
            ) : (
              <>
                <span
                  dir="ltr"
                  className={`font-mono-num text-sm font-extrabold leading-none ${
                    singleProfitPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {singleProfitPct}%
                </span>
                <span className="text-[10px] font-bold text-[var(--theme-text-muted)] mt-0.5">
                  {single?.currency}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Donut Legend */}
        <div className="w-full sm:w-auto sm:min-w-[220px] max-w-sm space-y-2 text-xs">
          <div className="text-[11px] font-bold text-[var(--theme-text-muted)]">
            {isMultiCurrency ? tx.donutAllCurrencies : tx.donutSingleCurrency}
          </div>
          {isMultiCurrency ? (
            <div className="space-y-1.5">
              {validSeries.map((s) => (
                <div key={s.currency} className="flex items-start justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 font-mono-num font-extrabold shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CURRENCY_VISUAL_COLOR[s.currency] || '#2563eb' }}
                    />
                    <span>{s.currency}</span>
                  </span>
                  <div className="text-end min-w-0">
                    <div className="font-mono-num font-extrabold leading-tight truncate">
                      {formatMoney(s.collected, s.currency)}
                    </div>
                    <div
                      className={`text-[10px] font-mono-num font-bold leading-tight truncate ${
                        s.netProfit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.netWord}: {formatMoney(s.netProfit, s.currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : single ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 shrink-0" />
                  <span>{tx.collected}</span>
                </span>
                <span className="font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(single.collected, single.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 shrink-0" />
                  <span>{tx.expensesAndFines}</span>
                </span>
                <span className="font-mono-num font-extrabold text-rose-600 dark:text-rose-400">
                  {formatMoney(single.expensesAndFines, single.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-[var(--theme-border-soft)]">
                <span className="text-[11px] font-extrabold">{tx.netProfit}</span>
                <span
                  className={`font-mono-num font-extrabold ${
                    single.netProfit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(single.netProfit, single.currency)}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
