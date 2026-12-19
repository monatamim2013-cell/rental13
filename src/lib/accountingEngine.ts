import type {
  Contract,
  Currency,
  Expense,
  OfficeSettings,
  TrafficFine,
  Vehicle,
} from '../types/rental';
import { CURRENCIES } from '../types/rental';
import {
  combineDateTimeMs,
  extractDatePart,
  getVehicleDisplayTitle,
  todayIsoDate,
} from './rentalUtils';

export const CURRENCY_ORDER: Currency[] = CURRENCIES.map((c) => c.value);

export interface AccountingDateRange {
  fromDate?: string;
  toDate?: string;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  count: number;
  sharePct: number;
}

export interface VehicleAccountingMetrics {
  vehicleId: string;
  code: string;
  regNo: string;
  vehicleLabel: string;
  currency: Currency;
  assetValue: number;
  contractsCount: number;
  activeContractsCount: number;
  completedContractsCount: number;
  swapTouchCount: number;
  rentedDays: number;
  periodDays: number;
  utilizationRatePct: number;
  contractedAmount: number;
  collectedAmount: number;
  remainingAmount: number;
  collectionRatePct: number;
  expensesAmount: number;
  officeFinesAmount: number;
  totalOutflow: number;
  expenseByCategory: CategoryBreakdownItem[];
  netProfitCollected: number;
  netProfitContracted: number;
  profitMarginPct: number;
  avgRevenuePerContract: number;
  avgRevenuePerDay: number;
  costPerDay: number;
  netProfitPerDay: number;
  assetRoiCashPct: number | null;
  assetRoiAccrualPct: number | null;
  heldDepositsAmount: number;
  customerFinesCount: number;
  customerFinesAmount: number;
  officeFinesCount: number;
  contractItems: Contract[];
  expenseItems: Expense[];
  fineItems: TrafficFine[];
}

