import { useMemo, useState } from 'react';
import {
  Activity,
  Database,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogCategory,
  AuditLogRecord,
  Booking,
  Contract,
  EmployeeAccount,
  Vehicle,
} from '../types/rental';
import { formatDayDate } from '../lib/dateUtils';
import { getVehicleDisplayTitle } from '../lib/rentalUtils';
import {
  AUDIT_CATEGORY_I18N,
  getLocalizedAuditCategory,
  getLocalizedVehicleCategory,
  getLocalizedVehicleStatus,
  pickText,
} from '../lib/i18nViews';

interface AdminAuditModalProps {
  open: boolean;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  employees: EmployeeAccount[];
  auditLogs: AuditLogRecord[];
  lang?: AppLanguage;
  onRefreshLogs: () => Promise<void>;
  onClose: () => void;
}

type DataTab = 'logs' | 'vehicles';

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const AUDIT_TEXT: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    logsTab: string;
    vehiclesTab: string;
    refresh: string;
    exportCsv: string;
    searchPh: string;
    allActors: string;
    noLogs: string;
    colTime: string;
    colActor: string;
    colAction: string;
    colCategory: string;
    colTarget: string;
    colDetails: string;
    colCodePlate: string;
    colVehicle: string;
    colStatus: string;
    colLessee: string;
    colBy: string;
    colNextBooking: string;
    csvCategory: string;
    csvPlate: string;
  }
> = {
  ar: {
    title: 'سجل الرقابة',
    subtitle: 'تتبع العمليات والموظفين بالوقت الفعلي',
    logsTab: 'العمليات',
    vehiclesTab: 'الأسطول',
    refresh: 'تحديث',
    exportCsv: 'CSV',
    searchPh: 'بحث...',
    allActors: 'الكل',
    noLogs: 'لا توجد سجلات',
    colTime: 'الوقت',
    colActor: 'المنفّذ',
    colAction: 'الإجراء',
    colCategory: 'التصنيف',
    colTarget: 'الهدف',
    colDetails: 'التفاصيل',
    colCodePlate: 'الرمز / اللوحة',
    colVehicle: 'المركبة',
    colStatus: 'الحالة',
    colLessee: 'المستأجر',
    colBy: 'بواسطة',
    colNextBooking: 'الحجز القادم',
    csvCategory: 'الفئة',
    csvPlate: 'اللوحة',
  },
  ku: {
    title: 'تۆمارا چاڤدێريێ',
    subtitle: 'دويفچوونا كار و كارمەندان ب دەمێ ڕاستەقينە',
    logsTab: 'كار',
    vehiclesTab: 'تورمبێل',
    refresh: 'نويكرن',
    exportCsv: 'CSV',
    searchPh: 'لێگەڕيان...',
    allActors: 'هەمى',
    noLogs: 'چ تۆمار نينن',
    colTime: 'دەم',
    colActor: 'جێبەجێكار',
    colAction: 'كار',
    colCategory: 'جۆر',
    colTarget: 'ئارمانج',
    colDetails: 'هويركاری',
    colCodePlate: 'كۆد / تابلۆ',
    colVehicle: 'تورمبێل',
    colStatus: 'رەوش',
    colLessee: 'كرێگر',
    colBy: 'ژ لايێ',
    colNextBooking: 'حەجزێ بهێت',
    csvCategory: 'جۆر',
    csvPlate: 'تابلۆ',
  },
  en: {
    title: 'Audit Log',
    subtitle: 'Real-time activity and staff tracking',
    logsTab: 'Activity',
    vehiclesTab: 'Fleet',
    refresh: 'Refresh',
    exportCsv: 'CSV',
    searchPh: 'Search...',
    allActors: 'All',
    noLogs: 'No logs',
    colTime: 'Time',
    colActor: 'Actor',
    colAction: 'Action',
    colCategory: 'Category',
    colTarget: 'Target',
    colDetails: 'Details',
    colCodePlate: 'Code / Plate',
    colVehicle: 'Vehicle',
    colStatus: 'Status',
    colLessee: 'Lessee',
    colBy: 'By',
    colNextBooking: 'Next Booking',
    csvCategory: 'Category',
    csvPlate: 'Plate',
  },
};

