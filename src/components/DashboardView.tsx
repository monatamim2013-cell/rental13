import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Images,
  LayoutGrid,
  Plus,
  Receipt,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  TableProperties,
  Undo2,
} from 'lucide-react';
import type {
  ActorRole,
  AppLanguage,
  Booking,
  Contract,
  OfficeSettings,
  TrafficFine,
  Vehicle,
  VehicleCategory,
} from '../types/rental';
import {
  formatDateTimeDisplay,
  formatMoney,
  getContractDueStatus,
  getVehicleDisplayTitle,
  getVehicleFallbackImage,
  MAX_DOCUMENT_IMAGES,
  MAX_SHOWCASE_IMAGES,
  todayIsoDate,
} from '../lib/rentalUtils';
import { formatDayDate } from '../lib/dateUtils';
import { pickText } from '../lib/i18nViews';
import { UI_I18N } from '../lib/uiI18n';

const DASHBOARD_TEXT: Record<
  AppLanguage,
  {
    utilizationPct: string;
    dueReturnSuffix: string;
    finesPendingSub: string;
    overdueOrDueTodayFilter: string;
    cardsView: string;
    tableView: string;
    dueStripTitle: (today: string, count: number) => string;
    returnAndClose: string;
    emptyFleetTitle: string;
    emptyFleetDesc: string;
    addFirstVehicle: string;
    officeSettingsBtn: string;
    noMatchingVehicles: string;
    colVehicle: string;
    colPlate: string;
    colCategory: string;
    colStatus: string;
    colRate: string;
    colRenterOrBooking: string;
    colAction: string;
    overdueTag: string;
    dueTodayTag: string;
    bookingPrefix: string;
    receiveBtn: string;
    openCard: string;
    returnLabel: string;
    overdueFull: string;
    dueTodayFull: string;
    docPhotosTitle: string;
    showcasePhotosTitle: string;
    bookedPrefix: string;
  }
