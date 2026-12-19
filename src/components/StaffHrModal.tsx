import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Coins,
  Plus,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  type AppLanguage,
  type Currency,
  type EmployeeAccount,
  type HrEntry,
  type HrEntryKind,
  type OfficeSettings,
} from '../types/rental';
import { formatDayDate } from '../lib/dateUtils';
import { formatMoney, todayIsoDate } from '../lib/rentalUtils';
import { captureTableReportToPngAndShare, SoundFX } from '../lib/pngExport';
import { getLocalizedHrKind, pickText } from '../lib/i18nViews';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';

const HR_NOTE_PRESETS_BY_LANG: Record<AppLanguage, string[]> = {
  ar: [
    'سلفة على الراتب',
    'مكافأة أداء',
    'خصم تأخير / غياب',
    'إجازة اعتيادية',
    'إجازة مرضية',
  ],
  ku: [
    'پێشەكى ل سەر مووچەى',
    'پاداشتێ كاري',
    'بڕينا گيروبوون / نەهاتن',
    'مۆڵەتا ئاسايى',
    'مۆڵەتا نەخۆشيێ',
  ],
  en: [
    'Salary Advance',
    'Performance Bonus',
    'Late / Absence Deduction',
    'Annual Leave',
    'Sick Leave',
  ],
};

const HR_TEXT: Record<
  AppLanguage,
  {
    header: string;
    totalSalaries: string;
    advancesDeductions: string;
    netPayroll: string;
    leaveDays: string;
    dayUnit: string;
    exporting: string;
    exportPng: string;
    colEmp: string;
    colSalary: string;
    colBonuses: string;
    colAdvDed: string;
    colNet: string;
    colLeaves: string;
    colSave: string;
    noEmployees: string;
    saveSalary: string;
    tabAdvance: string;
    tabBonus: string;
    tabDeduction: string;
    tabLeave: string;
    lblEmployee: string;
    lblAmountCur: string;
    lblDate: string;
    lblDays: string;
    lblFrom: string;
    lblTo: string;
    lblNote: string;
    notePh: string;
    submit: string;
    chartTitle: string;
    noChartData: string;
    recentTitle: string;
    noEntries: string;
    errNoEmp: string;
    errBadAmount: string;
    leavePrefix: (d: number) => string;
  }
