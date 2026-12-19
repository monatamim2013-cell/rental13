import type {
  AppLanguage,
  Vehicle,
} from '../types/rental';
import {
  FileText,
  Siren,
  Wrench,
} from 'lucide-react';
import {
  formatDateTimeDisplay,
  formatMoney,
  getVehicleDisplayTitle,
} from '../lib/rentalUtils';
import { formatDayDate } from '../lib/dateUtils';
import type { VehicleAccountingMetrics } from '../lib/accountingEngine';
import {
  getLocalizedContractStatus,
  getLocalizedExpenseCategory,
  getLocalizedFineStatus,
  getLocalizedVehicleStatus,
  pickText,
} from '../lib/i18nViews';
import { UnifiedFinancialSummaryChart } from './SimpleBarChart';

export const VEHICLE_REPORT_TEXT: Record<
  AppLanguage,
  {
    title: string;
    vehicleReport: string;
    print: string;
    selectVehicle: string;
    noVehiclesTitle: string;
    noVehiclesDesc: string;
    periodAll: string;
    periodMonth: string;
    periodYear: string;
    fromLbl: string;
    toLbl: string;
    periodLabel: string;
    printedAtLabel: string;
    noData: string;
    collected: string;
    contractedVal: string;
    remaining: string;
    expensesAndFines: string;
    netProfit: string;
    daysUnit: string;
    contractsUnit: string;
    colExpenses: string;
    colOfficeFines: string;
    colRemaining: string;
    vehicleChartTitle: string;
    itemCol: string;
    contractsLedgerTitle: (n: number) => string;
    expensesLedgerTitle: (n: number) => string;
    finesLedgerTitle: (n: number) => string;
    thContractNo: string;
    thLessee: string;
    thPeriod: string;
    thTotal: string;
    thPaid: string;
    thStatus: string;
    thExpenseTitle: string;
    thCategory: string;
    thVendor: string;
    thOdometer: string;
    thFineNo: string;
    thViolationTime: string;
    thReason: string;
    thResponsibility: string;
    officeCustody: string;
    utilizationLbl: string;
    collectionRateLbl: string;
    avgPerDayLbl: string;
    roiLbl: string;
    expenseBreakdownTitle: string;
    formulaHint: string;
  }