> = {
  ar: {
    utilizationPct: 'تشغيل',
    dueReturnSuffix: 'مستحقة',
    finesPendingSub: 'قيد المتابعة',
    overdueOrDueTodayFilter: 'متأخرة / اليوم',
    cardsView: 'بطاقات',
    tableView: 'جدول',
    dueStripTitle: (today, count) => `مستحقة اليوم (${today}) أو متأخرة (${count})`,
    returnAndClose: 'استلام',
    emptyFleetTitle: 'أضف سيارات الأسطول',
    emptyFleetDesc: 'أضف السيارات من المستودع لتظهر هنا.',
    addFirstVehicle: 'إضافة سيارة',
    officeSettingsBtn: 'الإعدادات',
    noMatchingVehicles: 'لا توجد نتائج.',
    colVehicle: 'المركبة',
    colPlate: 'اللوحة',
    colCategory: 'الفئة',
    colStatus: 'الحالة',
    colRate: 'الأجرة',
    colRenterOrBooking: 'المستأجر',
    colAction: 'إجراء',
    overdueTag: 'متأخر',
    dueTodayTag: 'اليوم',
    bookingPrefix: 'حجز:',
    receiveBtn: 'استلام',
    openCard: 'فتح',
    returnLabel: 'إرجاع:',
    overdueFull: 'متأخر!',
    dueTodayFull: 'مستحق اليوم',
    docPhotosTitle: 'الوثائق',
    showcasePhotosTitle: 'العرض',
    bookedPrefix: 'محجوزة:',
  },
  ku: {
    utilizationPct: 'كارا',
    dueReturnSuffix: 'بۆ زڤڕاندنێ',
    finesPendingSub: 'ل هێڤيا چارەيێ',
    overdueOrDueTodayFilter: 'گيروبووى / ئەڤرۆ',
    cardsView: 'كارت',
    tableView: 'خشتە',
    dueStripTitle: (today, count) => `زڤڕاندنا ئەڤرۆ (${today}) يان گيروبووى (${count})`,
    returnAndClose: 'وەرگرتن',
    emptyFleetTitle: 'تورمبێلان زێدە بكە',
    emptyFleetDesc: 'تورمبێلان ل كۆگەهێ زێدە بكە دا ل ڤێرە ديار ببن.',
    addFirstVehicle: 'زێدەكرن',
    officeSettingsBtn: 'رێكخستن',
    noMatchingVehicles: 'چ ئەنجام نينن.',
    colVehicle: 'تورمبێل',
    colPlate: 'تابلۆ',
    colCategory: 'جۆر',
    colStatus: 'رەوش',
    colRate: 'كرێ',
    colRenterOrBooking: 'كرێگر',
    colAction: 'كار',
    overdueTag: 'گيروبووى',
    dueTodayTag: 'ئەڤرۆ',
    bookingPrefix: 'حەجز:',
    receiveBtn: 'وەرگرتن',
    openCard: 'ڤەكرن',
    returnLabel: 'زڤڕاندن:',
    overdueFull: 'گيروبووى!',
    dueTodayFull: 'ئەڤرۆ',
    docPhotosTitle: 'بەلگەنامە',
    showcasePhotosTitle: 'پێشاندان',
    bookedPrefix: 'حەجز:',
  },
  en: {
    utilizationPct: 'active',
    dueReturnSuffix: 'due',
    finesPendingSub: 'Pending',
    overdueOrDueTodayFilter: 'Overdue / Today',
    cardsView: 'Cards',
    tableView: 'Table',
    dueStripTitle: (today, count) => `Due today (${today}) or overdue (${count})`,
    returnAndClose: 'Return',
    emptyFleetTitle: 'Add Fleet Vehicles',
    emptyFleetDesc: 'Add vehicles in Warehouse to view them here.',
    addFirstVehicle: 'Add Vehicle',
    officeSettingsBtn: 'Settings',
    noMatchingVehicles: 'No matches.',
    colVehicle: 'Vehicle',
    colPlate: 'Plate',
    colCategory: 'Type',
    colStatus: 'Status',
    colRate: 'Rate',
    colRenterOrBooking: 'Lessee',
    colAction: 'Action',
    overdueTag: 'Overdue',
    dueTodayTag: 'Today',
    bookingPrefix: 'Booking:',
    receiveBtn: 'Return',
    openCard: 'Open',
    returnLabel: 'Return:',
    overdueFull: 'Overdue!',
    dueTodayFull: 'Due Today',
    docPhotosTitle: 'Docs',
    showcasePhotosTitle: 'Photos',
    bookedPrefix: 'Booked:',
  },
};

export type DashboardSectionKey =
  | 'dashboard'
  | 'warehouse'
  | 'contracts'
  | 'bookings'
  | 'insurance'
  | 'customers'
  | 'fines'
  | 'finance'
  | 'settings';

type BoardFilter =
  | 'all'
  | 'available'
  | 'rented'
  | 'booked'
  | 'cleaning'
  | 'maintenance'
  | 'due';

interface DashboardViewProps {
  office: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  fines: TrafficFine[];
  actorRole?: ActorRole;
  lang: AppLanguage;
  undoLabel?: string | null;
  onUndo: () => void;
  onNavigate: (section: DashboardSectionKey) => void;
  onNewContract: () => void;
  onSelectVehicle: (vehicle: Vehicle) => void;
  onReturnContract: (contract: Contract) => void;
  onOpenTransferContract: () => void;
  onOpenTransferBooking: () => void;
  onOpenVouchers: () => void;
  onOpenShowcase: () => void;
}

