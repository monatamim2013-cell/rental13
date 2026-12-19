import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Siren,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { auth, googleProvider, isOfflineNetworkError } from './lib/firebase';
import {
  clearSavedActiveOfficeId,
  fetchAuditLogs,
  fetchBookings,
  fetchContracts,
  fetchCustomers,
  fetchEmployees,
  fetchExistingWorkspaceOffice,
  fetchExpenses,
  fetchFines,
  fetchHrEntries,
  fetchInsuranceRecords,
  fetchPayments,
  fetchPrivateConfig,
  fetchPublicShowcase,
  fetchVehicles,
  fetchVouchers,
  getOfficeShareUrl,
  getSavedActiveOfficeId,
  readOfficeIdFromUrl,
  recordAuditLog,
  resetActiveOfficeSelection,
  saveActiveOfficeId,
  syncOfficePublicLicenseIfOwner,
  syncOfficeUrlParam,
  syncPublicShowcase,
} from './lib/firestoreService';
import { formatDayDate, formatTime12h, getTodayISO } from './lib/dateUtils';
import { pickText } from './lib/i18nViews';
import { MAX_SHOWCASE_IMAGES, SYSTEM_ICON_URL } from './lib/rentalUtils';
import { SoundFX } from './lib/pngExport';
import { getLangDir, UI_I18N } from './lib/uiI18n';
import {
  INITIAL_TRIAL_DAYS,
  checkLicenseEffective,
  getIsoDateDaysFromNow,
  isDeveloperModeFromUrl,
  type LicenseVerificationResult,
} from './lib/licensing';
import {
  getOutboxSyncSummary,
  loadWorkspaceSnapshot,
  probeServerReachability,
  runOutboxSync,
  saveWorkspaceSnapshot,
  subscribeOfflineState,
  type WorkspaceSnapshotData,
} from './lib/offlineSyncEngine';
import type {
  AppLanguage,
  AuditLogCategory,
  AuditLogRecord,
  Booking,
  Contract,
  Customer,
  EmployeeAccount,
  Expense,
  HrEntry,
  InsuranceRecord,
  OfficeSettings,
  Payment,
  PrivateSecurityConfig,
  PublicOfficeState,
  PublicVehicleSummary,
  SessionActor,
  ThemeMode,
  TrafficFine,
  Vehicle,
  VoucherRecord,
} from './types/rental';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  LanguageSwitcherButton,
  SystemFooter,
  ThemeSwitcherButton,
} from './components/ShellComponents';
import { PublicShowcaseView } from './components/PublicShowcaseView';
import type { DashboardSectionKey } from './components/DashboardView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SyncStatusIndicator } from './components/SyncStatusIndicator';

const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const WarehouseView = lazy(() =>
  import('./components/WarehouseView').then((m) => ({ default: m.WarehouseView }))
);
const ContractsView = lazy(() =>
  import('./components/ContractsView').then((m) => ({ default: m.ContractsView }))
);
const BookingsView = lazy(() =>
  import('./components/BookingsView').then((m) => ({ default: m.BookingsView }))
);
const InsuranceView = lazy(() =>
  import('./components/InsuranceView').then((m) => ({ default: m.InsuranceView }))
);
const CustomersView = lazy(() =>
  import('./components/CustomersView').then((m) => ({ default: m.CustomersView }))
);
const FinesView = lazy(() =>
  import('./components/FinesView').then((m) => ({ default: m.FinesView }))
);
const FinanceView = lazy(() =>
  import('./components/FinanceView').then((m) => ({ default: m.FinanceView }))
);
const AdminConsole = lazy(() =>
  import('./components/AdminConsole').then((m) => ({ default: m.AdminConsole }))
);
const VehicleDetailModal = lazy(() =>
  import('./components/VehicleDetailModal').then((m) => ({ default: m.VehicleDetailModal }))
);
const SwapContractVehicleModal = lazy(() =>
  import('./components/OperationalModals').then((m) => ({ default: m.SwapContractVehicleModal }))
);
const TransferBookingVehicleModal = lazy(() =>
  import('./components/OperationalModals').then((m) => ({ default: m.TransferBookingVehicleModal }))
);
const EmployeeVoucherModal = lazy(() =>
  import('./components/EmployeeVoucherModal').then((m) => ({ default: m.EmployeeVoucherModal }))
);
const StaffPinModal = lazy(() =>
  import('./components/StaffPinModal').then((m) => ({ default: m.StaffPinModal }))
);
const LicenseGateView = lazy(() =>
  import('./components/LicenseGateView').then((m) => ({ default: m.LicenseGateView }))
);
const DeveloperLicenseModal = lazy(() =>
  import('./components/DeveloperLicenseModal').then((m) => ({ default: m.DeveloperLicenseModal }))
);
const SetupView = lazy(() =>
  import('./components/SetupView').then((m) => ({ default: m.SetupView }))
);
const StaffLoginView = lazy(() =>
  import('./components/StaffLoginView').then((m) => ({ default: m.StaffLoginView }))
);

type AppViewMode = 'loading' | 'welcome' | 'setup' | 'public' | 'login' | 'expired' | 'app';

const THEME_STORAGE_KEY = 'rtm_app_theme';
const LANG_STORAGE_KEY = 'rtm_app_lang';
const SIDEBAR_COLLAPSED_KEY = 'rtm_sidebar_collapsed';

function getInitialTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'navy' || val === 'warm' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return 'navy';
}

function getInitialLang(): AppLanguage {
  try {
    const val = localStorage.getItem(LANG_STORAGE_KEY);
    if (val === 'ar' || val === 'ku' || val === 'en') return val;
  } catch {
    // ignore
  }
  return 'ar';
}

function getInitialSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function buildPublicStateFromOffice(
  uid: string,
  office: OfficeSettings,
  vehicles: Vehicle[],
  licenseCheck?: LicenseVerificationResult | null
): PublicOfficeState {
  const mappedVehicles: PublicVehicleSummary[] = vehicles.map((v) => ({
    id: v.id,
    code: v.code || v.regNo,
    plateNumber: v.regNo,
    make: v.brand,
    model: v.group || '',
    year: v.modelYear || '',
    color: v.color,
    category: v.category || 'sedan',
    transmission: v.transmission || 'automatic',
    fuelType: v.fuelType || 'petrol',
    dailyRate: Number(v.defaultDailyRate || 0),
    weeklyRate: Number(v.weeklyRate || 0),
    monthlyRate: Number(v.monthlyRate || 0),
    hourlyRate: Number(v.hourlyRate || 0),
    currency: v.defaultCurrency || office.currency || '$',
    status: v.status,
    imageUrl: v.imageUrl,
    showcaseImages: (v.showcaseImages || []).slice(0, MAX_SHOWCASE_IMAGES),
    notes: v.notes,
  }));
  return {
    officeId: uid,
    officeNameAr: office.officeNameAr,
    officeNameKu: office.officeNameKu,
    officeNameEn: office.officeNameEn,
    city: office.city,
    address: office.officeAddressAr,
    kurdishAddress: office.officeAddressKu,
    englishAddress: office.officeAddressEn,
    phones: office.phones,
    email: office.email,
    mapUrl: office.mapUrl,
    websiteUrl: office.websiteUrl || getOfficeShareUrl(uid),
    logoUrl: office.logoUrl,
    currency: office.currency || '$',
    carouselTexts: office.carouselTexts || [],
    carouselImages: office.carouselImages || [],
    vehicles: mappedVehicles,
    totalFleetCount: vehicles.length,
    availableCount: vehicles.filter((v) => v.status === 'available').length,
    isSetup: true,
    isExpired: licenseCheck ? licenseCheck.expired : false,
    isActivated: licenseCheck ? licenseCheck.active : true,
    expiryMessage: licenseCheck?.message || '',
  };
}