> = {
  ar: {
    title: 'التقرير المالي للمركبة',
    vehicleReport: 'التقرير المالي المستقل للمركبة',
    print: 'طباعة',
    selectVehicle: 'المركبة:',
    noVehiclesTitle: 'لا توجد مركبات مضافة بعد',
    noVehiclesDesc: 'أضف مركبة في المستودع أولاً لعرض تقريرها المالي المستقل.',
    periodAll: 'الكل',
    periodMonth: 'هذا الشهر',
    periodYear: 'هذه السنة',
    fromLbl: 'من',
    toLbl: 'إلى',
    periodLabel: 'الفترة',
    printedAtLabel: 'تاريخ الطباعة',
    noData: 'لا توجد سجلات مالية لهذه المركبة في هذه الفترة',
    collected: 'المقبوض',
    contractedVal: 'قيمة العقود',
    remaining: 'المتبقي (الذمم)',
    expensesAndFines: 'المصاريف والغرامات',
    netProfit: 'صافي الربح',
    daysUnit: 'يوم',
    contractsUnit: 'عقد',
    colExpenses: 'المصاريف',
    colOfficeFines: 'غرامات المكتب',
    colRemaining: 'المتبقي',
    vehicleChartTitle: 'الملخص البياني للمركبة',
    itemCol: 'البند',
    contractsLedgerTitle: (n) => `سجل عقود المركبة (${n})`,
    expensesLedgerTitle: (n) => `سجل مصاريف المركبة (${n})`,
    finesLedgerTitle: (n) => `سجل الغرامات المرورية (${n})`,
    thContractNo: 'العقد',
    thLessee: 'المستأجر',
    thPeriod: 'الفترة',
    thTotal: 'الإجمالي',
    thPaid: 'المقبوض',
    thStatus: 'الحالة',
    thExpenseTitle: 'البيان',
    thCategory: 'الفئة',
    thVendor: 'الجهة',
    thOdometer: 'العداد',
    thFineNo: 'الغرامة',
    thViolationTime: 'التوقيت',
    thReason: 'المخالفة',
    thResponsibility: 'المسؤولية',
    officeCustody: 'على المكتب',
    utilizationLbl: 'نسبة التشغيل',
    collectionRateLbl: 'نسبة التحصيل',
    avgPerDayLbl: 'متوسط اليوم',
    roiLbl: 'العائد على القيمة',
    expenseBreakdownTitle: 'توزيع مصاريف المركبة',
    formulaHint: 'المقبوض الفعلي − (مصاريف المركبة + غرامات المكتب) = صافي ربح المركبة',
  },
  ku: {
    title: 'ڕاپۆرتا دارایی یا تورمبێلێ',
    vehicleReport: 'ڕاپۆرتا دارایی یا سەربەخۆ یا تورمبێلێ',
    print: 'چاپکرن',
    selectVehicle: 'تورمبێل:',
    noVehiclesTitle: 'هێشتا چ تورمبێل نەهاتینە زێدەکرن',
    noVehiclesDesc: 'ل پێشیێ تورمبێلەکێ ل کۆگەهێ زێدە بکە دا ڕاپۆرتا وێ یا دارایی بهێتە نیشاندان.',
    periodAll: 'هەمی',
    periodMonth: 'ئەڤ هەیڤە',
    periodYear: 'ئەڤ سالە',
    fromLbl: 'ژ',
    toLbl: 'هەتا',
    periodLabel: 'ماوە',
    printedAtLabel: 'بەروارێ چاپێ',
    noData: 'د ڤی ماوەی دا چ تۆمارێن دارایی بۆ ڤێ تورمبێلێ نینن',
    collected: 'وەرگرتی',
    contractedVal: 'بهایێ گرێبەستان',
    remaining: 'مای',
    expensesAndFines: 'خەرجی و غەرامە',
    netProfit: 'قازانجێ صافی',
    daysUnit: 'ڕۆژ',
    contractsUnit: 'گرێبەست',
    colExpenses: 'خەرجی',
    colOfficeFines: 'غەراما نڤێسینگەهێ',
    colRemaining: 'مای',
    vehicleChartTitle: 'گرافێ دارایی یێ تورمبێلێ',
    itemCol: 'بڕگە',
    contractsLedgerTitle: (n) => `تۆمارا گرێبەستێن تورمبێلێ (${n})`,
    expensesLedgerTitle: (n) => `تۆمارا خەرجیێن تورمبێلێ (${n})`,
    finesLedgerTitle: (n) => `تۆمارا غەرامێن تورمبێلێ (${n})`,
    thContractNo: 'گرێبەست',
    thLessee: 'کرێگر',
    thPeriod: 'ماوە',
    thTotal: 'گشتى',
    thPaid: 'وەرگرتی',
    thStatus: 'ڕەوش',
    thExpenseTitle: 'وەسف',
    thCategory: 'جۆر',
    thVendor: 'جهـ',
    thOdometer: 'کیلۆمەتر',
    thFineNo: 'غەرامە',
    thViolationTime: 'دەم',
    thReason: 'سەرپێچی',
    thResponsibility: 'بەرپرسیاری',
    officeCustody: 'نڤێسینگەهـ',
    utilizationLbl: 'ڕێژا کارپێکرنێ',
    collectionRateLbl: 'ڕێژا وەرگرتنێ',
    avgPerDayLbl: 'تێکرایا ڕۆژێ',
    roiLbl: 'قازانج ژ بهايێ',
    expenseBreakdownTitle: 'دابەشکرنا خەرجیێن تورمبێلێ',
    formulaHint: 'وەرگرتیێ راستەقینە − (خەرجیا تورمبێلێ + غەراما نڤێسینگەهێ) = قازانجێ صافی',
  },
  en: {
    title: 'Vehicle Financial Report',
    vehicleReport: 'Independent Vehicle Financial Summary',
    print: 'Print',
    selectVehicle: 'Vehicle:',
    noVehiclesTitle: 'No vehicles added yet',
    noVehiclesDesc: 'Add a vehicle in the warehouse first to view its independent financial report.',
    periodAll: 'All Time',
    periodMonth: 'This Month',
    periodYear: 'This Year',
    fromLbl: 'From',
    toLbl: 'To',
    periodLabel: 'Period',
    printedAtLabel: 'Printed On',
    noData: 'No financial records for this vehicle in this period',
    collected: 'Collected',
    contractedVal: 'Contracted',
    remaining: 'Receivables',
    expensesAndFines: 'Expenses & Fines',
    netProfit: 'Net Profit',
    daysUnit: 'd',
    contractsUnit: 'contracts',
    colExpenses: 'Expenses',
    colOfficeFines: 'Office Fines',
    colRemaining: 'Due',
    vehicleChartTitle: 'Vehicle Visual Summary',
    itemCol: 'Item',
    contractsLedgerTitle: (n) => `Vehicle Contracts (${n})`,
    expensesLedgerTitle: (n) => `Vehicle Expenses (${n})`,
    finesLedgerTitle: (n) => `Vehicle Traffic Fines (${n})`,
    thContractNo: 'Contract',
    thLessee: 'Lessee',
    thPeriod: 'Period',
    thTotal: 'Total',
    thPaid: 'Paid',
    thStatus: 'Status',
    thExpenseTitle: 'Title',
    thCategory: 'Category',
    thVendor: 'Vendor',
    thOdometer: 'Odometer',
    thFineNo: 'Fine #',
    thViolationTime: 'Time',
    thReason: 'Violation',
    thResponsibility: 'Liability',
    officeCustody: 'Office',
    utilizationLbl: 'Utilization',
    collectionRateLbl: 'Collection',
    avgPerDayLbl: 'Avg / Day',
    roiLbl: 'Asset ROI',
    expenseBreakdownTitle: 'Vehicle Expense Breakdown',
    formulaHint: 'Collected Cash − (Vehicle Expenses + Office Fines) = Vehicle Net Profit',
  },
};