export function DashboardView({
  office,
  vehicles,
  contracts,
  bookings,
  fines,
  actorRole = 'ADMIN',
  lang,
  undoLabel,
  onUndo,
  onNavigate,
  onNewContract,
  onSelectVehicle,
  onReturnContract,
  onOpenTransferContract,
  onOpenTransferBooking,
  onOpenVouchers,
  onOpenShowcase,
}: DashboardViewProps) {
  const isAdmin = actorRole === 'ADMIN';
  const t = UI_I18N[lang];
  const d = pickText(lang, DASHBOARD_TEXT);
  const today = todayIsoDate();
  const currency = office.currency || '$';

  const [statusFilter, setStatusFilter] = useState<BoardFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | VehicleCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const activeContractByVehicle = useMemo(() => {
    const map = new Map<string, Contract>();
    for (const c of contracts) {
      if (c.status === 'active') map.set(c.vehicleId, c);
    }
    return map;
  }, [contracts]);

  const upcomingBookingByVehicle = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const b of bookings) {
      if (b.status === 'active' || b.status === 'pending' || b.status === 'confirmed') {
        if (!map.has(b.vehicleId)) map.set(b.vehicleId, b);
      }
    }
    return map;
  }, [bookings]);

  const stats = useMemo(() => {
    let available = 0;
    let rented = 0;
    let booked = 0;
    let cleaning = 0;
    let maintenance = 0;
    let dueCount = 0;

    for (const v of vehicles) {
      if (v.status === 'rented') {
        rented++;
        const ac = activeContractByVehicle.get(v.id);
        if (ac && getContractDueStatus(ac)) dueCount++;
      } else if (v.status === 'cleaning') {
        cleaning++;
      } else if (v.status === 'maintenance') {
        maintenance++;
      } else if (v.status === 'booked' || upcomingBookingByVehicle.has(v.id)) {
        booked++;
      } else {
        available++;
      }
    }

    const pendingFinesCount = fines.filter((f) => f.status === 'pending' || f.status === 'charged').length;
    const utilizationPct = vehicles.length > 0 ? Math.round((rented / vehicles.length) * 100) : 0;

    return {
      available,
      rented,
      booked,
      cleaning,
      maintenance,
      dueCount,
      utilizationPct,
      pendingFinesCount,
    };
  }, [vehicles, fines, activeContractByVehicle, upcomingBookingByVehicle]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      const ac = activeContractByVehicle.get(v.id);
      const bk = upcomingBookingByVehicle.get(v.id);
      const due = ac ? getContractDueStatus(ac) : null;
      const cat = v.category || 'sedan';

      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (statusFilter === 'available' && (v.status !== 'available' || Boolean(bk))) return false;
      if (statusFilter === 'rented' && v.status !== 'rented') return false;
      if (statusFilter === 'booked' && v.status !== 'booked' && !bk) return false;
      if (statusFilter === 'cleaning' && v.status !== 'cleaning') return false;
      if (statusFilter === 'maintenance' && v.status !== 'maintenance') return false;
      if (statusFilter === 'due' && !due) return false;

      if (!q) return true;
      return (
        (v.code || '').toLowerCase().includes(q) ||
        v.regNo.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        (v.group || '').toLowerCase().includes(q) ||
        (ac?.lesseeName || '').toLowerCase().includes(q) ||
        (ac?.phone || '').toLowerCase().includes(q) ||
        (bk?.lesseeName || '').toLowerCase().includes(q)
      );
    });
  }, [
    vehicles,
    activeContractByVehicle,
    upcomingBookingByVehicle,
    statusFilter,
    categoryFilter,
    searchQuery,
  ]);

  const dueContracts = useMemo(
    () =>
      contracts
        .filter((c) => c.status === 'active' && Boolean(getContractDueStatus(c)))
        .sort((a, b) => a.endDateTime.localeCompare(b.endDateTime)),
    [contracts]
  );

  return (
    <div className="space-y-5">
      {/* Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div className="card-custom p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--theme-text-muted)]">
            <span>
              {t.available} / {t.allVehicles}
            </span>
            <CarFront className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-mono-num text-2xl font-extrabold">
              {stats.available} <span className="text-xs opacity-60">/ {vehicles.length}</span>
            </div>
            <span className="font-mono-num text-xs font-extrabold text-sky-600 dark:text-sky-400">
              {stats.utilizationPct}% {d.utilizationPct}
            </span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-[var(--theme-surface-tint)] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${stats.utilizationPct}%` }}
              />
            </div>
            <div className="text-[11px] text-[var(--theme-text-muted)] font-mono-num">
              {stats.rented} {t.rented} · {stats.booked} {t.booked}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('contracts')}
          className="card-custom p-4 flex flex-col justify-between gap-2 text-start hover:border-[var(--theme-accent-primary)] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--theme-text-muted)]">
            <span>{t.navContracts}</span>
            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{stats.rented}</div>
          <div className="text-[11px]">
            {stats.dueCount > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-extrabold font-mono-num">
                {stats.dueCount} {d.dueReturnSuffix}
              </span>
            ) : (
              <span className="text-[var(--theme-text-muted)]">{t.dueReturnsZero}</span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('fines')}
          className="card-custom p-4 flex flex-col justify-between gap-2 text-start hover:border-[var(--theme-accent-primary)] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--theme-text-muted)]">
            <span>{t.navFines}</span>
            <Siren className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {stats.pendingFinesCount}
          </div>
          <div className="text-[11px] text-[var(--theme-text-muted)]">
            {d.finesPendingSub}
          </div>
        </button>
      </div>

      {/* Control Hub (.rooms-control-panel) */}
      <section className="rooms-control-panel space-y-4">
        <div className="rooms-panel-top">
          <div>
            <h2 className="font-display text-lg font-extrabold">{t.controlHubTitle}</h2>
            <p className="text-xs text-[var(--theme-text-muted)]">{t.controlHubSub}</p>
          </div>
          <div className="w-full sm:w-auto sm:flex sm:items-center">
            <button
              type="button"
              onClick={onNewContract}
              className="btn-grad-primary w-full sm:w-auto h-[40px] px-4 text-xs whitespace-nowrap justify-center"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.newContractBtn}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {/* Box 1: Statuses */}
          <div className="category-box">
            <div className="category-title">
              <span>{t.boxStatusesTitle}</span>
            </div>
            <div className="statuses-buttons-grid">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'all' ? 'active-filter' : ''
                }`}
              >
                <span>{t.allVehicles}</span>
                <span className="font-mono-num font-extrabold">{vehicles.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('available')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'available' ? 'active-filter' : ''
                }`}
              >
                <span className="text-emerald-600 dark:text-emerald-400">{t.available}</span>
                <span className="font-mono-num font-extrabold">{stats.available}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('rented')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'rented' ? 'active-filter' : ''
                }`}
              >
                <span className="text-rose-600 dark:text-rose-400">{t.rented}</span>
                <span className="font-mono-num font-extrabold">{stats.rented}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('booked')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'booked' ? 'active-filter' : ''
                }`}
              >
                <span className="text-amber-600 dark:text-amber-400">{t.booked}</span>
                <span className="font-mono-num font-extrabold">{stats.booked}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('cleaning')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'cleaning' ? 'active-filter' : ''
                }`}
              >
                <span className="text-sky-600 dark:text-sky-400">{t.cleaning}</span>
                <span className="font-mono-num font-extrabold">{stats.cleaning}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('maintenance')}
                className={`filter-pill-btn text-xs ${
                  statusFilter === 'maintenance' ? 'active-filter' : ''
                }`}
              >
                <span>{t.maintenance}</span>
                <span className="font-mono-num font-extrabold">{stats.maintenance}</span>
              </button>
              {stats.dueCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('due')}
                  className={`span-full-col filter-pill-btn text-xs border-rose-400 ${
                    statusFilter === 'due' ? 'active-filter' : ''
                  }`}
                >
                  <span className="text-rose-600 dark:text-rose-400 font-extrabold">
                    {d.overdueOrDueTodayFilter}
                  </span>
                  <span className="font-mono-num font-extrabold text-rose-600 dark:text-rose-400">
                    {stats.dueCount}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Box 2: Operations & Transfers */}
          <div className="category-box">
            <div className="category-title">
              <span>{t.boxOperationsTitle}</span>
            </div>
            <div className="operations-transfers-grid">
              <button
                type="button"
                onClick={onOpenTransferContract}
                className="btn-grad-purple py-2.5 px-3 text-xs"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span>{t.transferContractBtn}</span>
              </button>
              <button
                type="button"
                onClick={onOpenTransferBooking}
                className="btn-grad-warning py-2.5 px-3 text-xs"
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>{t.transferBookingBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fines')}
                className="span-full-col btn-grad-danger py-2.5 px-3 text-xs"
              >
                <Siren className="w-4 h-4 shrink-0" />
                <span>{t.lookupFineBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('bookings')}
                className="btn-grad-teal py-2.5 px-3 text-xs"
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>{t.navBookings}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('customers')}
                className="btn-grad-info py-2.5 px-3 text-xs"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{t.navCustomers}</span>
              </button>
            </div>
          </div>

          {/* Box 3: Reports, Map & Undo */}
          <div className="category-box">
            <div className="category-title">
              <span>{t.boxReportsTitle}</span>
            </div>
            <div className="reports-admin-merged-grid">
              <button
                type="button"
                onClick={onOpenVouchers}
                className="btn-grad-info py-2.5 px-3 text-xs"
              >
                <Receipt className="w-4 h-4 shrink-0" />
                <span>{t.vouchersBtn}</span>
              </button>
              <button
                type="button"
                onClick={onOpenShowcase}
                className="btn-grad-admin py-2.5 px-3 text-xs"
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>{t.publicShowcaseBtn}</span>
              </button>
              <button
                type="button"
                disabled={!undoLabel}
                onClick={onUndo}
                className="btn-grad-undo py-2.5 px-3 text-xs disabled:opacity-45"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{undoLabel ? `${t.undoBtn}: ${undoLabel}` : t.undoBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('insurance')}
                className="btn-grad-secondary py-2.5 px-3 text-xs"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{t.navInsurance}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Search, Category Bar & Grid/Table View Switcher */}
      <div className="card-custom p-3 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="w-4 h-4 opacity-50 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="hotel-input w-full ps-10 pe-3 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center justify-between gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | VehicleCategory)}
            aria-label={d.colCategory}
            className="hotel-select w-full lg:w-auto px-3 text-xs font-bold lg:min-w-[165px]"
          >
            <option value="all">{t.allCategories}</option>
            {(Object.keys(t.vehicleCategoryLabels) as VehicleCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {t.vehicleCategoryLabels[cat]}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{d.cardsView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-[var(--theme-accent-primary)] text-white shadow-xs'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]'
              }`}
            >
              <TableProperties className="w-3.5 h-3.5" />
              <span>{d.tableView}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Due Returns Alert Strip */}
      {dueContracts.length > 0 && (
        <div className="card-custom p-4 border-rose-400/70 space-y-2.5">
          <div className="text-xs font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <Clock className="w-4 h-4 shrink-0" />
            <span>{d.dueStripTitle(formatDayDate(today, lang), dueContracts.length)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {dueContracts.map((c) => (
              <div
                key={c.id}
                className="hotel-subtle-box px-3 py-2 flex flex-wrap items-center gap-3 text-xs"
              >
                <div>
                  <span className="font-mono-num font-bold">#{c.contractNo}</span> ·{' '}
                  <strong>{c.lesseeName}</strong> ({c.vehicleCode || c.regNo}) ·{' '}
                  <span className="font-mono-num">
                    {formatDateTimeDisplay(c.endDateTime, c.endTime, lang)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onReturnContract(c)}
                  className="btn-grad-success px-2.5 py-1 text-[11px] whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{d.returnAndClose}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fleet Grid or Compact Executive Table */}
      {vehicles.length === 0 ? (
        <div className="card-custom p-10 text-center space-y-4">
          <CarFront className="w-12 h-12 mx-auto opacity-50" />
          <h3 className="font-display text-lg font-extrabold">{d.emptyFleetTitle}</h3>
          <p className="text-xs text-[var(--theme-text-muted)] max-w-md mx-auto">
            {d.emptyFleetDesc}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('warehouse')}
              className="btn-grad-primary px-5 py-2.5 text-xs"
            >
              {d.addFirstVehicle}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="btn-grad-secondary px-5 py-2.5 text-xs"
              >
                {d.officeSettingsBtn}
              </button>
            )}
          </div>
        </div>
      ) : filteredVehicles.length === 0 ? (
        <div className="card-custom p-10 text-center text-sm text-[var(--theme-text-muted)]">
          {d.noMatchingVehicles}
        </div>
      ) : viewMode === 'table' ? (
        <div className="card-custom overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] text-[var(--theme-text-muted)]">
                <tr>
                  <th className="py-3 px-3.5 font-extrabold">{d.colVehicle}</th>
                  <th className="py-3 px-3.5 font-extrabold">{d.colPlate}</th>
                  <th className="py-3 px-3.5 font-extrabold">{d.colCategory}</th>
                  <th className="py-3 px-3.5 font-extrabold">{d.colStatus}</th>
                  <th className="py-3 px-3.5 font-extrabold">{d.colRate}</th>
                  <th className="py-3 px-3.5 font-extrabold">{d.colRenterOrBooking}</th>
                  <th className="py-3 px-3.5 font-extrabold text-end">{d.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {filteredVehicles.map((v) => {
                  const ac = activeContractByVehicle.get(v.id);
                  const bk = upcomingBookingByVehicle.get(v.id);
                  const dueStatus = ac ? getContractDueStatus(ac) : null;
                  const cat = v.category || 'sedan';
                  const thumb = v.showcaseImages?.[0] || v.imageUrl || getVehicleFallbackImage(cat);
                  const statusTone =
                    v.status === 'rented'
                      ? 'text-rose-600 dark:text-rose-400'
                      : v.status === 'cleaning'
                        ? 'text-sky-600 dark:text-sky-400'
                        : v.status === 'maintenance'
                          ? 'text-slate-600 dark:text-slate-400'
                          : v.status === 'booked' || bk
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400';

                  return (
                    <tr
                      key={v.id}
                      onClick={() => onSelectVehicle(v)}
                      className="cursor-pointer hover:bg-[var(--theme-surface-light)] transition-colors"
                    >
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={thumb}
                            alt={getVehicleDisplayTitle(v)}
                            className="w-14 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/80 object-contain object-center p-0.5 border border-[var(--theme-border-soft)] shrink-0"
                          />
                          <div>
                            <div className="font-display font-bold">{getVehicleDisplayTitle(v)}</div>
                            <div className="font-mono-num text-[11px] text-[var(--theme-text-muted)]">
                              {v.code || '—'} · {v.modelYear || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono-num font-bold whitespace-nowrap">
                        {v.regNo}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        {t.vehicleCategoryLabels[cat]}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <span className={`font-extrabold ${statusTone}`}>
                          {t.vehicleStatusLabels[v.status]}
                        </span>
                        {dueStatus && (
                          <div className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400">
                            {dueStatus === 'overdue' ? d.overdueTag : d.dueTodayTag}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono-num font-bold whitespace-nowrap">
                        {formatMoney(Number(v.defaultDailyRate || 0), v.defaultCurrency || currency)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        {ac ? (
                          <div>
                            <div className="font-bold">{ac.lesseeName}</div>
                            <div className="font-mono-num text-[11px] text-[var(--theme-text-muted)]">
                              #{ac.contractNo} · {formatDateTimeDisplay(ac.endDateTime, ac.endTime, lang)}
                            </div>
                          </div>
                        ) : bk ? (
                          <div className="text-amber-700 dark:text-amber-400 font-semibold">
                            {d.bookingPrefix} {bk.lesseeName} ({formatDayDate(bk.startDate, lang)})
                          </div>
                        ) : (
                          <span className="text-[var(--theme-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-end whitespace-nowrap">
                        {ac ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onReturnContract(ac);
                            }}
                            className="btn-grad-success px-2.5 py-1 text-[11px]"
                          >
                            {d.receiveBtn}
                          </button>
                        ) : (
                          <span className="text-[11px] font-bold text-[var(--theme-accent-primary)]">
                            {d.openCard}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredVehicles.map((v) => {
            const ac = activeContractByVehicle.get(v.id);
            const bk = upcomingBookingByVehicle.get(v.id);
            const dueStatus = ac ? getContractDueStatus(ac) : null;
            const cat = v.category || 'sedan';
            const thumb = v.showcaseImages?.[0] || v.imageUrl || getVehicleFallbackImage(cat);
            const docCount =
              (v.documentImages || []).length +
              (v.frontRegMediaId ? 1 : 0) +
              (v.backRegMediaId ? 1 : 0);
            const showcaseCount = (v.showcaseImages || []).length;

            const cardClass =
              v.status === 'rented'
                ? `occupied ${dueStatus === 'overdue' ? 'due-overdue' : dueStatus === 'today' ? 'due-today' : ''}`
                : v.status === 'cleaning'
                  ? 'cleaning'
                  : v.status === 'maintenance'
                    ? 'maintenance'
                    : v.status === 'booked' || bk
                      ? 'reserved'
                      : '';

            return (
              <div
                key={v.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectVehicle(v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectVehicle(v);
                  }
                }}
                className={`vehicle-card ${cardClass} p-3.5 flex flex-col justify-between gap-2.5`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3">
                    <img
                      src={thumb}
                      alt={getVehicleDisplayTitle(v)}
                      className="w-24 h-16 rounded-xl bg-slate-100 dark:bg-slate-900/70 object-contain object-center p-0.5 border border-black/10 dark:border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-num text-xs font-extrabold">
                          {v.code || v.regNo}
                        </span>
                        <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-black/10 dark:bg-white/10">
                          {v.regNo}
                        </span>
                      </div>
                      <div className="font-display text-sm font-extrabold truncate mt-0.5">
                        {getVehicleDisplayTitle(v)}
                      </div>
                      <div className="text-[11px] opacity-80 flex items-center justify-between mt-0.5">
                        <span>{t.vehicleCategoryLabels[cat]}</span>
                        <span className="font-mono-num font-bold">
                          {formatMoney(Number(v.defaultDailyRate || 0), v.defaultCurrency || currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {ac ? (
                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-black/25 border border-black/10 dark:border-white/10 text-xs space-y-1">
                      <div className="font-extrabold flex items-center justify-between">
                        <span className="truncate">{ac.lesseeName}</span>
                        <span className="font-mono-num text-[11px]">#{ac.contractNo}</span>
                      </div>
                      <div className="font-mono-num text-[11px] opacity-80">
                        {d.returnLabel} {formatDateTimeDisplay(ac.endDateTime, ac.endTime, lang)}
                      </div>
                      {dueStatus && (
                        <span
                          className={`due-checkout-pill ${
                            dueStatus === 'overdue' ? 'is-overdue' : 'is-today'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          <span>
                            {dueStatus === 'overdue' ? d.overdueFull : d.dueTodayFull}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="font-extrabold">{t.vehicleStatusLabels[v.status]}</span>
                      <span className="font-mono-num text-[11px] opacity-75 flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5" title={d.docPhotosTitle}>
                          <ShieldCheck className="w-3 h-3" />
                          {Math.min(docCount, MAX_DOCUMENT_IMAGES)}/{MAX_DOCUMENT_IMAGES}
                        </span>
                        <span className="inline-flex items-center gap-0.5" title={d.showcasePhotosTitle}>
                          <Images className="w-3 h-3" />
                          {showcaseCount}/{MAX_SHOWCASE_IMAGES}
                        </span>
                      </span>
                    </div>
                  )}

                  {bk && (
                    <div className="booking-alert-pill">
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {d.bookedPrefix} {bk.lesseeName} ({formatDayDate(bk.startDate, lang)})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