> = {
  ar: {
    header: 'الرواتب والسلف والإجازات',
    totalSalaries: 'الرواتب',
    advancesDeductions: 'السلف والخصم',
    netPayroll: 'الصافي',
    leaveDays: 'الإجازات',
    dayUnit: 'يوم',
    exporting: 'جاري الإرسال...',
    exportPng: 'إرسال حالة الموظف',
    colEmp: 'الموظف',
    colSalary: 'الراتب',
    colBonuses: 'مكافآت',
    colAdvDed: 'سلف/خصم',
    colNet: 'الصافي',
    colLeaves: 'إجازات',
    colSave: 'حفظ',
    noEmployees: 'لا يوجد موظفون. أضفهم من تبويب الموظفين.',
    saveSalary: 'حفظ',
    tabAdvance: 'سلفة',
    tabBonus: 'مكافأة',
    tabDeduction: 'خصم',
    tabLeave: 'إجازة',
    lblEmployee: 'الموظف',
    lblAmountCur: 'المبلغ والعملة',
    lblDate: 'التاريخ',
    lblDays: 'الأيام',
    lblFrom: 'من',
    lblTo: 'إلى',
    lblNote: 'ملاحظة',
    notePh: 'ملاحظة...',
    submit: 'تسجيل',
    chartTitle: 'الرواتب مقابل السلف',
    noChartData: 'لا توجد بيانات',
    recentTitle: 'أحدث الحركات',
    noEntries: 'لا توجد حركات',
    errNoEmp: 'أضف موظفاً أولاً',
    errBadAmount: 'أدخل مبلغاً صحيحاً',
    leavePrefix: (d) => `إجازة ${d} يوم`,
  },
  ku: {
    header: 'مووچە، پێشەكى و مۆڵەت',
    totalSalaries: 'مووچە',
    advancesDeductions: 'پێشەكى و بڕين',
    netPayroll: 'صافى',
    leaveDays: 'مۆڵەت',
    dayUnit: 'ڕۆژ',
    exporting: 'دهێتە هنارتن...',
    exportPng: 'هنارتنا ڕەوشا کارمەندی',
    colEmp: 'كارمەند',
    colSalary: 'مووچە',
    colBonuses: 'پاداشت',
    colAdvDed: 'پێشەكى/بڕين',
    colNet: 'صافى',
    colLeaves: 'مۆڵەت',
    colSave: 'پاشكەفت',
    noEmployees: 'چ كارمەند نينن. ژ بەشێ رێڤەبەريێ زێدە بكە.',
    saveSalary: 'پاشكەفت',
    tabAdvance: 'پێشەكى',
    tabBonus: 'پاداشت',
    tabDeduction: 'بڕين',
    tabLeave: 'مۆڵەت',
    lblEmployee: 'كارمەند',
    lblAmountCur: 'بڕ و دراڤ',
    lblDate: 'بەروار',
    lblDays: 'ڕۆژ',
    lblFrom: 'ژ',
    lblTo: 'بۆ',
    lblNote: 'تێبينى',
    notePh: 'تێبينى...',
    submit: 'تۆماركرن',
    chartTitle: 'مووچە بەرامبەر پێشەكى',
    noChartData: 'زانيارى نينن',
    recentTitle: 'دوماهى لڤين',
    noEntries: 'چ لڤين نينن',
    errNoEmp: 'كارمەندەكى زێدە بكە',
    errBadAmount: 'بڕەكێ دروست بنڤيسە',
    leavePrefix: (d) => `مۆڵەت ${d} ڕۆژ`,
  },
  en: {
    header: 'Payroll, Advances & Leaves',
    totalSalaries: 'Salaries',
    advancesDeductions: 'Advances/Ded.',
    netPayroll: 'Net Payroll',
    leaveDays: 'Leaves',
    dayUnit: 'd',
    exporting: 'Sending...',
    exportPng: 'Send Employee Status',
    colEmp: 'Staff',
    colSalary: 'Salary',
    colBonuses: 'Bonus',
    colAdvDed: 'Adv./Ded.',
    colNet: 'Net',
    colLeaves: 'Leaves',
    colSave: 'Save',
    noEmployees: 'No staff added yet. Add staff from Admin.',
    saveSalary: 'Save',
    tabAdvance: 'Advance',
    tabBonus: 'Bonus',
    tabDeduction: 'Deduction',
    tabLeave: 'Leave',
    lblEmployee: 'Staff',
    lblAmountCur: 'Amount & Currency',
    lblDate: 'Date',
    lblDays: 'Days',
    lblFrom: 'From',
    lblTo: 'To',
    lblNote: 'Note',
    notePh: 'Note...',
    submit: 'Save',
    chartTitle: 'Salaries vs Advances',
    noChartData: 'No data',
    recentTitle: 'Recent Entries',
    noEntries: 'No entries',
    errNoEmp: 'Add staff first',
    errBadAmount: 'Enter valid amount',
    leavePrefix: (d) => `Leave ${d}d`,
  },
};