export function AdminAuditModal({
  open,
  vehicles,
  contracts,
  bookings,
  employees,
  auditLogs,
  lang = 'ar',
  onRefreshLogs,
  onClose,
}: AdminAuditModalProps) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<DataTab>('logs');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | AuditLogCategory>('ALL');
  const [actorFilter, setActorFilter] = useState<string>('ALL');

  const tx = pickText(lang, AUDIT_TEXT);
  const categories = pickText(lang, AUDIT_CATEGORY_I18N);

  const actorOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const emp of employees) {
      const name = String(emp.name || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    for (const log of auditLogs) {
      const name = String(log.actorName || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    return list;
  }, [employees, auditLogs]);

  const activeContractByVehicle = useMemo(() => {
    const map = new Map<string, Contract>();
    for (const c of contracts) {
      if (c.status === 'active') map.set(c.vehicleId, c);
    }
    return map;
  }, [contracts]);

  const activeBookingByVehicle = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const b of bookings) {
      if ((b.status === 'active' || b.status === 'pending' || b.status === 'confirmed') && !map.has(b.vehicleId)) {
        map.set(b.vehicleId, b);
      }
    }
    return map;
  }, [bookings]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (actorFilter !== 'ALL' && String(item.actorName || '').trim() !== actorFilter) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${item.action} ${item.actorName} ${item.target} ${item.details} ${item.timestampDisplay}`.toLowerCase();
      return hay.includes(q);
    });
  }, [auditLogs, searchQuery, categoryFilter, actorFilter]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v) => {
      const ac = activeContractByVehicle.get(v.id);
      const ab = activeBookingByVehicle.get(v.id);
      const hay =
        `${v.code || ''} ${v.regNo} ${v.brand} ${v.group || ''} ${v.modelYear || ''} ${v.status} ${ac?.lesseeName || ''} ${ac?.createdBy || ''} ${ab?.lesseeName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [vehicles, searchQuery, activeContractByVehicle, activeBookingByVehicle]);

  if (!open) return null;

  const handleRefresh = async () => {
    setLoading(true);
    try {
      await onRefreshLogs();
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    let headers: string[] = [];
    let rows: string[][] = [];
    if (activeTab === 'logs') {
      headers = [tx.colTime, tx.colAction, tx.colCategory, tx.colActor, 'Role', tx.colTarget, tx.colDetails];
      rows = filteredLogs.map((l) => [
        l.timestampDisplay,
        l.action,
        getLocalizedAuditCategory(l.category, lang),
        l.actorName,
        l.actorRole,
        l.target,
        l.details,
      ]);
    } else {
      headers = [
        tx.colCodePlate,
        tx.csvPlate,
        tx.colVehicle,
        tx.csvCategory,
        tx.colStatus,
        tx.colLessee,
        tx.colBy,
        tx.colNextBooking,
      ];
      rows = filteredVehicles.map((v) => {
        const ac = activeContractByVehicle.get(v.id);
        const ab = activeBookingByVehicle.get(v.id);
        return [
          v.code || v.regNo,
          v.regNo,
          getVehicleDisplayTitle(v),
          getLocalizedVehicleCategory(v.category || 'sedan', lang),
          getLocalizedVehicleStatus(v.status, lang),
          ac ? `${ac.lesseeName} (#${ac.contractNo})` : '',
          ac?.createdBy || '',
          ab ? `${ab.lesseeName} (${ab.startDate} → ${ab.endDate})` : '',
        ];
      });
    }

    const csvBody = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');
    downloadTextFile(
      `rental-${activeTab}-${dateStamp}.csv`,
      `\uFEFF${csvBody}`,
      'text/csv;charset=utf-8;'
    );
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
            <Database className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="font-display font-extrabold text-sm sm:text-base mb-0 truncate">
                {tx.title}
              </h4>
              <div className="text-[11px] opacity-85 truncate">{tx.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 sm:px-4 py-3 border-b border-[var(--theme-border-soft)] bg-[var(--app-surface-muted)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'logs'
                  ? 'btn-grad-primary text-white shadow-xs'
                  : 'bg-[var(--app-surface)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>
                {tx.logsTab} ({filteredLogs.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vehicles')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'vehicles'
                  ? 'btn-grad-primary text-white shadow-xs'
                  : 'bg-[var(--app-surface)] text-[var(--theme-text-main)] border border-[var(--theme-border-soft)]'
              }`}
            >
              <span>
                {tx.vehiclesTab} ({filteredVehicles.length})
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="btn-grad-secondary px-3 py-2 text-xs font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{tx.refresh}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-grad-success px-3 py-2 text-xs font-bold"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{tx.exportCsv}</span>
            </button>
          </div>
        </div>

        <div className="px-3 sm:px-4 py-3 border-b border-[var(--theme-border-soft)] grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 absolute top-2.5 start-3 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tx.searchPh}
              className="hotel-input w-full ps-9 pe-3 py-2 text-xs"
            />
          </div>
          {activeTab === 'logs' && (
            <>
              <div className="sm:col-span-4">
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'ALL' | AuditLogCategory)
                  }
                  className="hotel-select w-full px-3 py-2 text-xs font-bold"
                >
                  {Object.entries(categories).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3 flex items-center gap-1.5">
                <Users className="w-4 h-4 shrink-0 opacity-60" />
                <select
                  value={actorFilter}
                  onChange={(e) => setActorFilter(e.target.value)}
                  className="hotel-select w-full px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">{tx.allActors}</option>
                  {actorOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto flex-1">
          {activeTab === 'logs' ? (
            <div className="overflow-x-auto rounded-xl border border-[var(--theme-border-soft)]">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-[#0f172a] text-white">
                  <tr>
                    <th className="py-2.5 px-3">{tx.colTime}</th>
                    <th className="py-2.5 px-3">{tx.colActor}</th>
                    <th className="py-2.5 px-3">{tx.colAction}</th>
                    <th className="py-2.5 px-3">{tx.colCategory}</th>
                    <th className="py-2.5 px-3">{tx.colTarget}</th>
                    <th className="py-2.5 px-3">{tx.colDetails}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border-soft)]">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center opacity-60">
                        {tx.noLogs}
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                      >
                        <td className="py-2 px-3 font-mono-num text-xs whitespace-nowrap">
                          {log.timestampDisplay}
                        </td>
                        <td className="py-2 px-3 font-bold whitespace-nowrap">
                          {log.actorName}{' '}
                          <span className="text-[10px] opacity-65">({log.actorRole})</span>
                        </td>
                        <td className="py-2 px-3 font-extrabold text-[var(--theme-accent-primary)]">
                          {log.action}
                        </td>
                        <td className="py-2 px-3 text-xs">
                          <span className="px-2 py-0.5 rounded-lg bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)]">
                            {getLocalizedAuditCategory(log.category, lang)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-xs font-semibold">{log.target || '—'}</td>
                        <td className="py-2 px-3 text-xs opacity-80">{log.details || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--theme-border-soft)]">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="bg-[#0f172a] text-white">
                  <tr>
                    <th className="py-2.5 px-3">{tx.colCodePlate}</th>
                    <th className="py-2.5 px-3">{tx.colVehicle}</th>
                    <th className="py-2.5 px-3">{tx.colStatus}</th>
                    <th className="py-2.5 px-3">{tx.colLessee}</th>
                    <th className="py-2.5 px-3">{tx.colBy}</th>
                    <th className="py-2.5 px-3">{tx.colNextBooking}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border-soft)]">
                  {filteredVehicles.map((v) => {
                    const ac = activeContractByVehicle.get(v.id);
                    const ab = activeBookingByVehicle.get(v.id);
                    return (
                      <tr key={v.id}>
                        <td className="py-2 px-3 font-mono-num font-bold">
                          {v.code ? `${v.code} · ` : ''}
                          {v.regNo}
                        </td>
                        <td className="py-2 px-3 font-semibold">{getVehicleDisplayTitle(v)}</td>
                        <td className="py-2 px-3">{getLocalizedVehicleStatus(v.status, lang)}</td>
                        <td className="py-2 px-3">
                          {ac ? `${ac.lesseeName} (#${ac.contractNo})` : '—'}
                        </td>
                        <td className="py-2 px-3 text-xs opacity-75">{ac?.createdBy || '—'}</td>
                        <td className="py-2 px-3 text-xs">
                          {ab ? `${ab.lesseeName} (${formatDayDate(ab.startDate, lang)} → ${formatDayDate(ab.endDate, lang)})` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