interface SingleVehicleReportBodyProps {
  vehicle: Vehicle;
  metricsList: VehicleAccountingMetrics[];
  lang: AppLanguage;
}

export function SingleVehicleReportBody({
  vehicle,
  metricsList,
  lang,
}: SingleVehicleReportBodyProps) {
  const tx = pickText(lang, VEHICLE_REPORT_TEXT);
  const activeMetrics = metricsList.length > 0 ? metricsList : [];
  const totalContracts = activeMetrics.reduce((s, m) => s + m.contractsCount, 0);
  const totalRentedDays = activeMetrics.reduce((s, m) => s + m.rentedDays, 0);

  const uniqueContracts = Array.from(
    new Map(activeMetrics.flatMap((m) => m.contractItems).map((c) => [c.id, c])).values()
  ).sort((a, b) => Number(b.contractNo || 0) - Number(a.contractNo || 0));

  const uniqueExpenses = Array.from(
    new Map(activeMetrics.flatMap((m) => m.expenseItems).map((e) => [e.id, e])).values()
  );

  const uniqueFines = Array.from(
    new Map(activeMetrics.flatMap((m) => m.fineItems).map((f) => [f.id, f])).values()
  );

  return (
    <div className="space-y-4">
      {/* Clean Vehicle Identity Bar */}
      <div className="card-custom p-4 bg-[var(--theme-surface-light)] border border-[var(--theme-accent-primary)]/40 flex flex-wrap items-center justify-between gap-3 print-report-avoid-break">
        <div className="space-y-1">
          <div className="text-[11px] font-extrabold text-[var(--theme-accent-primary)]">
            {tx.vehicleReport}
          </div>
          <div className="font-display text-lg font-extrabold flex flex-wrap items-center gap-2">
            <span>{getVehicleDisplayTitle(vehicle)}</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 print:bg-slate-900 print:text-white text-xs font-mono-num">
              {vehicle.regNo}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="hotel-subtle-box px-3 py-1.5 font-bold">
            {getLocalizedVehicleStatus(vehicle.status, lang)}
          </div>
          <div className="hotel-subtle-box px-3 py-1.5 font-mono-num font-bold">
            {totalContracts} {tx.contractsUnit}
          </div>
          <div className="hotel-subtle-box px-3 py-1.5 font-mono-num font-bold">
            {totalRentedDays} {tx.daysUnit}
          </div>
        </div>
      </div>

      {activeMetrics.length === 0 ? (
        <div className="card-custom p-8 text-center text-sm text-[var(--theme-text-muted)]">
          {tx.noData}
        </div>
      ) : (
        <>
          {/* 4 Clean KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print-report-avoid-break">
            <div className="card-custom p-3.5 sm:p-4 space-y-1">
              <div className="text-xs opacity-70 font-bold">{tx.contractedVal}</div>
              <div className="space-y-0.5">
                {activeMetrics.map((m) => (
                  <div
                    key={m.currency}
                    className="font-mono-num text-base sm:text-lg font-extrabold text-sky-600 dark:text-sky-400"
                  >
                    {formatMoney(m.contractedAmount, m.currency)}
                  </div>
                ))}
              </div>
              {activeMetrics.some((m) => m.remainingAmount > 0) && (
                <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  {tx.remaining}:{' '}
                  <span className="font-mono-num">
                    {activeMetrics
                      .filter((m) => m.remainingAmount > 0)
                      .map((m) => formatMoney(m.remainingAmount, m.currency))
                      .join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <div className="card-custom p-3.5 sm:p-4 space-y-1">
              <div className="text-xs opacity-70 font-bold">{tx.collected}</div>
              <div className="space-y-0.5">
                {activeMetrics.map((m) => (
                  <div
                    key={m.currency}
                    className="font-mono-num text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400"
                  >
                    {formatMoney(m.collectedAmount, m.currency)}
                  </div>
                ))}
              </div>
            </div>

            <div className="card-custom p-3.5 sm:p-4 space-y-1">
              <div className="text-xs opacity-70 font-bold">{tx.expensesAndFines}</div>
              <div className="space-y-0.5">
                {activeMetrics.map((m) => (
                  <div
                    key={m.currency}
                    className="font-mono-num text-base sm:text-lg font-extrabold text-rose-600 dark:text-rose-400"
                  >
                    {formatMoney(m.totalOutflow, m.currency)}
                  </div>
                ))}
              </div>
              {activeMetrics.some((m) => m.expensesAmount > 0 || m.officeFinesAmount > 0) && (
                <div className="text-[11px] text-[var(--theme-text-muted)]">
                  {tx.colExpenses}:{' '}
                  <span className="font-mono-num">
                    {activeMetrics.map((m) => formatMoney(m.expensesAmount, m.currency)).join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <div className="card-custom p-3.5 sm:p-4 space-y-1 border-[var(--theme-accent-primary)] bg-[var(--theme-surface-light)]">
              <div className="text-xs font-extrabold text-[var(--theme-heading)]">{tx.netProfit}</div>
              <div className="space-y-0.5">
                {activeMetrics.map((m) => (
                  <div
                    key={m.currency}
                    className={`font-mono-num text-base sm:text-xl font-extrabold ${
                      m.netProfitCollected >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatMoney(m.netProfitCollected, m.currency)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Efficiency & Expense Breakdown Strip */}
          {(() => {
            const primaryM = activeMetrics[0];
            if (!primaryM) return null;
            const maxUtilPct = Math.round(Math.max(...activeMetrics.map((m) => m.utilizationRatePct)));
            const avgCollectionPct = Math.round(primaryM.collectionRatePct);
            const expCats = activeMetrics.flatMap((m) =>
              m.expenseByCategory.map((c) => ({ ...c, currency: m.currency }))
            );
            return (
              <div className="space-y-3 print-report-avoid-break">
                <div className="hotel-subtle-box p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="opacity-70 font-bold">{tx.utilizationLbl}: </span>
                      <span className="font-mono-num font-extrabold text-sky-600 dark:text-sky-400">
                        {maxUtilPct}%
                      </span>
                    </div>
                    <div>
                      <span className="opacity-70 font-bold">{tx.collectionRateLbl}: </span>
                      <span className="font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400">
                        {avgCollectionPct}%
                      </span>
                    </div>
                    {primaryM.avgRevenuePerDay > 0 && (
                      <div>
                        <span className="opacity-70 font-bold">{tx.avgPerDayLbl}: </span>
                        <span className="font-mono-num font-extrabold">
                          {formatMoney(Math.round(primaryM.avgRevenuePerDay), primaryM.currency)}
                        </span>
                      </div>
                    )}
                    {primaryM.assetRoiCashPct !== null && (
                      <div>
                        <span className="opacity-70 font-bold">{tx.roiLbl}: </span>
                        <span
                          className={`font-mono-num font-extrabold ${
                            primaryM.assetRoiCashPct >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {Math.round(primaryM.assetRoiCashPct * 10) / 10}%
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] opacity-75">{tx.formulaHint}</span>
                </div>

                {expCats.length > 0 && (
                  <div className="card-custom p-3.5 sm:p-4 space-y-2.5">
                    <div className="text-xs font-extrabold text-[var(--theme-heading)] border-b border-[var(--theme-border-soft)] pb-1.5">
                      {tx.expenseBreakdownTitle}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {expCats.map((cat) => (
                        <div key={`${cat.category}_${cat.currency}`} className="hotel-subtle-box p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold truncate">
                              {getLocalizedExpenseCategory(cat.category, lang)} ({cat.count})
                            </span>
                            <span className="font-mono-num font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                              {formatMoney(cat.amount, cat.currency)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--app-surface-muted)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-rose-500"
                              style={{ width: `${Math.max(4, Math.round(cat.sharePct))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Multi-currency comparison table only when vehicle operates in >1 currency */}
          {activeMetrics.length > 1 && (
            <div className="card-custom overflow-hidden print-report-avoid-break">
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-start">
                  <thead className="bg-[#0f172a] text-white">
                    <tr>
                      <th className="py-2 px-4">{tx.itemCol}</th>
                      {activeMetrics.map((m) => (
                        <th key={m.currency} className="py-2 px-4 text-end font-mono-num font-extrabold">
                          {m.currency}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    <tr>
                      <td className="py-2 px-4 font-semibold">{tx.contractedVal}</td>
                      {activeMetrics.map((m) => (
                        <td key={m.currency} className="py-2 px-4 text-end font-mono-num font-bold text-sky-600">
                          {formatMoney(m.contractedAmount, m.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 px-4 font-semibold">{tx.collected}</td>
                      {activeMetrics.map((m) => (
                        <td key={m.currency} className="py-2 px-4 text-end font-mono-num font-bold text-emerald-600">
                          {formatMoney(m.collectedAmount, m.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 px-4">{tx.remaining}</td>
                      {activeMetrics.map((m) => (
                        <td key={m.currency} className="py-2 px-4 text-end font-mono-num font-bold text-amber-600">
                          {formatMoney(m.remainingAmount, m.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 px-4">{tx.colExpenses}</td>
                      {activeMetrics.map((m) => (
                        <td key={m.currency} className="py-2 px-4 text-end font-mono-num text-rose-600">
                          {formatMoney(m.expensesAmount, m.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 px-4">{tx.colOfficeFines}</td>
                      {activeMetrics.map((m) => (
                        <td key={m.currency} className="py-2 px-4 text-end font-mono-num text-rose-600">
                          {formatMoney(m.officeFinesAmount, m.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[var(--theme-surface-tint)] font-extrabold">
                      <td className="py-2.5 px-4">{tx.netProfit}</td>
                      {activeMetrics.map((m) => (
                        <td
                          key={m.currency}
                          className={`py-2.5 px-4 text-end font-mono-num ${
                            m.netProfitCollected >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {formatMoney(m.netProfitCollected, m.currency)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Compact Unified Chart */}
          <div className="print-report-avoid-break">
            <UnifiedFinancialSummaryChart
              title={tx.vehicleChartTitle}
              lang={lang}
              series={activeMetrics.map((m) => ({
                currency: m.currency,
                totalContracts: m.contractedAmount,
                collected: m.collectedAmount,
                expensesAndFines: m.totalOutflow,
                netProfit: m.netProfitCollected,
              }))}
            />
          </div>

          {/* 1. Vehicle Contracts Ledger */}
          {uniqueContracts.length > 0 && (
            <div className="card-custom overflow-hidden">
              <div className="px-4 py-2.5 bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] flex items-center gap-2 text-xs font-extrabold">
                <FileText className="w-4 h-4 text-sky-500" />
                <span>{tx.contractsLedgerTitle(uniqueContracts.length)}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)]">
                    <tr>
                      <th className="py-2 px-3">{tx.thContractNo}</th>
                      <th className="py-2 px-3">{tx.thLessee}</th>
                      <th className="py-2 px-3">{tx.thPeriod}</th>
                      <th className="py-2 px-3 text-end">{tx.thTotal}</th>
                      <th className="py-2 px-3 text-end">{tx.thPaid}</th>
                      <th className="py-2 px-3 text-end">{tx.colRemaining}</th>
                      <th className="py-2 px-3 text-center">{tx.thStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {uniqueContracts.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 px-3 font-mono-num font-bold">#{c.contractNo}</td>
                        <td className="py-2 px-3 font-semibold">{c.lesseeName}</td>
                        <td className="py-2 px-3 font-mono-num text-[11px]">
                          {formatDayDate(c.startDateTime, lang)} — {formatDayDate(c.endDateTime, lang)}
                        </td>
                        <td className="py-2 px-3 text-end font-mono-num font-bold">
                          {formatMoney(Number(c.totalAmount || 0), c.currency)}
                        </td>
                        <td className="py-2 px-3 text-end font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(Number(c.paidAmount || 0), c.currency)}
                        </td>
                        <td className="py-2 px-3 text-end font-mono-num text-amber-600 dark:text-amber-400">
                          {formatMoney(Number(c.remainingAmount || 0), c.currency)}
                        </td>
                        <td className="py-2 px-3 text-center font-bold">
                          {getLocalizedContractStatus(c.status, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. Vehicle Expenses Ledger */}
          {uniqueExpenses.length > 0 && (
            <div className="card-custom overflow-hidden">
              <div className="px-4 py-2.5 bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] flex items-center gap-2 text-xs font-extrabold">
                <Wrench className="w-4 h-4 text-rose-500" />
                <span>{tx.expensesLedgerTitle(uniqueExpenses.length)}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)]">
                    <tr>
                      <th className="py-2 px-3">{tx.thPeriod}</th>
                      <th className="py-2 px-3">{tx.thCategory}</th>
                      <th className="py-2 px-3">{tx.thExpenseTitle}</th>
                      <th className="py-2 px-3">{tx.thVendor}</th>
                      <th className="py-2 px-3">{tx.thOdometer}</th>
                      <th className="py-2 px-3 text-end">{tx.colExpenses}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {uniqueExpenses.map((e) => (
                      <tr key={e.id}>
                        <td className="py-2 px-3 font-mono-num">{formatDayDate(e.expenseDate, lang)}</td>
                        <td className="py-2 px-3">{getLocalizedExpenseCategory(e.category, lang)}</td>
                        <td className="py-2 px-3 font-semibold">{e.title}</td>
                        <td className="py-2 px-3 opacity-80">{e.vendor || '—'}</td>
                        <td className="py-2 px-3 font-mono-num">
                          {e.odometer ? `${e.odometer.toLocaleString()} km` : '—'}
                        </td>
                        <td className="py-2 px-3 text-end font-mono-num font-bold text-rose-600 dark:text-rose-400">
                          {formatMoney(Number(e.amount || 0), e.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. Vehicle Traffic Fines Ledger */}
          {uniqueFines.length > 0 && (
            <div className="card-custom overflow-hidden">
              <div className="px-4 py-2.5 bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] flex items-center gap-2 text-xs font-extrabold">
                <Siren className="w-4 h-4 text-amber-500" />
                <span>{tx.finesLedgerTitle(uniqueFines.length)}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)]">
                    <tr>
                      <th className="py-2 px-3">{tx.thFineNo}</th>
                      <th className="py-2 px-3">{tx.thViolationTime}</th>
                      <th className="py-2 px-3">{tx.thReason}</th>
                      <th className="py-2 px-3">{tx.thResponsibility}</th>
                      <th className="py-2 px-3">{tx.thStatus}</th>
                      <th className="py-2 px-3 text-end">{tx.colOfficeFines}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border-soft)]">
                    {uniqueFines.map((f) => {
                      const isOffice =
                        f.responsibility === 'office_custody' || f.status === 'paid_by_office';
                      return (
                        <tr key={f.id}>
                          <td className="py-2 px-3 font-mono-num font-bold">#{f.fineNo}</td>
                          <td className="py-2 px-3 font-mono-num">
                            {formatDateTimeDisplay(f.violationDate, f.violationTime, lang)}
                          </td>
                          <td className="py-2 px-3">{f.reason || '—'}</td>
                          <td className="py-2 px-3 font-bold">
                            {isOffice ? (
                              <span className="text-rose-600 dark:text-rose-400">{tx.officeCustody}</span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {f.matchedCustomerName} (#{f.matchedContractNo})
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3">{getLocalizedFineStatus(f.status, lang)}</td>
                          <td className="py-2 px-3 text-end font-mono-num font-bold">
                            {formatMoney(Number(f.amount || 0), f.currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