interface StaffHrModalProps {
  open: boolean;
  office: OfficeSettings;
  employees: EmployeeAccount[];
  hrEntries: HrEntry[];
  initialEmployeeName?: string;
  lang: AppLanguage;
  busy?: boolean;
  onSaveSalary: (
    empId: string,
    employeeName: string,
    salary: number,
    salaryCurrency: Currency
  ) => Promise<void>;
  onAddHrEntry: (payload: {
    employeeId: string;
    employeeName: string;
    kind: HrEntryKind;
    amount: number;
    currency?: Currency;
    entryDate: string;
    note: string;
  }) => Promise<boolean>;
  onDeleteHrEntry: (entryId: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
}

function extractLeaveDaysFromNote(note?: string): number {
  const m = String(note || '').match(/(\d+)\s*(يوم|أيام|days|ڕۆژ)/i);
  if (m) return Math.max(1, Math.round(Number(m[1])));
  return 1;
}

function addCurrencyBucket(
  buckets: Partial<Record<Currency, number>>,
  cur: Currency,
  delta: number
) {
  if (!delta) return;
  buckets[cur] = (buckets[cur] || 0) + delta;
}

function formatCurrencyBuckets(
  buckets: Partial<Record<Currency, number>>,
  fallbackCur: Currency
): string {
  const entries = (Object.entries(buckets) as Array<[Currency, number]>).filter(
    ([, val]) => Number.isFinite(val) && val !== 0
  );
  if (entries.length === 0) return formatMoney(0, fallbackCur);
  return entries.map(([cur, val]) => formatMoney(val, cur)).join(' · ');
}

export function StaffHrModal({
  open,
  office,
  employees,
  hrEntries,
  initialEmployeeName,
  lang,
  busy = false,
  onSaveSalary,
  onAddHrEntry,
  onDeleteHrEntry,
  onNotify,
  onClose,
}: StaffHrModalProps) {
  const currency = office.currency || '$';
  const [salaryDrafts, setSalaryDrafts] = useState<Record<string, string>>({});
  const [salaryCurrencyDrafts, setSalaryCurrencyDrafts] = useState<Record<string, Currency>>({});
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [actionTab, setActionTab] = useState<'advance' | 'bonus' | 'deduction' | 'leave'>('advance');
  const [amountInput, setAmountInput] = useState('');
  const [entryCurrency, setEntryCurrency] = useState<Currency>(currency);
  const [advDate, setAdvDate] = useState(todayIsoDate);
  const [leaveDays, setLeaveDays] = useState('1');
  const [leaveFrom, setLeaveFrom] = useState(todayIsoDate);
  const [leaveTo, setLeaveTo] = useState(todayIsoDate);
  const [note, setNote] = useState('');
  const [exportingPng, setExportingPng] = useState(false);

  const tx = pickText(lang, HR_TEXT);
  const notePresets = pickText(lang, HR_NOTE_PRESETS_BY_LANG);

  useEffect(() => {
    setEntryCurrency(currency);
  }, [currency]);

  useEffect(() => {
    if (!open) return;
    const nextDrafts: Record<string, string> = {};
    const nextCurrencyDrafts: Record<string, Currency> = {};
    for (const emp of employees) {
      nextDrafts[emp.id] = String(emp.salary || 0);
      nextCurrencyDrafts[emp.id] = emp.salaryCurrency || currency;
    }
    setSalaryDrafts(nextDrafts);
    setSalaryCurrencyDrafts(nextCurrencyDrafts);
    if (initialEmployeeName) {
      const found = employees.find((e) => e.name === initialEmployeeName);
      if (found) setSelectedEmpId(found.id);
    } else if (employees.length > 0 && !selectedEmpId) {
      setSelectedEmpId(employees[0].id);
    }
  }, [open, employees, initialEmployeeName, selectedEmpId, currency]);

  const empStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        advances: number;
        deductions: number;
        bonuses: number;
        leaveDays: number;
        bonusesByCur: Partial<Record<Currency, number>>;
        advDedByCur: Partial<Record<Currency, number>>;
      }
    >();
    for (const entry of hrEntries) {
      const key = entry.employeeId || entry.employeeName;
      const cur = map.get(key) || {
        advances: 0,
        deductions: 0,
        bonuses: 0,
        leaveDays: 0,
        bonusesByCur: {},
        advDedByCur: {},
      };
      const entryCur = entry.currency || currency;
      const amt = Number(entry.amount || 0);
      if (entry.kind === 'advance') {
        cur.advances += amt;
        addCurrencyBucket(cur.advDedByCur, entryCur, amt);
      } else if (entry.kind === 'deduction') {
        cur.deductions += amt;
        addCurrencyBucket(cur.advDedByCur, entryCur, amt);
      } else if (entry.kind === 'bonus') {
        cur.bonuses += amt;
        addCurrencyBucket(cur.bonusesByCur, entryCur, amt);
      } else if (entry.kind === 'leave') {
        cur.leaveDays += extractLeaveDaysFromNote(entry.note);
      }
      map.set(key, cur);
    }
    return map;
  }, [hrEntries, currency]);

  const kpis = useMemo(() => {
    const salaryTotalsByCur: Partial<Record<Currency, number>> = {};
    const advDedTotalsByCur: Partial<Record<Currency, number>> = {};
    const netTotalsByCur: Partial<Record<Currency, number>> = {};

    for (const emp of employees) {
      const empCur = emp.salaryCurrency || currency;
      const sal = Number(emp.salary || 0);
      addCurrencyBucket(salaryTotalsByCur, empCur, sal);
      addCurrencyBucket(netTotalsByCur, empCur, sal);
    }
    let totalLeaveDays = 0;
    for (const entry of hrEntries) {
      const entryCur = entry.currency || currency;
      const amt = Number(entry.amount || 0);
      if (entry.kind === 'advance' || entry.kind === 'deduction') {
        addCurrencyBucket(advDedTotalsByCur, entryCur, amt);
        netTotalsByCur[entryCur] = (netTotalsByCur[entryCur] || 0) - amt;
      } else if (entry.kind === 'bonus') {
        addCurrencyBucket(netTotalsByCur, entryCur, amt);
      } else if (entry.kind === 'leave') {
        totalLeaveDays += extractLeaveDaysFromNote(entry.note);
      }
    }
    for (const key of Object.keys(netTotalsByCur) as Currency[]) {
      netTotalsByCur[key] = Math.max(0, netTotalsByCur[key] || 0);
    }
    return {
      salaryTotalsByCur,
      advDedTotalsByCur,
      netTotalsByCur,
      totalLeaveDays,
    };
  }, [employees, hrEntries, currency]);

  const maxChartScale = useMemo(() => {
    let maxVal = 1;
    for (const emp of employees) {
      const empCur = emp.salaryCurrency || currency;
      const stats = empStatsMap.get(emp.id) ||
        empStatsMap.get(emp.name) || {
          advances: 0,
          deductions: 0,
          bonuses: 0,
          leaveDays: 0,
          bonusesByCur: {},
          advDedByCur: {},
        };
      maxVal = Math.max(maxVal, Number(emp.salary || 0), stats.advDedByCur[empCur] || 0);
    }
    return maxVal;
  }, [employees, empStatsMap, currency]);

  if (!open) return null;

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = employees.find((emp) => emp.id === selectedEmpId) || employees[0];
    if (!target) {
      onNotify(tx.errNoEmp, 'error');
      return;
    }

    if (actionTab === 'leave') {
      const days = Math.max(1, Math.round(Number(leaveDays || 1)));
      const rangePart = `${leaveFrom || todayIsoDate()} ← ${leaveTo || leaveFrom || todayIsoDate()}`;
      const formattedNote = [tx.leavePrefix(days), `(${rangePart})`, note.trim()]
        .filter(Boolean)
        .join(' · ');
      const ok = await onAddHrEntry({
        employeeId: target.id,
        employeeName: target.name,
        kind: 'leave',
        amount: 0,
        currency: entryCurrency,
        entryDate: leaveFrom || todayIsoDate(),
        note: formattedNote,
      });
      if (ok) {
        setNote('');
        setLeaveDays('1');
      }
      return;
    }

    const amt = Math.round(Number(amountInput || 0));
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify(tx.errBadAmount, 'error');
      return;
    }
    const ok = await onAddHrEntry({
      employeeId: target.id,
      employeeName: target.name,
      kind: actionTab,
      amount: amt,
      currency: entryCurrency,
      entryDate: advDate || todayIsoDate(),
      note: note.trim(),
    });
    if (ok) {
      setAmountInput('');
      setNote('');
    }
  };

  const handleSendEmployeeStatus = async () => {
    const target = employees.find((emp) => emp.id === selectedEmpId) || employees[0];
    if (!target) {
      onNotify(tx.errNoEmp, 'error');
      return;
    }

    setExportingPng(true);
    try {
      const empEntries = hrEntries.filter(
        (entry) => entry.employeeId === target.id || entry.employeeName === target.name
      );

      const baseSalary = Number(target.salary || 0);
      const baseCurrency = target.salaryCurrency || currency;
      const entitledByCur: Partial<Record<Currency, number>> = { [baseCurrency]: baseSalary };
      const owedByCur: Partial<Record<Currency, number>> = {};
      const netByCur: Partial<Record<Currency, number>> = { [baseCurrency]: baseSalary };
      let totalLeaves = 0;

      for (const entry of empEntries) {
        const eCur = entry.currency || currency;
        const amt = Number(entry.amount || 0);
        if (entry.kind === 'bonus') {
          addCurrencyBucket(entitledByCur, eCur, amt);
          netByCur[eCur] = (netByCur[eCur] || 0) + amt;
        } else if (entry.kind === 'advance' || entry.kind === 'deduction') {
          addCurrencyBucket(owedByCur, eCur, amt);
          netByCur[eCur] = (netByCur[eCur] || 0) - amt;
        } else if (entry.kind === 'leave') {
          totalLeaves += extractLeaveDaysFromNote(entry.note);
        }
      }

      const entitledText = formatCurrencyBuckets(entitledByCur, baseCurrency);
      const owedText = formatCurrencyBuckets(owedByCur, baseCurrency);
      const netText = formatCurrencyBuckets(netByCur, baseCurrency);

      const headers =
        lang === 'en'
          ? ['#', 'Date', 'Type', 'Entitled (+)', 'Deducted (-)', 'Note']
          : lang === 'ku'
            ? ['#', 'بەروار', 'جۆر', 'مافێ وی (+)', 'ل سەر وی (-)', 'تێبينى']
            : ['#', 'التاريخ', 'النوع', 'ما له (+)', 'ما عليه (-)', 'البيان'];

      const rows: string[][] = [
        [
          '1',
          todayIsoDate(),
          lang === 'en' ? 'Base Monthly Salary' : lang === 'ku' ? 'مووچێ هەیڤانە' : 'الراتب الشهري الأساسي',
          formatMoney(baseSalary, baseCurrency),
          '—',
          '—',
        ],
        ...empEntries.map((entry, idx) => {
          const entryCur = entry.currency || currency;
          const isCredit = entry.kind === 'bonus';
          const isDebit = entry.kind === 'advance' || entry.kind === 'deduction';
          return [
            String(idx + 2),
            formatDayDate(entry.entryDate, lang),
            getLocalizedHrKind(entry.kind, lang),
            isCredit ? formatMoney(entry.amount || 0, entryCur) : '—',
            isDebit ? formatMoney(entry.amount || 0, entryCur) : '—',
            entry.note || '—',
          ];
        }),
      ];

      const title =
        lang === 'en'
          ? `Employee Financial Status — ${target.name}`
          : lang === 'ku'
            ? `ڕەوشا دارایی یا کارمەندی — ${target.name}`
            : `كشف حالة الموظف — ${target.name}`;

      const officeTitle =
        lang === 'en'
          ? office.officeNameEn || office.officeNameAr
          : lang === 'ku'
            ? office.officeNameKu || office.officeNameAr
            : office.officeNameAr;

      await captureTableReportToPngAndShare({
        title,
        subtitleLines: [
          `${officeTitle} · ${formatDayDate(todayIsoDate(), lang)}`,
          lang === 'en'
            ? `Leave Days: ${totalLeaves}`
            : lang === 'ku'
              ? `ڕۆژێن مۆڵەتێ: ${totalLeaves} ڕۆژ`
              : `إجمالي الإجازات: ${totalLeaves} يوم`,
        ],
        logoUrl: office.logoUrl,
        lang,
        summaryBoxes: [
          {
            label: lang === 'en' ? 'Entitled (+)' : lang === 'ku' ? 'مافێ وی (ما له)' : 'ما له (الراتب + المكافآت)',
            value: entitledText,
          },
          {
            label: lang === 'en' ? 'Owed (-)' : lang === 'ku' ? 'ل سەر وی (ما عليه)' : 'ما عليه (السلف + الخصومات)',
            value: owedText,
          },
          {
            label: lang === 'en' ? 'Net Balance' : lang === 'ku' ? 'صافیێ مای' : 'الصافي المستحق',
            value: netText,
          },
          {
            label: lang === 'en' ? 'Leave Days' : lang === 'ku' ? 'مۆڵەت' : 'أيام الإجازة',
            value: `${totalLeaves} ${tx.dayUnit}`,
          },
        ],
        headers,
        rows,
        footerRow: [
          '',
          '',
          lang === 'en' ? 'Summary' : lang === 'ku' ? 'پوختە' : 'الخلاصة',
          entitledText,
          owedText,
          `${lang === 'en' ? 'Net' : lang === 'ku' ? 'صافی' : 'الصافي'}: ${netText}`,
        ],
        fileName: `employee-status-${target.name.replace(/\s+/g, '-')}-${todayIsoDate()}.png`,
      });
      SoundFX.playSuccess();
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[94dvh] flex flex-col rounded-[20px] bg-[var(--app-surface)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)] overflow-hidden shadow-2xl"
      >
        <div className="btn-grad-primary rounded-none flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 shrink-0" />
            <h4 className="font-display font-extrabold text-sm sm:text-base mb-0 truncate">
              {tx.header}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 w-full sm:w-auto sm:min-w-[260px]">
              <div className="p-3 rounded-xl border border-[var(--theme-border-soft)] bg-[var(--app-surface-muted)]">
                <div className="text-[11px] font-bold opacity-70">{tx.totalSalaries}</div>
                <div className="font-mono-num text-sm sm:text-base font-extrabold mt-0.5">
                  {formatCurrencyBuckets(kpis.salaryTotalsByCur, currency)}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
                <div className="text-[11px] font-bold opacity-75">{tx.advancesDeductions}</div>
                <div className="font-mono-num text-sm sm:text-base font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                  {formatCurrencyBuckets(kpis.advDedTotalsByCur, currency)}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
                <div className="text-[11px] font-bold opacity-75">{tx.netPayroll}</div>
                <div className="font-mono-num text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatCurrencyBuckets(kpis.netTotalsByCur, currency)}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-sky-500/30 bg-sky-500/10">
                <div className="text-[11px] font-bold opacity-75">{tx.leaveDays}</div>
                <div className="font-mono-num text-sm sm:text-base font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
                  {kpis.totalLeaveDays} {tx.dayUnit}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {employees.length > 0 && (
                <select
                  value={selectedEmpId || employees[0]?.id || ''}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="hotel-select px-3 py-2 text-xs font-bold min-w-[140px]"
                  aria-label={tx.lblEmployee}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={exportingPng || employees.length === 0}
                onClick={() => void handleSendEmployeeStatus()}
                className="btn-grad-success px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{exportingPng ? tx.exporting : tx.exportPng}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--theme-border-soft)]">
            <table className="w-full text-xs sm:text-sm text-center">
              <thead className="bg-[#0f172a] text-white">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3 text-start">{tx.colEmp}</th>
                  <th className="py-2.5 px-3">{tx.colSalary}</th>
                  <th className="py-2.5 px-3">{tx.colBonuses}</th>
                  <th className="py-2.5 px-3">{tx.colAdvDed}</th>
                  <th className="py-2.5 px-3">{tx.colNet}</th>
                  <th className="py-2.5 px-3">{tx.colLeaves}</th>
                  <th className="py-2.5 px-3">{tx.colSave}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 opacity-65">
                      {tx.noEmployees}
                    </td>
                  </tr>
                ) : (
                  employees.map((emp, idx) => {
                    const empBaseCur = emp.salaryCurrency || currency;
                    const stats = empStatsMap.get(emp.id) ||
                      empStatsMap.get(emp.name) || {
                        advances: 0,
                        deductions: 0,
                        bonuses: 0,
                        leaveDays: 0,
                        bonusesByCur: {},
                        advDedByCur: {},
                      };
                    const netByCur: Partial<Record<Currency, number>> = {
                      [empBaseCur]: Number(emp.salary || 0),
                    };
                    for (const [c, val] of Object.entries(stats.bonusesByCur) as Array<[Currency, number]>) {
                      netByCur[c] = (netByCur[c] || 0) + val;
                    }
                    for (const [c, val] of Object.entries(stats.advDedByCur) as Array<[Currency, number]>) {
                      netByCur[c] = (netByCur[c] || 0) - val;
                    }
                    for (const k of Object.keys(netByCur) as Currency[]) {
                      netByCur[k] = Math.max(0, netByCur[k] || 0);
                    }
                    const isHighlighted = Boolean(
                      initialEmployeeName && emp.name === initialEmployeeName
                    );
                    const draftCur = salaryCurrencyDrafts[emp.id] ?? empBaseCur;
                    return (
                      <tr
                        key={emp.id}
                        className={
                          isHighlighted
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                            : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }
                      >
                        <td className="py-2.5 px-3 font-mono-num font-bold opacity-70">{idx + 1}</td>
                        <td className="py-2.5 px-3 text-start font-extrabold">{emp.name}</td>
                        <td className="py-2 px-3">
                          <AmountCurrencyComboInput
                            amount={salaryDrafts[emp.id] ?? String(emp.salary || 0)}
                            onAmountChange={(val) =>
                              setSalaryDrafts((prev) => ({
                                ...prev,
                                [emp.id]: val,
                              }))
                            }
                            currency={draftCur}
                            onCurrencyChange={(c) =>
                              setSalaryCurrencyDrafts((prev) => ({
                                ...prev,
                                [emp.id]: c,
                              }))
                            }
                            min={0}
                            placeholder="0"
                            ariaLabel={tx.colSalary}
                            className="min-w-[170px] mx-auto"
                          />
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-teal-600 dark:text-teal-400">
                          {formatCurrencyBuckets(stats.bonusesByCur, empBaseCur)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-amber-600 dark:text-amber-400">
                          {formatCurrencyBuckets(stats.advDedByCur, empBaseCur)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400">
                          {formatCurrencyBuckets(netByCur, empBaseCur)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-sky-600 dark:text-sky-400">
                          {stats.leaveDays}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              const rawVal = Number(
                                salaryDrafts[emp.id] ?? Number(emp.salary || 0)
                              );
                              const cleanVal = Number.isFinite(rawVal)
                                ? Math.max(0, Math.round(rawVal))
                                : 0;
                              void onSaveSalary(emp.id, emp.name, cleanVal, draftCur);
                            }}
                            className="btn-grad-success px-3 py-1.5 text-xs rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{tx.saveSalary}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 sm:p-4 rounded-xl border border-[var(--theme-border-soft)] bg-[var(--app-surface-muted)] space-y-3.5">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'advance', label: tx.tabAdvance, icon: Coins },
                  { id: 'bonus', label: tx.tabBonus, icon: Plus },
                  { id: 'deduction', label: tx.tabDeduction, icon: Coins },
                  { id: 'leave', label: tx.tabLeave, icon: CalendarDays },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActionTab(t.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      actionTab === t.id
                        ? 'btn-grad-primary text-white shadow-xs'
                        : 'bg-[var(--app-surface)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmitEntry}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end [&>div]:min-w-0"
            >
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold opacity-75 mb-1">
                  {tx.lblEmployee}
                </label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="hotel-select w-full px-2.5 py-2 text-xs font-bold"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>

              {actionTab !== 'leave' ? (
                <>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold opacity-75 mb-1">
                      {tx.lblAmountCur}
                    </label>
                    <AmountCurrencyComboInput
                      amount={amountInput}
                      onAmountChange={setAmountInput}
                      currency={entryCurrency}
                      onCurrencyChange={setEntryCurrency}
                      min={1}
                      placeholder="100"
                      ariaLabel={tx.lblAmountCur}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold opacity-75 mb-1">{tx.lblDate}</label>
                    <input
                      type="date"
                      value={advDate}
                      onChange={(e) => setAdvDate(e.target.value)}
                      className="hotel-input w-full px-2.5 py-2 text-xs font-mono-num"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] font-bold opacity-75 mb-1">{tx.lblDays}</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={leaveDays}
                      onChange={(e) => setLeaveDays(e.target.value)}
                      className="hotel-input w-full px-2.5 py-2 text-xs font-bold text-center font-mono-num"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold opacity-75 mb-1">{tx.lblFrom}</label>
                    <input
                      type="date"
                      value={leaveFrom}
                      onChange={(e) => setLeaveFrom(e.target.value)}
                      className="hotel-input w-full px-2.5 py-2 text-xs font-mono-num"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold opacity-75 mb-1">{tx.lblTo}</label>
                    <input
                      type="date"
                      value={leaveTo}
                      onChange={(e) => setLeaveTo(e.target.value)}
                      className="hotel-input w-full px-2.5 py-2 text-xs font-mono-num"
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold opacity-75 mb-1">{tx.lblNote}</label>
                <ComboSelectInput
                  value={note}
                  onChange={setNote}
                  options={notePresets}
                  placeholder={tx.notePh}
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy || employees.length === 0}
                  className="btn-grad-primary w-full py-2 text-xs font-extrabold"
                >
                  <Plus className="w-4 h-4" />
                  <span>{tx.submit}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--theme-border-soft)] space-y-3">
              <div className="text-xs font-extrabold opacity-80">{tx.chartTitle}</div>
              {employees.length === 0 ? (
                <div className="text-xs opacity-60">{tx.noChartData}</div>
              ) : (
                employees.map((emp) => {
                  const empCur = emp.salaryCurrency || currency;
                  const stats = empStatsMap.get(emp.id) ||
                    empStatsMap.get(emp.name) || {
                      advances: 0,
                      deductions: 0,
                      bonuses: 0,
                      leaveDays: 0,
                      bonusesByCur: {},
                      advDedByCur: {},
                    };
                  const empAdvDedSameCur = stats.advDedByCur[empCur] || 0;
                  const salPct = Math.round(((emp.salary || 0) / maxChartScale) * 100);
                  const advPct = Math.round((empAdvDedSameCur / maxChartScale) * 100);
                  return (
                    <div key={emp.id} className="space-y-1 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{emp.name}</span>
                        <span className="font-mono-num opacity-75">
                          {formatMoney(emp.salary || 0, empCur)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                        <div className="h-full bg-emerald-500" style={{ width: `${salPct}%` }} />
                      </div>
                      {empAdvDedSameCur > 0 && (
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${advPct}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 rounded-xl border border-[var(--theme-border-soft)] space-y-2 max-h-64 overflow-y-auto">
              <div className="text-xs font-extrabold opacity-80">{tx.recentTitle}</div>
              {hrEntries.length === 0 ? (
                <div className="text-xs opacity-60 py-6 text-center">{tx.noEntries}</div>
              ) : (
                hrEntries.slice(0, 20).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--app-surface-muted)] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {entry.employeeName} ·{' '}
                        <span
                          className={
                            entry.kind === 'advance' || entry.kind === 'deduction'
                              ? 'text-amber-600 dark:text-amber-400'
                              : entry.kind === 'bonus'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-sky-600 dark:text-sky-400'
                          }
                        >
                          {getLocalizedHrKind(entry.kind, lang)}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-70 font-mono-num truncate">
                        {entry.kind === 'leave'
                          ? `${formatDayDate(entry.entryDate, lang)}${entry.note ? ` · ${entry.note}` : ''}`
                          : `${formatMoney(entry.amount, entry.currency || currency)} · ${formatDayDate(entry.entryDate, lang)}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteHrEntry(entry.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