export interface FleetAccountingReport {
  vehicleRows: VehicleAccountingMetrics[];
  totalsByCurrency: {
    currency: Currency;
    contractsCount: number;
    rentedDays: number;
    contractedAmount: number;
    collectedAmount: number;
    remainingAmount: number;
    expensesAmount: number;
    officeFinesAmount: number;
    totalOutflow: number;
    netProfitCollected: number;
    netProfitContracted: number;
    collectionRatePct: number;
    profitMarginPct: number;
  }[];
  activeCurrencies: Currency[];
  generalRows: {
    currency: Currency;
    expenses: number;
    fines: number;
    total: number;
  }[];
  periodDays: number;
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

export function parseAssetValue(raw?: string | number | null): number {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : 0;
  const normalized = normalizeDigits(String(raw || '')).replace(/,/g, '');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return 0;
  const val = Number(match[0]);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function inDateRange(isoOrDateTime: string | undefined, range?: AccountingDateRange): boolean {
  if (!range || (!range.fromDate && !range.toDate)) return true;
  const d = extractDatePart(isoOrDateTime);
  if (!d) return false;
  if (range.fromDate && d < range.fromDate) return false;
  if (range.toDate && d > range.toDate) return false;
  return true;
}

function daysBetweenDates(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T00:00:00`).getTime();
  const e = new Date(`${endIso}T23:59:59`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.max(1, Math.round((e - s) / 86_400_000));
}

function buildCategoryBreakdown(
  items: { category: string; amount: number }[],
  totalAmount: number
): CategoryBreakdownItem[] {
  const map = new Map<string, { amount: number; count: number }>();
  for (const item of items) {
    const cat = (item.category || 'office').trim() || 'office';
    const cur = map.get(cat) || { amount: 0, count: 0 };
    cur.amount += item.amount;
    cur.count += 1;
    map.set(cat, cur);
  }
  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      amount: v.amount,
      count: v.count,
      sharePct: totalAmount > 0 ? (v.amount / totalAmount) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

function computeContractBilledDays(c: Contract): number {
  const dur = Math.max(0, Number(c.durationCount) || 0);
  if (dur > 0) {
    return c.rentalMode === 'hours' ? Math.max(0.1, dur / 24) : dur;
  }
  const sMs = combineDateTimeMs(c.startDateTime, c.startTime, '00:00:00');
  const endRef =
    c.status === 'completed' && c.actualReturnDateTime ? c.actualReturnDateTime : c.endDateTime;
  const endTimeRef =
    c.status === 'completed' && c.actualReturnDateTime ? c.actualReturnTime : c.endTime;
  const eMs = combineDateTimeMs(endRef, endTimeRef, '23:59:59');
  if (!Number.isNaN(sMs) && !Number.isNaN(eMs) && eMs >= sMs) {
    return Math.max(1, (eMs - sMs) / 86_400_000);
  }
  return 1;
}

function computeVehicleCustodyDaysOnContract(
  c: Contract,
  vehicleId: string,
  rangeStartMs: number | null,
  rangeEndMs: number | null
): number {
  const cStartMs = combineDateTimeMs(c.startDateTime, c.startTime, '00:00:00');
  const cEndMs =
    c.status === 'completed' && c.actualReturnDateTime
      ? combineDateTimeMs(c.actualReturnDateTime, c.actualReturnTime, '23:59:59')
      : combineDateTimeMs(c.endDateTime, c.endTime, '23:59:59');

  if (Number.isNaN(cStartMs) || Number.isNaN(cEndMs) || cEndMs < cStartMs) {
    return c.vehicleId === vehicleId ? computeContractBilledDays(c) : 0;
  }

  const clampWindow = (segStart: number, segEnd: number): number => {
    const a = rangeStartMs !== null ? Math.max(segStart, rangeStartMs) : segStart;
    const b = rangeEndMs !== null ? Math.min(segEnd, rangeEndMs) : segEnd;
    if (b <= a) return 0;
    return (b - a) / 86_400_000;
  };

  const swaps = [...(c.swapHistory || [])]
    .map((s) => ({
      ...s,
      swapMs: combineDateTimeMs(s.swappedAtDate, s.swappedAtTime, '00:00:00'),
    }))
    .filter((s) => !Number.isNaN(s.swapMs))
    .sort((a, b) => a.swapMs - b.swapMs);

  if (swaps.length === 0) {
    if (c.vehicleId !== vehicleId) return 0;
    if (rangeStartMs === null && rangeEndMs === null) {
      return computeContractBilledDays(c);
    }
    return clampWindow(cStartMs, cEndMs);
  }

  let totalDays = 0;
  let cursorMs = cStartMs;
  for (const sw of swaps) {
    const segEndMs = Math.max(cursorMs, Math.min(cEndMs, sw.swapMs));
    if (sw.fromVehicleId === vehicleId) {
      totalDays += clampWindow(cursorMs, segEndMs);
    }
    cursorMs = segEndMs;
  }
  if (c.vehicleId === vehicleId && cursorMs <= cEndMs) {
    totalDays += clampWindow(cursorMs, cEndMs);
  }
  return totalDays;
}

/**
 * Computes rigorous per-vehicle financial performance, utilization, ROI %,
 * expense breakdowns, fines exposure, and sub-ledgers.
 */
export function computeFleetAccountingReport(params: {
  office: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  expenses: Expense[];
  fines: TrafficFine[];
  selectedVehicleId?: string;
  dateRange?: AccountingDateRange;
}): FleetAccountingReport {
  const {
    office,
    vehicles,
    contracts,
    expenses,
    fines,
    selectedVehicleId = 'all',
    dateRange,
  } = params;
  const defaultCurrency: Currency = office.currency || '$';
  const isAll = selectedVehicleId === 'all';

  const vehMap = new Map<string, Vehicle>();
  for (const v of vehicles) vehMap.set(v.id, v);

  // Determine analysis window for Utilization %
  const nonCancelledContracts = contracts.filter((c) => c.status !== 'cancelled');
  const allDates = [
    ...nonCancelledContracts.map((c) => extractDatePart(c.startDateTime)),
    ...expenses.map((e) => extractDatePart(e.expenseDate)),
    ...fines.map((f) => extractDatePart(f.violationDate)),
  ]
    .filter(Boolean)
    .sort();

  const effectiveStartIso =
    dateRange?.fromDate || allDates[0] || todayIsoDate();
  const effectiveEndIso =
    dateRange?.toDate || todayIsoDate();
  const periodDays = daysBetweenDates(effectiveStartIso, effectiveEndIso);
  const rangeStartMs = dateRange?.fromDate
    ? combineDateTimeMs(dateRange.fromDate, '00:00:00')
    : null;
  const rangeEndMs = dateRange?.toDate
    ? combineDateTimeMs(dateRange.toDate, '23:59:59')
    : null;

  const filteredContracts = nonCancelledContracts.filter((c) =>
    inDateRange(c.startDateTime, dateRange)
  );
  const filteredExpenses = expenses.filter((e) => inDateRange(e.expenseDate, dateRange));
  const filteredFines = fines.filter((f) => inDateRange(f.violationDate, dateRange));

  const rowMap = new Map<string, VehicleAccountingMetrics>();
  const ensureVehCur = (
    vId: string,
    cur: Currency,
    fallbackLabel?: string,
    fallbackReg?: string
  ): VehicleAccountingMetrics => {
    const key = `${vId}__${cur}`;
    const existing = rowMap.get(key);
    if (existing) return existing;
    const veh = vehMap.get(vId);
    const created: VehicleAccountingMetrics = {
      vehicleId: vId,
      code: veh?.code || veh?.regNo || fallbackReg || '—',
      regNo: veh?.regNo || fallbackReg || '—',
      vehicleLabel: veh ? getVehicleDisplayTitle(veh) : fallbackLabel || '—',
      currency: cur,
      assetValue: parseAssetValue(veh?.vehicleValue),
      contractsCount: 0,
      activeContractsCount: 0,
      completedContractsCount: 0,
      swapTouchCount: 0,
      rentedDays: 0,
      periodDays,
      utilizationRatePct: 0,
      contractedAmount: 0,
      collectedAmount: 0,
      remainingAmount: 0,
      collectionRatePct: 100,
      expensesAmount: 0,
      officeFinesAmount: 0,
      totalOutflow: 0,
      expenseByCategory: [],
      netProfitCollected: 0,
      netProfitContracted: 0,
      profitMarginPct: 0,
      avgRevenuePerContract: 0,
      avgRevenuePerDay: 0,
      costPerDay: 0,
      netProfitPerDay: 0,
      assetRoiCashPct: null,
      assetRoiAccrualPct: null,
      heldDepositsAmount: 0,
      customerFinesCount: 0,
      customerFinesAmount: 0,
      officeFinesCount: 0,
      contractItems: [],
      expenseItems: [],
      fineItems: [],
    };
    rowMap.set(key, created);
    return created;
  };

  // Ensure a selected vehicle ALWAYS has at least a baseline dossier card in its default currency
  if (!isAll) {
    const selectedVeh = vehMap.get(selectedVehicleId);
    if (selectedVeh) {
      ensureVehCur(selectedVeh.id, selectedVeh.defaultCurrency || defaultCurrency);
    }
  }

  const generalOutflow = new Map<Currency, { expenses: number; fines: number }>();
  const ensureGeneral = (cur: Currency) => {
    if (!generalOutflow.has(cur)) generalOutflow.set(cur, { expenses: 0, fines: 0 });
    return generalOutflow.get(cur)!;
  };

  for (const c of filteredContracts) {
    const cur: Currency = c.currency || defaultCurrency;
    const touchedInSwaps = (c.swapHistory || []).some(
      (sw) => sw.fromVehicleId === selectedVehicleId || sw.toVehicleId === selectedVehicleId
    );
    if (!isAll && c.vehicleId !== selectedVehicleId && !touchedInSwaps) continue;

    // Primary financial attribution to current contract vehicle
    if (isAll || c.vehicleId === selectedVehicleId) {
      const row = ensureVehCur(
        c.vehicleId,
        cur,
        `${c.brand || ''} ${c.group || ''}`.trim(),
        c.regNo
      );
      row.contractsCount += 1;
      if (c.status === 'active') row.activeContractsCount += 1;
      if (c.status === 'completed') row.completedContractsCount += 1;
      row.contractedAmount += Number(c.totalAmount) || 0;
      row.collectedAmount += Number(c.paidAmount) || 0;
      row.remainingAmount += Math.max(0, Number(c.remainingAmount) || 0);
      row.contractItems.push(c);

      // Held deposits associated with this vehicle (matching currency when applicable)
      if (
        Number(c.insuranceAmount || 0) > 0 &&
        (c.depositStatus === 'held' || (!c.depositStatus && c.status === 'active')) &&
        (c.insuranceCurrency || c.currency || defaultCurrency) === cur
      ) {
        row.heldDepositsAmount += Math.max(
          0,
          Number(c.insuranceAmount || 0) - Number(c.depositDeduction || 0)
        );
      }

      const custodyDays = computeVehicleCustodyDaysOnContract(
        c,
        c.vehicleId,
        rangeStartMs,
        rangeEndMs
      );
      row.rentedDays += custodyDays;
    }

    // Track swap-out days cleanly for swapped-out vehicle(s)
    if (c.swapHistory && c.swapHistory.length > 0) {
      const swappedVehicleIds = new Set<string>();
      for (const sw of c.swapHistory) {
        if (sw.fromVehicleId && sw.fromVehicleId !== c.vehicleId) {
          swappedVehicleIds.add(sw.fromVehicleId);
        }
      }
      for (const oldVehId of swappedVehicleIds) {
        if (!isAll && oldVehId !== selectedVehicleId) continue;
        const oldRow = ensureVehCur(oldVehId, cur);
        oldRow.swapTouchCount += 1;
        oldRow.rentedDays += computeVehicleCustodyDaysOnContract(
          c,
          oldVehId,
          rangeStartMs,
          rangeEndMs
        );
      }
      if (isAll || c.vehicleId === selectedVehicleId) {
        const curRow = ensureVehCur(c.vehicleId, cur);
        curRow.swapTouchCount += c.swapHistory.length;
      }
    }
  }

  for (const e of filteredExpenses) {
    const cur: Currency = e.currency || defaultCurrency;
    const amt = Number(e.amount) || 0;
    if (e.vehicleId) {
      if (!isAll && e.vehicleId !== selectedVehicleId) continue;
      const row = ensureVehCur(e.vehicleId, cur, e.vehicleLabel, e.vehicleCode);
      row.expensesAmount += amt;
      row.expenseItems.push(e);
    } else if (isAll) {
      ensureGeneral(cur).expenses += amt;
    }
  }

  for (const f of filteredFines) {
    const cur: Currency = f.currency || defaultCurrency;
    const amt = Number(f.amount) || 0;
    const isOfficeBorne = f.responsibility === 'office_custody' || f.status === 'paid_by_office';

    if (f.vehicleId) {
      if (!isAll && f.vehicleId !== selectedVehicleId) continue;
      const row = ensureVehCur(f.vehicleId, cur, f.vehicleLabel, f.plateNumber);
      row.fineItems.push(f);
      if (isOfficeBorne) {
        row.officeFinesAmount += amt;
        row.officeFinesCount += 1;
      } else {
        row.customerFinesAmount += amt;
        row.customerFinesCount += 1;
      }
    } else if (isAll && isOfficeBorne) {
      ensureGeneral(cur).fines += amt;
    }
  }

  const vehicleRows = Array.from(rowMap.values())
    .map((r) => {
      const totalOutflow = r.expensesAmount + r.officeFinesAmount;
      const netProfitCollected = r.collectedAmount - totalOutflow;
      const netProfitContracted = r.contractedAmount - totalOutflow;
      const roundedDays = Math.round(r.rentedDays * 10) / 10;
      const utilizationRatePct =
        r.periodDays > 0 ? Math.min(100, (roundedDays / r.periodDays) * 100) : 0;
      const collectionRatePct =
        r.contractedAmount > 0 ? Math.min(100, (r.collectedAmount / r.contractedAmount) * 100) : 100;
      const profitMarginPct =
        r.contractedAmount > 0 ? (netProfitContracted / r.contractedAmount) * 100 : 0;
      const avgRevenuePerContract =
        r.contractsCount > 0 ? r.contractedAmount / r.contractsCount : 0;
      const avgRevenuePerDay = roundedDays > 0 ? r.contractedAmount / roundedDays : 0;
      const costPerDay = roundedDays > 0 ? totalOutflow / roundedDays : 0;
      const netProfitPerDay = roundedDays > 0 ? netProfitCollected / roundedDays : 0;
      const assetRoiCashPct =
        r.assetValue > 0 ? (netProfitCollected / r.assetValue) * 100 : null;
      const assetRoiAccrualPct =
        r.assetValue > 0 ? (netProfitContracted / r.assetValue) * 100 : null;

      return {
        ...r,
        rentedDays: roundedDays,
        utilizationRatePct,
        collectionRatePct,
        totalOutflow,
        expenseByCategory: buildCategoryBreakdown(
          r.expenseItems.map((e) => ({ category: e.category, amount: Number(e.amount) || 0 })),
          r.expensesAmount
        ),
        netProfitCollected,
        netProfitContracted,
        profitMarginPct,
        avgRevenuePerContract,
        avgRevenuePerDay,
        costPerDay,
        netProfitPerDay,
        assetRoiCashPct,
        assetRoiAccrualPct,
        contractItems: [...r.contractItems].sort((a, b) =>
          (b.startDateTime || '').localeCompare(a.startDateTime || '')
        ),
        expenseItems: [...r.expenseItems].sort((a, b) =>
          (b.expenseDate || '').localeCompare(a.expenseDate || '')
        ),
        fineItems: [...r.fineItems].sort((a, b) =>
          (b.violationDate || '').localeCompare(a.violationDate || '')
        ),
      };
    })
    .filter((r) => {
      if (!isAll) return true;
      return (
        r.contractsCount > 0 ||
        r.expensesAmount > 0 ||
        r.officeFinesAmount > 0 ||
        r.customerFinesAmount > 0 ||
        r.rentedDays > 0
      );
    })
    .sort((a, b) => {
      const cmp = a.regNo.localeCompare(b.regNo, 'en', { numeric: true });
      if (cmp !== 0) return cmp;
      return CURRENCY_ORDER.indexOf(a.currency) - CURRENCY_ORDER.indexOf(b.currency);
    });

  const summaryMap = new Map<
    Currency,
    FleetAccountingReport['totalsByCurrency'][number]
  >();

  const ensureSum = (cur: Currency) => {
    if (!summaryMap.has(cur)) {
      summaryMap.set(cur, {
        currency: cur,
        contractsCount: 0,
        rentedDays: 0,
        contractedAmount: 0,
        collectedAmount: 0,
        remainingAmount: 0,
        expensesAmount: 0,
        officeFinesAmount: 0,
        totalOutflow: 0,
        netProfitCollected: 0,
        netProfitContracted: 0,
        collectionRatePct: 100,
        profitMarginPct: 0,
      });
    }
    return summaryMap.get(cur)!;
  };

  for (const r of vehicleRows) {
    const s = ensureSum(r.currency);
    s.contractsCount += r.contractsCount;
    s.rentedDays += r.rentedDays;
    s.contractedAmount += r.contractedAmount;
    s.collectedAmount += r.collectedAmount;
    s.remainingAmount += r.remainingAmount;
    s.expensesAmount += r.expensesAmount;
    s.officeFinesAmount += r.officeFinesAmount;
  }

  for (const [cur, g] of generalOutflow.entries()) {
    const s = ensureSum(cur);
    s.expensesAmount += g.expenses;
    s.officeFinesAmount += g.fines;
  }

  const activeCurrencies = Array.from(summaryMap.keys()).sort(
    (a, b) => CURRENCY_ORDER.indexOf(a) - CURRENCY_ORDER.indexOf(b)
  );

  const totalsByCurrency = activeCurrencies.map((cur) => {
    const s = summaryMap.get(cur)!;
    const totalOutflow = s.expensesAmount + s.officeFinesAmount;
    const netProfitCollected = s.collectedAmount - totalOutflow;
    const netProfitContracted = s.contractedAmount - totalOutflow;
    return {
      ...s,
      rentedDays: Math.round(s.rentedDays * 10) / 10,
      totalOutflow,
      netProfitCollected,
      netProfitContracted,
      collectionRatePct:
        s.contractedAmount > 0 ? Math.min(100, (s.collectedAmount / s.contractedAmount) * 100) : 100,
      profitMarginPct:
        s.contractedAmount > 0 ? (netProfitContracted / s.contractedAmount) * 100 : 0,
    };
  });

  const generalRows = Array.from(generalOutflow.entries())
    .filter(([, g]) => g.expenses > 0 || g.fines > 0)
    .map(([currency, g]) => ({
      currency,
      expenses: g.expenses,
      fines: g.fines,
      total: g.expenses + g.fines,
    }));

  return {
    vehicleRows,
    totalsByCurrency,
    activeCurrencies,
    generalRows,
    periodDays,
  };
}