const TopbarClock = React.memo(({ lang }: { lang: AppLanguage }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="hidden sm:flex items-center gap-2 text-[11px] text-[var(--theme-text-muted)] font-mono-num">
      <Clock className="w-3.5 h-3.5 text-[var(--theme-accent-primary)] shrink-0" />
      <span className="font-bold">{formatTime12h(now, lang)}</span>
      <span>·</span>
      <span>{formatDayDate(getTodayISO(), lang)}</span>
    </div>
  );
});

function RentalWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [lang, setLang] = useState<AppLanguage>(getInitialLang);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(getInitialSidebarCollapsed);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Hotel_System-aligned View Machine
  const [viewMode, setViewMode] = useState<AppViewMode>('loading');
  const [activeOfficeId, setActiveOfficeId] = useState<string>(
    () => readOfficeIdFromUrl() || getSavedActiveOfficeId()
  );
  const [publicShowcaseData, setPublicShowcaseData] = useState<PublicOfficeState | null>(null);

  // Navigation & operational state
  const [activeSection, setActiveSection] = useState<DashboardSectionKey>('dashboard');
  const [loadingData, setLoadingData] = useState(false);
  const [loadingLoginData, setLoadingLoginData] = useState(false);

  const [office, setOffice] = useState<OfficeSettings | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [insuranceRecords, setInsuranceRecords] = useState<InsuranceRecord[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [fines, setFines] = useState<TrafficFine[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<EmployeeAccount[]>([]);
  const [hrEntries, setHrEntries] = useState<HrEntry[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  // Security / Staff Session Actor (starts null until dropdown+password sign in)
  const [hasAdminPin, setHasAdminPin] = useState(false);
  const [adminPinHash, setAdminPinHash] = useState('');
  const [sessionActor, setSessionActor] = useState<SessionActor | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);

  // Modals & Cross-tab Prefills
  const [prefillBooking, setPrefillBooking] = useState<Booking | null>(null);
  const [prefillVehicleId, setPrefillVehicleId] = useState<string | null>(null);
  const [returnContractId, setReturnContractId] = useState<string | null>(null);
  const [printContractAfterSwap, setPrintContractAfterSwap] = useState<Contract | null>(null);
  const [finesInitialVehicleId, setFinesInitialVehicleId] = useState<string | undefined>(undefined);

  const [detailVehicleId, setDetailVehicleId] = useState<string | null>(null);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [swapInitialContract, setSwapInitialContract] = useState<Contract | null>(null);
  const [transferBookingOpen, setTransferBookingOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [undoEntry, setUndoEntry] = useState<{ label: string; run: () => Promise<void> } | null>(null);

  // Licensing & Developer Mode (&dev=1 manually added by developer)
  const isDeveloperMode = useMemo(() => isDeveloperModeFromUrl(), []);
  const [devModalOpen, setDevModalOpen] = useState(false);
  const autoOpenedDevRef = useRef(false);
  const [licenseVerification, setLicenseVerification] = useState<LicenseVerificationResult | null>(null);

  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [isServerOnline, setIsServerOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [isSyncingOutbox, setIsSyncingOutbox] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [hasPendingOps, setHasPendingOps] = useState(false);
  const privateConfigRef = useRef<PrivateSecurityConfig>({
    exists: false,
    hasAdminPin: false,
    adminPinHash: '',
    licenseActive: true,
    licenseExpiryDate: '',
    taxPercent: 0,
  });
  const langRef = useRef<AppLanguage>(lang);
  langRef.current = lang;

  const t = UI_I18N[lang];
  const dir = getLangDir(lang);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    document.body.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    if (type === 'error') {
      SoundFX.playError();
    } else {
      SoundFX.playSuccess();
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Open Developer modal automatically once when &dev=1 is present in URL
  useEffect(() => {
    if (isDeveloperMode && !autoOpenedDevRef.current) {
      autoOpenedDevRef.current = true;
      setDevModalOpen(true);
    }
  }, [isDeveloperMode]);

  // Keep browser URL synced with activeOfficeId on visitor/login/expired/app views (preserving &dev=1)
  useEffect(() => {
    if (
      !activeOfficeId ||
      (viewMode !== 'public' &&
        viewMode !== 'login' &&
        viewMode !== 'expired' &&
        viewMode !== 'app')
    ) {
      return;
    }
    syncOfficeUrlParam(activeOfficeId);
  }, [activeOfficeId, viewMode]);

  const applySnapshotToState = useCallback(
    (uid: string, snap: WorkspaceSnapshotData) => {
      const licCheck = checkLicenseEffective(snap.publicShowcase || { isSetup: true }, snap.privateConfig);
      privateConfigRef.current = snap.privateConfig;
      setOffice(snap.office);
      setVehicles(snap.vehicles);
      setContracts(snap.contracts);
      setBookings(snap.bookings);
      setInsuranceRecords(snap.insuranceRecords);
      setCustomers(snap.customers);
      setFines(snap.fines);
      setPayments(snap.payments);
      setExpenses(snap.expenses);
      setEmployees(snap.employees);
      setHrEntries(snap.hrEntries);
      setVouchers(snap.vouchers);
      setAuditLogs(snap.auditLogs);
      setHasAdminPin(Boolean(snap.privateConfig?.hasAdminPin));
      setAdminPinHash(snap.privateConfig?.adminPinHash || '');
      setLicenseVerification(licCheck);
      setPublicShowcaseData(
        snap.publicShowcase || buildPublicStateFromOffice(uid, snap.office, snap.vehicles, licCheck)
      );
      return { officeDoc: snap.office, licCheck };
    },
    []
  );

  const loadFullWorkspaceData = useCallback(async (uid: string, preloadedOffice?: OfficeSettings) => {
    setLoadingData(true);
    try {
      const officeDoc = preloadedOffice || (await fetchExistingWorkspaceOffice(uid));
      if (!officeDoc) {
        return null;
      }
      const [
        vList,
        cList,
        bList,
        iList,
        custList,
        fList,
        payList,
        expList,
        empList,
        hrList,
        vouchList,
        audList,
        privCfg,
      ] = await Promise.all([
        fetchVehicles(uid),
        fetchContracts(uid),
        fetchBookings(uid),
        fetchInsuranceRecords(uid),
        fetchCustomers(uid),
        fetchFines(uid),
        fetchPayments(uid),
        fetchExpenses(uid),
        fetchEmployees(uid),
        fetchHrEntries(uid),
        fetchVouchers(uid),
        fetchAuditLogs(uid),
        fetchPrivateConfig(uid),
      ]);

      const licCheck = checkLicenseEffective({ isSetup: true }, privCfg);
      const nextPubState = buildPublicStateFromOffice(uid, officeDoc, vList, licCheck);
      privateConfigRef.current = privCfg;
      setOffice(officeDoc);
      setVehicles(vList);
      setContracts(cList);
      setBookings(bList);
      setInsuranceRecords(iList);
      setCustomers(custList);
      setFines(fList);
      setPayments(payList);
      setExpenses(expList);
      setEmployees(empList);
      setHrEntries(hrList);
      setVouchers(vouchList);
      setAuditLogs(audList);
      setHasAdminPin(privCfg.hasAdminPin);
      setAdminPinHash(privCfg.adminPinHash);
      setLicenseVerification(licCheck);
      setPublicShowcaseData(nextPubState);
      setIsServerOnline(true);
      setLastSyncedAt(Date.now());

      // Persist full offline snapshot in IndexedDB so the workspace works across offline restarts
      void saveWorkspaceSnapshot(uid, {
        office: officeDoc,
        vehicles: vList,
        contracts: cList,
        bookings: bList,
        insuranceRecords: iList,
        customers: custList,
        fines: fList,
        payments: payList,
        expenses: expList,
        employees: empList,
        hrEntries: hrList,
        vouchers: vouchList,
        auditLogs: audList,
        privateConfig: privCfg,
        publicShowcase: nextPubState,
      });

      void syncPublicShowcase(uid, officeDoc, vList)
        .then(() =>
          licCheck.expired
            ? syncOfficePublicLicenseIfOwner(uid, user?.uid, nextPubState, licCheck)
            : nextPubState
        )
        .catch(() => {});
      return { officeDoc, licCheck };
    } catch (err) {
      if (isOfflineNetworkError(err) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        setIsServerOnline(false);
        const cached = await loadWorkspaceSnapshot(uid);
        if (cached) {
          return applySnapshotToState(uid, cached.data);
        }
      }
      throw err;
    } finally {
      setLoadingData(false);
    }
  }, [user?.uid, applySnapshotToState]);

  const loadAuthSummaryForLogin = useCallback(async (uid: string) => {
    setLoadingLoginData(true);
    try {
      const [officeDoc, empList, privCfg, pubDoc] = await Promise.all([
        fetchExistingWorkspaceOffice(uid),
        fetchEmployees(uid),
        fetchPrivateConfig(uid),
        fetchPublicShowcase(uid).catch(() => null),
      ]);
      if (!officeDoc) {
        setOffice(null);
        return { exists: false as const };
      }
      const licCheck = checkLicenseEffective(pubDoc || { isSetup: true }, privCfg);
      if (pubDoc && licCheck.expired) {
        void syncOfficePublicLicenseIfOwner(uid, user?.uid, pubDoc, licCheck);
      }
      setOffice(officeDoc);
      setEmployees(empList);
      setHasAdminPin(privCfg.hasAdminPin);
      setAdminPinHash(privCfg.adminPinHash);
      setLicenseVerification(licCheck);
      return { exists: true as const, officeDoc, licCheck };
    } finally {
      setLoadingLoginData(false);
    }
  }, [user?.uid]);

  // Main bootstrap matching Hotel_System flow
  const bootstrapWorkspace = useCallback(
    async (currentUser: User | null, overrideOfficeId?: string) => {
      const urlOfficeId = overrideOfficeId !== undefined ? overrideOfficeId : readOfficeIdFromUrl();
      const savedOfficeId = overrideOfficeId !== undefined ? overrideOfficeId : getSavedActiveOfficeId();
      const candidateId = urlOfficeId || savedOfficeId || (currentUser?.uid || '');

      if (!candidateId) {
        setViewMode('welcome');
        return;
      }

      // Case A: Authenticated owner accessing their own workspace (or no external office requested)
      if (
        currentUser &&
        currentUser.emailVerified &&
        (!urlOfficeId || urlOfficeId === currentUser.uid) &&
        candidateId === currentUser.uid
      ) {
        try {
          const existingOffice = await fetchExistingWorkspaceOffice(currentUser.uid);
          if (!existingOffice) {
            // First-time user: never auto-create, show SetupView like Hotel_System
            setOffice(null);
            setPublicShowcaseData(null);
            setActiveOfficeId(currentUser.uid);
            setViewMode('setup');
            return;
          }

          saveActiveOfficeId(currentUser.uid);
          setActiveOfficeId(currentUser.uid);
          const [privCfg, pub] = await Promise.all([
            fetchPrivateConfig(currentUser.uid),
            fetchPublicShowcase(currentUser.uid).catch(() => null),
          ]);
          const licCheck = checkLicenseEffective(pub || { isSetup: true }, privCfg);
          setOffice(existingOffice);
          setLicenseVerification(licCheck);

          if (pub) {
            const syncedPub = licCheck.expired
              ? await syncOfficePublicLicenseIfOwner(currentUser.uid, currentUser.uid, pub, licCheck)
              : pub;
            setPublicShowcaseData(syncedPub);
          } else {
            const vList = await fetchVehicles(currentUser.uid);
            setVehicles(vList);
            const builtPub = buildPublicStateFromOffice(currentUser.uid, existingOffice, vList, licCheck);
            setPublicShowcaseData(builtPub);
            void syncPublicShowcase(currentUser.uid, existingOffice, vList)
              .then(() =>
                licCheck.expired
                  ? syncOfficePublicLicenseIfOwner(currentUser.uid, currentUser.uid, builtPub, licCheck)
                  : builtPub
              )
              .catch(() => {});
          }

          if (!licCheck.valid) {
            setViewMode('expired');
          } else {
            setViewMode((prev) => (prev === 'app' ? 'app' : 'public'));
          }
          return;
        } catch (err) {
          if (isOfflineNetworkError(err) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
            setIsServerOnline(false);
            const cached = await loadWorkspaceSnapshot(currentUser.uid);
            if (cached) {
              saveActiveOfficeId(currentUser.uid);
              setActiveOfficeId(currentUser.uid);
              const { licCheck } = applySnapshotToState(currentUser.uid, cached.data);
              if (!licCheck.valid) {
                setViewMode('expired');
              } else {
                setViewMode((prev) => (prev === 'app' ? 'app' : 'public'));
              }
              return;
            }
          }
          console.error(err);
        }
      }

      // Case B: Public visitor or different signed-in Google user viewing ?office=<uid>
      setActiveOfficeId(candidateId);
      try {
        const pub = await fetchPublicShowcase(candidateId);
        if (pub) {
          saveActiveOfficeId(candidateId);
          setPublicShowcaseData(pub);
          const pubLic = checkLicenseEffective(pub, null);
          if (!pubLic.valid) {
            setLicenseVerification(pubLic);
            setViewMode('expired');
          } else {
            setLicenseVerification(pubLic);
            setViewMode('public');
          }
          return;
        }
      } catch {
        // ignore and check fallback
      }

      // If showcase wasn't found: if Google user is signed in & verified, redirect to their own office or Setup
      if (currentUser && currentUser.emailVerified) {
        const ownOffice = await fetchExistingWorkspaceOffice(currentUser.uid).catch(() => null);
        if (!ownOffice) {
          setActiveOfficeId(currentUser.uid);
          setViewMode('setup');
          return;
        }
        saveActiveOfficeId(currentUser.uid);
        setActiveOfficeId(currentUser.uid);
        const [privCfg, vList] = await Promise.all([
          fetchPrivateConfig(currentUser.uid),
          fetchVehicles(currentUser.uid),
        ]);
        const licCheck = checkLicenseEffective({ isSetup: true }, privCfg);
        setOffice(ownOffice);
        setVehicles(vList);
        setLicenseVerification(licCheck);
        const builtPub = buildPublicStateFromOffice(currentUser.uid, ownOffice, vList, licCheck);
        setPublicShowcaseData(builtPub);
        void syncPublicShowcase(currentUser.uid, ownOffice, vList)
          .then(() =>
            licCheck.expired
              ? syncOfficePublicLicenseIfOwner(currentUser.uid, currentUser.uid, builtPub, licCheck)
              : builtPub
          )
          .catch(() => {});
        setViewMode(licCheck.valid ? 'public' : 'expired');
        return;
      }

      // Invalid/stale saved office & not signed in
      clearSavedActiveOfficeId();
      setActiveOfficeId('');
      setPublicShowcaseData(null);
      setViewMode('welcome');
    },
    []
  );

  const lastBootKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!authReady) return;
    const key = `${user?.uid || 'anon'}|${user?.emailVerified ? '1' : '0'}`;
    if (lastBootKeyRef.current === key) return;
    lastBootKeyRef.current = key;
    void bootstrapWorkspace(user);
  }, [authReady, user, bootstrapWorkspace]);

  const persistCurrentSnapshot = useCallback(
    (uid: string, overrides: Partial<WorkspaceSnapshotData>) => {
      if (!office) return;
      void saveWorkspaceSnapshot(uid, {
        office,
        vehicles,
        contracts,
        bookings,
        insuranceRecords,
        customers,
        fines,
        payments,
        expenses,
        employees,
        hrEntries,
        vouchers,
        auditLogs,
        privateConfig: privateConfigRef.current,
        publicShowcase: publicShowcaseData,
        ...overrides,
      });
    },
    [
      office,
      vehicles,
      contracts,
      bookings,
      insuranceRecords,
      customers,
      fines,
      payments,
      expenses,
      employees,
      hrEntries,
      vouchers,
      auditLogs,
      publicShowcaseData,
    ]
  );

  const handleOfflineContractSaved = useCallback(
    (
      contract: Contract,
      opts?: {
        isEdit?: boolean;
        isReturn?: boolean;
        nextVehicleStatus?: Vehicle['status'];
        customerToAdd?: Customer;
      }
    ) => {
      if (!user) return;
      const nextContracts = opts?.isEdit || opts?.isReturn
        ? contracts.map((c) => (c.id === contract.id ? contract : c))
        : [contract, ...contracts];
      setContracts(nextContracts);

      const nextVehicles = vehicles.map((v) => {
        if (v.id !== contract.vehicleId) return v;
        if (opts?.isReturn) {
          return {
            ...v,
            status: opts.nextVehicleStatus || 'available',
            activeContractId: '',
            currentKm: contract.kmIn || v.currentKm,
            currentFuel: contract.fuelIn || v.currentFuel,
          };
        }
        if (!opts?.isEdit) {
          return {
            ...v,
            status: 'rented' as const,
            activeContractId: contract.id,
          };
        }
        return v;
      });
      setVehicles(nextVehicles);

      const nextCustomers = opts?.customerToAdd
        ? [opts.customerToAdd, ...customers]
        : customers;
      if (opts?.customerToAdd) setCustomers(nextCustomers);

      persistCurrentSnapshot(user.uid, {
        contracts: nextContracts,
        vehicles: nextVehicles,
        customers: nextCustomers,
      });
    },
    [user, contracts, vehicles, customers, persistCurrentSnapshot]
  );

  const handleOfflineExpenseSaved = useCallback(
    (expense: Expense, isUpdate: boolean) => {
      if (!user) return;
      const nextExpenses = isUpdate
        ? expenses.map((ex) => (ex.id === expense.id ? expense : ex))
        : [expense, ...expenses];
      setExpenses(nextExpenses);
      persistCurrentSnapshot(user.uid, { expenses: nextExpenses });
    },
    [user, expenses, persistCurrentSnapshot]
  );

  const triggerOutboxSync = useCallback(
    async (showManualFeedback = false) => {
      if (!user || !user.emailVerified) return;
      setIsSyncingOutbox(true);
      try {
        const reachable = await probeServerReachability();
        setIsServerOnline(reachable);
        if (!reachable) {
          if (showManualFeedback) {
            notify(
              pickText(langRef.current, {
                ar: 'لا يوجد اتصال فعلي بالخادم حالياً — سيتم الإرسال تلقائياً عند عودة الشبكة.',
                ku: 'نها گرێدانا راستەقينە ب سێرڤەرى نينە — دەمێ تۆڕ ڤەگەڕيت دێ ب خۆكارى هێتە هنارتن.',
                en: 'No server connection right now — changes will sync automatically once online.',
              }),
              'error'
            );
          }
          return;
        }

        const report = await runOutboxSync(user.uid);
        setIsServerOnline(report.reachable);
        if (report.syncedCount > 0) {
          setLastSyncedAt(Date.now());
          await loadFullWorkspaceData(user.uid).catch(() => {});
          notify(
            pickText(langRef.current, {
              ar: `تمت مزامنة ${report.syncedCount} عملية محلية بنجاح.`,
              ku: `${report.syncedCount} كردارێن ناڤخۆيى ب سەركەفتيانە هاتنە هەڤدەمكرن.`,
              en: `Synced ${report.syncedCount} offline operation(s) successfully.`,
            })
          );
        } else if (showManualFeedback && report.conflictCount === 0 && report.failedCount === 0) {
          await loadFullWorkspaceData(user.uid).catch(() => {});
          setLastSyncedAt(Date.now());
          notify(
            pickText(langRef.current, {
              ar: 'جميع البيانات متزامنة مع الخادم.',
              ku: 'هەمى داتا دگەل سێرڤەرى هەڤدەمن.',
              en: 'All data is up to date with the server.',
            })
          );
        }

        if (report.conflictCount > 0) {
          notify(
            pickText(langRef.current, {
              ar: `تنبيه: تم اكتشاف ${report.conflictCount} تعارض أثناء المزامنة. افتح أيقونة المزامنة لمراجعتها (تم الاحتفاظ بكلا السجلين).`,
              ku: `ئاگەهدارى: ${report.conflictCount} دژيەكى هاتنە ديتن. ئايكۆنا هەڤدەمكرنێ ڤەكە بۆ پێداچوونێ.`,
              en: `Warning: ${report.conflictCount} sync conflict(s) detected. Open the sync icon to review (both records kept).`,
            }),
            'error'
          );
        }
      } finally {
        setIsSyncingOutbox(false);
      }
    },
    [user, loadFullWorkspaceData, notify]
  );

  // Track pending outbox count for gentle retry scheduling
  useEffect(() => {
    if (!user || viewMode !== 'app') {
      setHasPendingOps(false);
      return;
    }
    let active = true;
    const refreshPending = async () => {
      const s = await getOutboxSyncSummary(user.uid);
      if (active) setHasPendingOps(s.pending > 0);
    };
    void refreshPending();
    const unsub = subscribeOfflineState(() => {
      void refreshPending();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [user, viewMode]);

  // Auto-sync triggers: on authenticated mount, network online/offline, tab visibility, and gentle retry ONLY when pending ops exist
  useEffect(() => {
    if (!user || !user.emailVerified || viewMode !== 'app') return;

    void triggerOutboxSync(false);

    const handleOnline = () => {
      void triggerOutboxSync(false);
    };
    const handleOffline = () => {
      setIsServerOnline(false);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void triggerOutboxSync(false);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, viewMode, triggerOutboxSync]);

  useEffect(() => {
    if (!user || !user.emailVerified || viewMode !== 'app' || !hasPendingOps) return;
    const timer = window.setInterval(() => {
      void triggerOutboxSync(false);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user, viewMode, hasPendingOps, triggerOutboxSync]);

  const handleRefreshCurrent = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    try {
      const res = await loadFullWorkspaceData(user.uid);
      if (res && !res.licCheck.valid) {
        setSessionActor(null);
        setViewMode('expired');
      }
    } catch (err) {
      console.error(err);
      notify(
        pickText(lang, {
          ar: 'تعذر تحديث بيانات المكتب، يرجى المحاولة مرة أخرى',
          ku: 'نەهاتنە نووكرن، هيڤيە دووبارە هەول بدە',
          en: 'Could not refresh office data, please try again',
        }),
        'error'
      );
    }
  }, [user, loadFullWorkspaceData, notify, lang]);

  const handleRefreshAuditLogs = useCallback(async () => {
    if (!user) return;
    const logs = await fetchAuditLogs(user.uid);
    setAuditLogs(logs);
  }, [user]);

  const handleRecordAudit = useCallback(
    async (category: AuditLogCategory, action: string, target: string, details: string) => {
      if (!user || !sessionActor) return;
      const saved = await recordAuditLog(user.uid, sessionActor, {
        action,
        category,
        target,
        details,
      });
      if (saved) {
        setAuditLogs((prev) => [saved, ...prev]);
      }
    },
    [user, sessionActor]
  );

  const handleGoogleSignIn = async (forceSelectAccount = false) => {
    setSigningIn(true);
    try {
      googleProvider.setCustomParameters(forceSelectAccount ? { prompt: 'select_account' } : {});
      const cred = await signInWithPopup(auth, googleProvider);
      if (viewMode === 'login' && activeOfficeId && cred.user.uid === activeOfficeId && cred.user.emailVerified) {
        const summary = await loadAuthSummaryForLogin(cred.user.uid);
        if (!summary.exists) {
          setViewMode('setup');
        } else if (!summary.licCheck.valid) {
          setViewMode('expired');
        }
      } else if (viewMode === 'welcome' || viewMode === 'setup') {
        await bootstrapWorkspace(cred.user, cred.user.uid);
      }
    } catch {
      notify(
        pickText(lang, {
          ar: 'لم يتم إتمام تسجيل الدخول بحساب Google',
          ku: 'چوونا ژوور ب هەژمارا Google تەمام نەبوو',
          en: 'Google sign-in was not completed',
        }),
        'error'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoToMyOffice = async () => {
    if (!user) return;
    setSessionActor(null);
    setOffice(null);
    saveActiveOfficeId(user.uid);
    setActiveOfficeId(user.uid);
    await bootstrapWorkspace(user, user.uid);
  };

  const handleFullGoogleSignOut = async () => {
    await signOut(auth);
    resetActiveOfficeSelection();
    setSessionActor(null);
    setOffice(null);
    setVehicles([]);
    setContracts([]);
    setBookings([]);
    setInsuranceRecords([]);
    setCustomers([]);
    setFines([]);
    setPayments([]);
    setExpenses([]);
    setEmployees([]);
    setHrEntries([]);
    setVouchers([]);
    setAuditLogs([]);
    setPublicShowcaseData(null);
    setActiveOfficeId('');
    setLicenseVerification(null);
    setViewMode('welcome');
  };

  // Logging out of staff/admin session returns cleanly to Visitor Board (PublicShowcaseView)
  const handleLogoutSession = () => {
    setSessionActor(null);
    setActiveSection('dashboard');
    setMobileNavOpen(false);
    setDetailVehicleId(null);
    setSwapModalOpen(false);
    setTransferBookingOpen(false);
    setVoucherModalOpen(false);
    setPinModalOpen(false);
    setViewMode('public');
  };

  const handleEnterLoginScreen = async () => {
    const targetId = activeOfficeId || user?.uid || '';
    if (!targetId) {
      setViewMode('welcome');
      return;
    }
    setActiveOfficeId(targetId);
    setViewMode('login');
    if (user && user.emailVerified && user.uid === targetId) {
      try {
        const res = await loadAuthSummaryForLogin(targetId);
        if (!res.exists) {
          setViewMode('setup');
        } else if (!res.licCheck.valid) {
          setViewMode('expired');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAuthenticatedFromLogin = async (
    nextActor: SessionActor,
    updatedPinHash?: string
  ) => {
    if (!user || !user.emailVerified) return;
    if (updatedPinHash !== undefined) {
      setAdminPinHash(updatedPinHash);
      setHasAdminPin(Boolean(updatedPinHash));
    }
    setSessionActor(nextActor);
    setActiveSection('dashboard');
    setViewMode('app');
    try {
      const res = await loadFullWorkspaceData(user.uid, office || undefined);
      if (res && !res.licCheck.valid) {
        setSessionActor(null);
        setViewMode('expired');
      }
    } catch (err) {
      console.error(err);
      notify(
        pickText(lang, {
          ar: 'تعذر تحميل بعض بيانات المكتب، يرجى التحديث',
          ku: 'هندەک زانياريێن نڤێسینگەهێ نەهاتنە باركرن، هيڤيە نوو بكە',
          en: 'Could not load some office data, please refresh',
        }),
        'error'
      );
    }
  };

  const handleSetupCompleted = async (createdOffice: OfficeSettings) => {
    if (!user) return;
    setOffice(createdOffice);
    setActiveOfficeId(user.uid);
    saveActiveOfficeId(user.uid);
    const trialDate = getIsoDateDaysFromNow(INITIAL_TRIAL_DAYS);
    const lic = checkLicenseEffective(
      { isSetup: true, isExpired: false, isActivated: true, expiryMessage: '' },
      { exists: true, licenseActive: true, licenseExpiryDate: trialDate }
    );
    setLicenseVerification(lic);
    setPublicShowcaseData(buildPublicStateFromOffice(user.uid, createdOffice, [], lic));
    setSessionActor({
      role: 'ADMIN',
      name: createdOffice.managerName || t.loginAdminOption,
    });
    setActiveSection('dashboard');
    setViewMode('app');
    void loadFullWorkspaceData(user.uid, createdOffice).catch(() => {});
  };

  // Enforce role boundary: employees can NEVER open finance or settings
  useEffect(() => {
    if (sessionActor && sessionActor.role !== 'ADMIN') {
      if (activeSection === 'finance' || activeSection === 'settings') {
        setActiveSection('dashboard');
      }
    }
  }, [sessionActor, activeSection]);

  const selectedDetailVehicle = useMemo(
    () => (detailVehicleId ? vehicles.find((v) => v.id === detailVehicleId) || null : null),
    [vehicles, detailVehicleId]
  );

  const isAdmin = sessionActor?.role === 'ADMIN';

  const navTabs: {
    id: DashboardSectionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    group: 'ops' | 'fleet' | 'admin';
    badge?: number;
  }[] = useMemo(() => {
    const allTabs: {
      id: DashboardSectionKey;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      group: 'ops' | 'fleet' | 'admin';
      badge?: number;
    }[] = [
      { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard, group: 'ops' },
      {
        id: 'contracts',
        label: t.navContracts,
        icon: FileText,
        group: 'ops',
        badge: contracts.filter((c) => c.status === 'active').length,
      },
      {
        id: 'bookings',
        label: t.navBookings,
        icon: CalendarClock,
        group: 'ops',
        badge: bookings.filter(
          (b) => b.status === 'active' || b.status === 'pending' || b.status === 'confirmed'
        ).length,
      },
      { id: 'warehouse', label: t.navFleet, icon: CarFront, group: 'fleet', badge: vehicles.length },
      {
        id: 'fines',
        label: t.navFines,
        icon: Siren,
        group: 'fleet',
        badge: fines.filter((f) => f.status === 'pending').length,
      },
      {
        id: 'insurance',
        label: t.navInsurance,
        icon: ShieldCheck,
        group: 'fleet',
        badge: insuranceRecords.filter((r) => r.status === 'pending').length,
      },
      { id: 'customers', label: t.navCustomers, icon: Users, group: 'fleet', badge: customers.length },
      { id: 'finance', label: t.navFinance, icon: Wallet, group: 'admin' },
      { id: 'settings', label: t.navSettings, icon: Settings, group: 'admin' },
    ];
    return isAdmin
      ? allTabs
      : allTabs.filter((item) => item.id !== 'finance' && item.id !== 'settings');
  }, [t, vehicles.length, contracts, bookings, insuranceRecords, customers.length, fines, isAdmin]);

  const navGroups = useMemo(
    () =>
      [
        {
          key: 'ops' as const,
          title: lang === 'en' ? 'Operations' : lang === 'ku' ? 'ئۆپەراسیۆن' : 'العمليات',
          items: navTabs.filter((n) => n.group === 'ops'),
        },
        {
          key: 'fleet' as const,
          title: lang === 'en' ? 'Fleet' : lang === 'ku' ? 'تورمبێل' : 'الأسطول',
          items: navTabs.filter((n) => n.group === 'fleet'),
        },
        {
          key: 'admin' as const,
          title: lang === 'en' ? 'Admin' : lang === 'ku' ? 'رێڤەبەرى' : 'الإدارة',
          items: navTabs.filter((n) => n.group === 'admin'),
        },
      ].filter((g) => g.items.length > 0),
    [lang, navTabs]
  );

  const displayOfficeName = useMemo(() => {
    const src = office || publicShowcaseData;
    if (!src) return t.appName;
    if (lang === 'ku') return src.officeNameKu || src.officeNameAr || t.appName;
    if (lang === 'en') return src.officeNameEn || src.officeNameAr || t.appName;
    return src.officeNameAr || t.appName;
  }, [office, publicShowcaseData, lang, t.appName]);

  const activeTabLabel = useMemo(
    () => navTabs.find((n) => n.id === activeSection)?.label || displayOfficeName || t.appName,
    [navTabs, activeSection, displayOfficeName, t.appName]
  );

  const resolvedDevTargetUid = office?.ownerId || activeOfficeId || user?.uid || '';

  const renderToast = () =>
    toast ? (
      <div
        className={`no-print fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-5 sm:end-5 z-[120] px-4 py-3 rounded-xl shadow-xl border backdrop-blur-md text-xs font-bold flex items-center gap-2 max-w-[calc(100vw-1.5rem)] sm:max-w-md ${
          toast.type === 'error'
            ? 'bg-rose-950/90 text-rose-100 border-rose-700/80'
            : 'bg-slate-900/90 text-white border-slate-700/80'
        }`}
      >
        {toast.type === 'error' ? (
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        <span className="break-words">{toast.msg}</span>
      </div>
    ) : null;

  const viewFallback = (
    <div className="card-custom p-8 sm:p-12 text-center text-sm font-semibold text-[var(--theme-text-muted)]">
      {pickText(lang, {
        ar: 'جاري التحميل...',
        ku: 'باركرن...',
        en: 'Loading...',
      })}
    </div>
  );

  const renderDevModal = () =>
    devModalOpen ? (
      <Suspense fallback={null}>
        <DeveloperLicenseModal
          open={devModalOpen}
          lang={lang}
          user={user}
          targetUid={resolvedDevTargetUid}
          office={office}
          publicState={publicShowcaseData}
          busyAuth={signingIn}
          onGoogleSignIn={() => void handleGoogleSignIn(false)}
          onSwitchDeveloperAccount={() => void handleGoogleSignIn(true)}
          onUpdated={(payload) => {
            if (!resolvedDevTargetUid || payload.targetUid === resolvedDevTargetUid) {
              const res = checkLicenseEffective(
                {
                  isSetup: true,
                  isExpired: payload.isExpired,
                  isActivated: !payload.isExpired,
                  expiryMessage: payload.expiryMessage,
                },
                {
                  exists: true,
                  licenseActive: payload.isActive,
                  licenseExpiryDate: payload.expiryDate,
                }
              );
              setLicenseVerification(res);
              setPublicShowcaseData((prev) =>
                prev
                  ? {
                      ...prev,
                      isSetup: true,
                      isExpired: payload.isExpired,
                      isActivated: !payload.isExpired,
                      expiryMessage: payload.expiryMessage,
                    }
                  : prev
              );
              if (res.valid && viewMode === 'expired') {
                setViewMode('public');
              } else if (!res.valid) {
                setSessionActor(null);
                setViewMode('expired');
              }
            }
          }}
          onNotify={notify}
          onClose={() => setDevModalOpen(false)}
        />
      </Suspense>
    ) : null;

  // ==================== Non-App Views ====================
  if (viewMode === 'loading' || !authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" dir={dir}>
        <div className="card-custom p-8 text-center space-y-3 max-w-sm w-full">
          <img
            src={SYSTEM_ICON_URL}
            alt="RTM"
            className="w-16 h-16 rounded-2xl mx-auto object-cover"
          />
          <div className="text-sm font-bold text-[var(--theme-text-muted)]">
            {pickText(lang, {
              ar: 'جاري التحميل...',
              ku: 'باركرن...',
              en: 'Loading...',
            })}
          </div>
        </div>
        {renderDevModal()}
        {renderToast()}
      </div>
    );
  }

  if (viewMode === 'expired') {
    const expiredUid = office?.ownerId || activeOfficeId || user?.uid || '';
    const isOwnerSignedIn = Boolean(user && user.emailVerified && user.uid === expiredUid);
    return (
      <>
        <Suspense fallback={viewFallback}>
          <LicenseGateView
            uid={expiredUid}
            userEmail={user?.email}
            isOwnerSignedIn={isOwnerSignedIn}
            office={office}
            publicState={publicShowcaseData}
            verification={
              licenseVerification || {
                valid: false,
                expired: true,
                active: false,
                status: 'revoked',
                daysRemaining: 0,
                expiresAt: '',
              }
            }
            isDeveloperMode={isDeveloperMode}
            lang={lang}
            theme={theme}
            onChangeLang={setLang}
            onChangeTheme={setTheme}
            onOpenDeveloperModal={() => setDevModalOpen(true)}
            onGoogleSignIn={() => void handleGoogleSignIn(true)}
            onActivated={() => {}}
            onSignOut={() => void handleFullGoogleSignOut()}
            onNotify={notify}
          />
        </Suspense>
        {renderDevModal()}
        {renderToast()}
      </>
    );
  }

  if (viewMode !== 'app') {
    return (
      <div className="min-h-screen flex flex-col" dir={dir}>
        <header className="banner no-print">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img
                src={publicShowcaseData?.logoUrl || office?.logoUrl || SYSTEM_ICON_URL}
                alt={displayOfficeName}
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl shrink-0 ${
                  publicShowcaseData?.logoUrl || office?.logoUrl
                    ? 'object-contain bg-white p-0.5 border border-white/25'
                    : 'object-cover'
                }`}
              />
              <div className="min-w-0">
                <h1 className="font-display font-extrabold text-sm sm:text-lg truncate">
                  {displayOfficeName}
                </h1>
                <p className="text-[11px] text-white/80 truncate">
                  {publicShowcaseData?.city || t.appName}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
              {isDeveloperMode && (
                <button
                  type="button"
                  onClick={() => setDevModalOpen(true)}
                  className="btn-grad-admin px-3 py-1.5 text-xs font-extrabold whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">
                    {pickText(lang, {
                      ar: 'ترخيص المطور',
                      ku: 'مۆڵەتا گەشەپێدەرى',
                      en: 'Developer License',
                    })}
                  </span>
                </button>
              )}
              <PWAInstallButton lang={lang} variant="banner" />
              <LanguageSwitcherButton lang={lang} onChange={setLang} />
              {viewMode !== 'public' && (
                <ThemeSwitcherButton theme={theme} lang={lang} onChange={setTheme} />
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full">
          {viewMode === 'welcome' && (
            <div className="max-w-md mx-auto px-4 pt-10 pb-8">
              <div className="card-custom p-7 text-center space-y-5 shadow-xl">
                <img
                  src={SYSTEM_ICON_URL}
                  alt={t.appName}
                  className="w-20 h-20 rounded-2xl mx-auto object-cover shadow-md"
                />
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-extrabold">{t.welcomeTitle}</h2>
                  <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] leading-relaxed">
                    {t.welcomeDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleSignIn(false)}
                  className="btn-grad-primary w-full py-3 px-5 text-sm font-extrabold min-h-[46px] disabled:opacity-60"
                >
                  {signingIn ? t.welcomeSigningIn : t.welcomeGoogleBtn}
                </button>
              </div>
            </div>
          )}

          {viewMode === 'setup' && user && (
            <Suspense fallback={viewFallback}>
              <SetupView
                uid={user.uid}
                userEmail={user.email}
                userDisplayName={user.displayName}
                lang={lang}
                busyAuth={signingIn}
                onSwitchGoogle={() => void handleGoogleSignIn(true)}
                onCompleted={(created) => void handleSetupCompleted(created)}
                onNotify={notify}
              />
            </Suspense>
          )}

          {viewMode === 'public' && publicShowcaseData && (
            <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
              <PublicShowcaseView
                publicState={publicShowcaseData}
                lang={lang}
                onGoToLogin={() => void handleEnterLoginScreen()}
              />
            </div>
          )}

          {viewMode === 'login' && (
            <Suspense fallback={viewFallback}>
              <StaffLoginView
                user={user}
                activeOfficeId={activeOfficeId}
                officeName={office?.officeNameAr || publicShowcaseData?.officeNameAr}
                managerName={office?.managerName}
                employees={employees}
                hasAdminPin={hasAdminPin}
                adminPinHash={adminPinHash}
                loadingAuthData={loadingLoginData}
                busyGoogle={signingIn}
                lang={lang}
                onGoogleSignIn={() => void handleGoogleSignIn(false)}
                onSwitchGoogle={() => void handleGoogleSignIn(true)}
                onGoToMyOffice={() => void handleGoToMyOffice()}
                onBackToPublic={() =>
                  setViewMode(publicShowcaseData ? 'public' : user ? 'setup' : 'welcome')
                }
                onAuthenticated={(nextActor, nextHash) =>
                  void handleAuthenticatedFromLogin(nextActor, nextHash)
                }
                onNotify={notify}
              />
            </Suspense>
          )}
        </main>

        <SystemFooter officeName={displayOfficeName} />
        {renderDevModal()}
        {renderToast()}
      </div>
    );
  }

  // ==================== Authenticated App Shell (Executive Sidebar + Slim Topbar) ====================
  if (!user || !sessionActor) {
    return null;
  }

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full justify-between p-3 gap-4 select-none">
        <div className="space-y-4">
          <div
            className={`flex items-center ${
              isCompact ? 'justify-center' : 'justify-between'
            } gap-2.5 pb-3 border-b border-white/15`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={office?.logoUrl || SYSTEM_ICON_URL}
                alt={displayOfficeName}
                className={`w-10 h-10 rounded-xl shrink-0 shadow-sm ${
                  office?.logoUrl
                    ? 'object-contain bg-white p-0.5 border border-white/25'
                    : 'object-cover'
                }`}
              />
              {!isCompact && (
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm text-white truncate">
                    {displayOfficeName}
                  </div>
                  <div className="text-[11px] text-white/75 truncate">{sessionActor.name}</div>
                </div>
              )}
            </div>
            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="hidden lg:inline-flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/85 hover:text-white transition-colors"
                title={
                  isCompact
                    ? pickText(lang, { ar: 'توسيع القائمة', ku: 'فراوانكرنا ليستێ', en: 'Expand Menu' })
                    : pickText(lang, { ar: 'طي القائمة', ku: 'گرتنا ليستێ', en: 'Collapse Menu' })
                }
              >
                {isCompact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            )}
          </div>

          <nav className="space-y-4 overflow-y-auto max-h-[calc(100vh-260px)] pe-0.5">
            {navGroups.map((group) => (
              <div key={group.key} className="space-y-1">
                {!isCompact && (
                  <div className="px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                    {group.title}
                  </div>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveSection(item.id);
                          if (isMobileDrawer) setMobileNavOpen(false);
                        }}
                        title={isCompact ? item.label : undefined}
                        className={`w-full flex items-center ${
                          isCompact ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                        } rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-900 shadow-md'
                            : 'text-white/85 hover:bg-white/12 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </span>
                        {!isCompact && item.badge !== undefined && item.badge > 0 && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono-num font-extrabold ${
                              active ? 'bg-slate-900 text-white' : 'bg-white/15 text-white'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-white/15">
          <button
            type="button"
            onClick={handleLogoutSession}
            title={t.publicShowcaseBtn}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-2 py-2' : 'gap-2.5 px-3 py-2'
            } rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors whitespace-nowrap`}
          >
            <Eye className="w-4 h-4 shrink-0" />
            {!isCompact && <span className="truncate">{t.publicShowcaseBtn}</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setPinModalOpen(true);
              if (isMobileDrawer) setMobileNavOpen(false);
            }}
            title={pickText(lang, {
              ar: 'تبديل الحساب / قفل الإدارة',
              ku: 'گوهۆڕينا هەژمارێ / قفڵا رێڤەبەرى',
              en: 'Switch Account / Admin Lock',
            })}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-2 py-2' : 'justify-between px-3 py-2'
            } rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors whitespace-nowrap`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <KeyRound className="w-4 h-4 shrink-0" />
              {!isCompact && <span className="truncate">{sessionActor.name}</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogoutSession}
            title={t.logoutBtn}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-2 py-2' : 'gap-2.5 px-3 py-2'
            } rounded-xl bg-rose-500/75 hover:bg-rose-500 text-white text-xs font-bold transition-colors whitespace-nowrap`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCompact && <span>{t.logoutBtn}</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex" dir={dir}>
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-screen app-sidebar transition-[width] duration-200 z-30 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden bg-slate-950/65 backdrop-blur-md flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[272px] max-w-[85vw] h-full app-sidebar flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print app-topbar sticky top-0 z-20 min-h-16 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] text-[var(--theme-text-main)] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm sm:text-base truncate">
                {activeTabLabel}
              </div>
              <TopbarClock lang={lang} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isDeveloperMode && (
              <button
                type="button"
                onClick={() => setDevModalOpen(true)}
                className="btn-grad-admin px-2.5 sm:px-3 py-2 text-xs font-extrabold whitespace-nowrap"
                title={pickText(lang, {
                  ar: 'نافذة تفعيل وترخيص المطور',
                  ku: 'پەنجەرەيا چالاككرن و مۆڵەتا گەشەپێدەرى',
                  en: 'Developer Activation & License',
                })}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">
                  {pickText(lang, {
                    ar: 'ترخيص المطور',
                    ku: 'مۆڵەتا گەشەپێدەرى',
                    en: 'Developer License',
                  })}
                </span>
              </button>
            )}
            <SyncStatusIndicator
              uid={user.uid}
              lang={lang}
              isServerOnline={isServerOnline}
              isSyncing={isSyncingOutbox}
              lastSyncedAt={lastSyncedAt}
              onTriggerSync={() => triggerOutboxSync(true)}
            />
            <PWAInstallButton lang={lang} variant="surface" />
            <LanguageSwitcherButton lang={lang} onChange={setLang} variant="surface" />
            <ThemeSwitcherButton theme={theme} lang={lang} onChange={setTheme} variant="surface" />

            <button
              type="button"
              onClick={() => void handleRefreshCurrent()}
              disabled={loadingData}
              className="p-2 rounded-xl bg-[var(--theme-surface-light)] hover:bg-[var(--theme-surface-tint)] border border-[var(--theme-border-soft)] text-[var(--theme-text-main)] transition-colors shrink-0"
              title={t.refreshBtn}
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setPrefillBooking(null);
                setPrefillVehicleId(null);
                setActiveSection('contracts');
              }}
              className="btn-grad-success px-2.5 sm:px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.newContractBtn}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-5 overflow-x-clip">
          {!office ? (
            viewFallback
          ) : (
            <Suspense fallback={viewFallback}>
              {activeSection === 'dashboard' && (
                <DashboardView
                  office={office}
                  vehicles={vehicles}
                  contracts={contracts}
                  bookings={bookings}
                  fines={fines}
                  actorRole={sessionActor.role}
                  lang={lang}
                  undoLabel={undoEntry?.label || null}
                  onUndo={() => {
                    if (!undoEntry) return;
                    const fn = undoEntry.run;
                    setUndoEntry(null);
                    void fn();
                  }}
                  onNavigate={(sec) => {
                    if (!isAdmin && (sec === 'finance' || sec === 'settings')) return;
                    setActiveSection(sec);
                  }}
                  onNewContract={() => {
                    setPrefillBooking(null);
                    setPrefillVehicleId(null);
                    setActiveSection('contracts');
                  }}
                  onSelectVehicle={(v) => setDetailVehicleId(v.id)}
                  onReturnContract={(contract) => {
                    setReturnContractId(contract.id);
                    setActiveSection('contracts');
                  }}
                  onOpenTransferContract={() => {
                    setSwapInitialContract(null);
                    setSwapModalOpen(true);
                  }}
                  onOpenTransferBooking={() => setTransferBookingOpen(true)}
                  onOpenVouchers={() => setVoucherModalOpen(true)}
                  onOpenShowcase={handleLogoutSession}
                />
              )}

              {activeSection === 'warehouse' && (
                <WarehouseView
                  uid={user.uid}
                  office={office}
                  vehicles={vehicles}
                  lang={lang}
                  onRefresh={handleRefreshCurrent}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'contracts' && (
                <ContractsView
                  uid={user.uid}
                  settings={office}
                  vehicles={vehicles}
                  contracts={contracts}
                  bookings={bookings}
                  insuranceRecords={insuranceRecords}
                  customers={customers}
                  actor={sessionActor}
                  lang={lang}
                  prefillBooking={prefillBooking}
                  prefillVehicleId={prefillVehicleId}
                  initialReturnContractId={returnContractId}
                  initialPrintContract={printContractAfterSwap}
                  onClearPrefill={() => setPrefillBooking(null)}
                  onClearPrefillVehicle={() => setPrefillVehicleId(null)}
                  onClearReturnContract={() => setReturnContractId(null)}
                  onClearPrintContract={() => setPrintContractAfterSwap(null)}
                  onRefresh={handleRefreshCurrent}
                  onOfflineContractSaved={handleOfflineContractSaved}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'bookings' && (
                <BookingsView
                  uid={user.uid}
                  settings={office}
                  vehicles={vehicles}
                  contracts={contracts}
                  bookings={bookings}
                  lang={lang}
                  onConvertToContract={(booking) => {
                    setPrefillBooking(booking);
                    setActiveSection('contracts');
                  }}
                  onRefresh={handleRefreshCurrent}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'insurance' && (
                <InsuranceView
                  uid={user.uid}
                  settings={office}
                  vehicles={vehicles}
                  records={insuranceRecords}
                  contracts={contracts}
                  actor={sessionActor}
                  lang={lang}
                  onRefresh={handleRefreshCurrent}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'customers' && (
                <CustomersView
                  uid={user.uid}
                  office={office}
                  customers={customers}
                  contracts={contracts}
                  actorRole={sessionActor.role}
                  lang={lang}
                  onRefresh={handleRefreshCurrent}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'fines' && (
                <FinesView
                  uid={user.uid}
                  office={office}
                  vehicles={vehicles}
                  contracts={contracts}
                  insuranceRecords={insuranceRecords}
                  fines={fines}
                  actor={sessionActor}
                  lang={lang}
                  initialVehicleId={finesInitialVehicleId}
                  onRefresh={handleRefreshCurrent}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'finance' && isAdmin && (
                <FinanceView
                  uid={user.uid}
                  office={office}
                  vehicles={vehicles}
                  contracts={contracts}
                  bookings={bookings}
                  payments={payments}
                  expenses={expenses}
                  fines={fines}
                  employees={employees}
                  hrEntries={hrEntries}
                  vouchers={vouchers}
                  auditLogs={auditLogs}
                  actor={sessionActor}
                  hasAdminPin={hasAdminPin}
                  lang={lang}
                  onRequestAdminUnlock={() => setPinModalOpen(true)}
                  onRefresh={handleRefreshCurrent}
                  onOfflineExpenseSaved={handleOfflineExpenseSaved}
                  onRefreshAuditLogs={handleRefreshAuditLogs}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                />
              )}

              {activeSection === 'settings' && isAdmin && (
                <AdminConsole
                  uid={user.uid}
                  userEmail={user.email}
                  office={office}
                  vehicles={vehicles}
                  employees={employees}
                  hrEntries={hrEntries}
                  actor={sessionActor}
                  hasAdminPin={hasAdminPin}
                  adminPinHash={adminPinHash}
                  lang={lang}
                  isDeveloperMode={isDeveloperMode}
                  licenseVerification={licenseVerification}
                  onOpenDeveloperLicense={() => setDevModalOpen(true)}
                  onRequestAdminUnlock={() => setPinModalOpen(true)}
                  onAdminPinUpdated={(newHash) => {
                    setAdminPinHash(newHash);
                    setHasAdminPin(Boolean(newHash));
                  }}
                  onBackToDashboard={() => setActiveSection('dashboard')}
                  onRefreshWorkspace={handleRefreshCurrent}
                  onRecordAudit={handleRecordAudit}
                  onNotify={notify}
                />
              )}
            </Suspense>
          )}
        </main>

        <SystemFooter officeName={displayOfficeName} />
      </div>

      {office && selectedDetailVehicle && (
        <Suspense fallback={null}>
          <VehicleDetailModal
            uid={user.uid}
            office={office}
            vehicle={selectedDetailVehicle}
            vehicles={vehicles}
            contracts={contracts}
            bookings={bookings}
            customers={customers}
            fines={fines}
            actor={sessionActor}
            lang={lang}
            onRefresh={handleRefreshCurrent}
            onRecordAudit={handleRecordAudit}
            onNotify={notify}
            onClose={() => setDetailVehicleId(null)}
            onCreateContractForVehicle={(v) => {
              setDetailVehicleId(null);
              setPrefillBooking(null);
              setPrefillVehicleId(v.id);
              setActiveSection('contracts');
            }}
            onReturnContract={(c) => {
              setDetailVehicleId(null);
              setReturnContractId(c.id);
              setActiveSection('contracts');
            }}
            onOpenSwapContract={(c) => {
              setDetailVehicleId(null);
              setSwapInitialContract(c);
              setSwapModalOpen(true);
            }}
            onOpenFinesForVehicle={(vId) => {
              setDetailVehicleId(null);
              setFinesInitialVehicleId(vId);
              setActiveSection('fines');
            }}
          />
        </Suspense>
      )}

      {swapModalOpen && (
        <Suspense fallback={null}>
          <SwapContractVehicleModal
            uid={user.uid}
            vehicles={vehicles}
            contracts={contracts}
            actor={sessionActor}
            lang={lang}
            initialContract={swapInitialContract}
            onRefresh={handleRefreshCurrent}
            onRecordAudit={handleRecordAudit}
            onNotify={notify}
            onSwapped={(updatedContract) => {
              setPrintContractAfterSwap(updatedContract);
              setActiveSection('contracts');
            }}
            onClose={() => {
              setSwapModalOpen(false);
              setSwapInitialContract(null);
            }}
          />
        </Suspense>
      )}

      {transferBookingOpen && (
        <Suspense fallback={null}>
          <TransferBookingVehicleModal
            uid={user.uid}
            vehicles={vehicles}
            contracts={contracts}
            bookings={bookings}
            lang={lang}
            onRefresh={handleRefreshCurrent}
            onRecordAudit={handleRecordAudit}
            onNotify={notify}
            onClose={() => setTransferBookingOpen(false)}
          />
        </Suspense>
      )}

      {office && voucherModalOpen && (
        <Suspense fallback={null}>
          <EmployeeVoucherModal
            open={voucherModalOpen}
            uid={user.uid}
            office={office}
            employees={employees}
            hasAdminPin={hasAdminPin}
            adminPinHash={adminPinHash}
            actor={sessionActor}
            lang={lang}
            onRefresh={handleRefreshCurrent}
            onRecordAudit={handleRecordAudit}
            onNotify={notify}
            onClose={() => setVoucherModalOpen(false)}
          />
        </Suspense>
      )}

      {pinModalOpen && (
        <Suspense fallback={null}>
          <StaffPinModal
            open={pinModalOpen}
            uid={user.uid}
            hasAdminPin={hasAdminPin}
            adminPinHash={adminPinHash}
            employees={employees}
            currentActor={sessionActor}
            lang={lang}
            onUnlock={(nextActor, updatedHash) => {
              setSessionActor(nextActor);
              if (nextActor.role !== 'ADMIN') {
                setActiveSection((prev) =>
                  prev === 'finance' || prev === 'settings' ? 'dashboard' : prev
                );
              }
              if (updatedHash !== undefined) {
                setAdminPinHash(updatedHash);
                setHasAdminPin(Boolean(updatedHash));
              }
              setPinModalOpen(false);
              notify(
                `${pickText(lang, {
                  ar: 'تم تفعيل جلسة:',
                  ku: 'دەمێ كارى هاتە چالاككرن:',
                  en: 'Session activated:',
                })} ${nextActor.name}`
              );
            }}
            onClose={() => setPinModalOpen(false)}
          />
        </Suspense>
      )}

      {renderDevModal()}
      {renderToast()}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RentalWorkspace />
    </ErrorBoundary>
  );
}
