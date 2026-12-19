import type {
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
  TrafficFine,
  Vehicle,
  VoucherRecord,
} from '../types/rental';

const DB_NAME = 'rtm_offline_db';
const DB_VERSION = 1;

const STORE_SNAPSHOTS = 'snapshots';
const STORE_MEDIA = 'media';
const STORE_OUTBOX = 'outbox';
const STORE_CONFLICTS = 'conflicts';

export interface WorkspaceSnapshotData {
  office: OfficeSettings;
  vehicles: Vehicle[];
  contracts: Contract[];
  bookings: Booking[];
  insuranceRecords: InsuranceRecord[];
  customers: Customer[];
  fines: TrafficFine[];
  payments: Payment[];
  expenses: Expense[];
  employees: EmployeeAccount[];
  hrEntries: HrEntry[];
  vouchers: VoucherRecord[];
  auditLogs: AuditLogRecord[];
  privateConfig: PrivateSecurityConfig;
  publicShowcase: PublicOfficeState | null;
}

interface StoredSnapshotRecord {
  uid: string;
  savedAt: number;
  data: WorkspaceSnapshotData;
}

interface StoredMediaRecord {
  cacheKey: string;
  dataUrl: string;
  savedAt: number;
}

export type OutboxOpKind =
  | 'create_contract'
  | 'update_contract'
  | 'complete_return'
  | 'save_expense';

export type OutboxOpStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

export interface OutboxOperation {
  opId: string;
  uid: string;
  kind: OutboxOpKind;
  entityId: string;
  dependsOnOpId?: string;
  summary: string;
  status: OutboxOpStatus;
  retryCount: number;
  lastError?: string;
  conflictId?: string;
  createdAt: number;
  updatedAt: number;
  payload: Record<string, unknown>;
}

export interface SyncConflictRecord {
  conflictId: string;
  uid: string;
  opId: string;
  kind: OutboxOpKind;
  vehicleId?: string;
  regNo?: string;
  lesseeName?: string;
  reason: string;
  localSummary: string;
  serverSummary: string;
  localPayload: Record<string, unknown>;
  createdAt: number;
  resolved: boolean;
}

export interface OutboxSyncSummary {
  pending: number;
  syncing: number;
  failed: number;
  conflict: number;
  synced: number;
  ops: OutboxOperation[];
  conflicts: SyncConflictRecord[];
}

export interface SyncExecutionResult {
  outcome: 'synced' | 'conflict' | 'retry' | 'failed';
  errorMessage?: string;
  conflict?: {
    vehicleId?: string;
    regNo?: string;
    lesseeName?: string;
    reason: string;
    localSummary: string;
    serverSummary: string;
  };
  assignedContractNo?: number;
}

type SyncExecutorFn = (op: OutboxOperation) => Promise<SyncExecutionResult>;

let dbPromise: Promise<IDBDatabase> | null = null;
let registeredExecutor: SyncExecutorFn | null = null;
let activeSyncLock = false;
const listeners = new Set<() => void>();

export function subscribeOfflineState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyOfflineStateChanged(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function registerOutboxExecutor(executor: SyncExecutorFn): void {
  registeredExecutor = executor;
}

function isIndexedDbSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openOfflineDb(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open offline database.'));
    };
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: 'cacheKey' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        const outboxStore = db.createObjectStore(STORE_OUTBOX, { keyPath: 'opId' });
        outboxStore.createIndex('by_uid', 'uid', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CONFLICTS)) {
        const conflictStore = db.createObjectStore(STORE_CONFLICTS, { keyPath: 'conflictId' });
        conflictStore.createIndex('by_uid', 'uid', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openOfflineDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB transaction failed.'));
      })
  );
}

// ==================== Snapshots ====================

export async function saveWorkspaceSnapshot(
  uid: string,
  data: WorkspaceSnapshotData
): Promise<void> {
  if (!uid || !isIndexedDbSupported()) return;
  try {
    const rec: StoredSnapshotRecord = { uid, savedAt: Date.now(), data };
    await runTx(STORE_SNAPSHOTS, 'readwrite', (store) => store.put(rec));
  } catch {
    // non-fatal cache failure
  }
}

export async function loadWorkspaceSnapshot(
  uid: string
): Promise<{ savedAt: number; data: WorkspaceSnapshotData } | null> {
  if (!uid || !isIndexedDbSupported()) return null;
  try {
    const rec = await runTx<StoredSnapshotRecord | undefined>(
      STORE_SNAPSHOTS,
      'readonly',
      (store) => store.get(uid)
    );
    if (!rec || !rec.data) return null;
    return { savedAt: rec.savedAt, data: rec.data };
  } catch {
    return null;
  }
}

// ==================== Persistent Media Cache ====================

export async function putCachedMediaOffline(cacheKey: string, dataUrl: string): Promise<void> {
  if (!cacheKey || !dataUrl || !isIndexedDbSupported()) return;
  try {
    const rec: StoredMediaRecord = { cacheKey, dataUrl, savedAt: Date.now() };
    await runTx(STORE_MEDIA, 'readwrite', (store) => store.put(rec));
  } catch {
    // ignore quota errors for large media cache
  }
}

export async function getCachedMediaOffline(cacheKey: string): Promise<string | undefined> {
  if (!cacheKey || !isIndexedDbSupported()) return undefined;
  try {
    const rec = await runTx<StoredMediaRecord | undefined>(STORE_MEDIA, 'readonly', (store) =>
      store.get(cacheKey)
    );
    return rec?.dataUrl;
  } catch {
    return undefined;
  }
}

// ==================== Durable Outbox ====================

export function createOutboxOpId(prefix = 'op'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function enqueueOutboxOperation(params: {
  uid: string;
  kind: OutboxOpKind;
  entityId: string;
  summary: string;
  payload: Record<string, unknown>;
  dependsOnOpId?: string;
}): Promise<OutboxOperation> {
  const now = Date.now();
  const op: OutboxOperation = {
    opId: createOutboxOpId(params.kind),
    uid: params.uid,
    kind: params.kind,
    entityId: params.entityId,
    dependsOnOpId: params.dependsOnOpId,
    summary: params.summary,
    status: 'pending',
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
    payload: params.payload,
  };
  await runTx(STORE_OUTBOX, 'readwrite', (store) => store.put(op));
  notifyOfflineStateChanged();
  return op;
}

async function updateOutboxOperation(op: OutboxOperation): Promise<void> {
  await runTx(STORE_OUTBOX, 'readwrite', (store) => store.put(op));
  notifyOfflineStateChanged();
}

export async function listOutboxOperations(uid: string): Promise<OutboxOperation[]> {
  if (!uid || !isIndexedDbSupported()) return [];
  try {
    const rows = await runTx<OutboxOperation[]>(STORE_OUTBOX, 'readonly', (store) =>
      store.index('by_uid').getAll(uid)
    );
    return (rows || []).sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export async function listSyncConflicts(uid: string): Promise<SyncConflictRecord[]> {
  if (!uid || !isIndexedDbSupported()) return [];
  try {
    const rows = await runTx<SyncConflictRecord[]>(STORE_CONFLICTS, 'readonly', (store) =>
      store.index('by_uid').getAll(uid)
    );
    return (rows || []).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function saveSyncConflict(record: SyncConflictRecord): Promise<void> {
  await runTx(STORE_CONFLICTS, 'readwrite', (store) => store.put(record));
  notifyOfflineStateChanged();
}

export async function resolveConflictRecord(conflictId: string): Promise<void> {
  try {
    const rec = await runTx<SyncConflictRecord | undefined>(
      STORE_CONFLICTS,
      'readonly',
      (store) => store.get(conflictId)
    );
    if (!rec) return;
    await runTx(STORE_CONFLICTS, 'readwrite', (store) =>
      store.put({ ...rec, resolved: true })
    );
    notifyOfflineStateChanged();
  } catch {
    // ignore
  }
}

export async function retryFailedOutboxOps(uid: string): Promise<void> {
  const ops = await listOutboxOperations(uid);
  const now = Date.now();
  for (const op of ops) {
    if (op.status === 'failed') {
      await updateOutboxOperation({
        ...op,
        status: 'pending',
        lastError: undefined,
        updatedAt: now,
      });
    }
  }
}

export async function pruneOldSyncedOps(uid: string, keepRecent = 40): Promise<void> {
  const ops = await listOutboxOperations(uid);
  const synced = ops
    .filter((o) => o.status === 'synced')
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const toRemove = synced.slice(keepRecent);
  for (const op of toRemove) {
    try {
      await runTx(STORE_OUTBOX, 'readwrite', (store) => store.delete(op.opId));
    } catch {
      // ignore
    }
  }
}

export async function getOutboxSyncSummary(uid: string): Promise<OutboxSyncSummary> {
  const [ops, conflicts] = await Promise.all([
    listOutboxOperations(uid),
    listSyncConflicts(uid),
  ]);
  const unresolvedConflicts = conflicts.filter((c) => !c.resolved);
  let pending = 0;
  let syncing = 0;
  let failed = 0;
  let conflict = 0;
  let synced = 0;
  for (const op of ops) {
    if (op.status === 'pending') pending += 1;
    else if (op.status === 'syncing') syncing += 1;
    else if (op.status === 'failed') failed += 1;
    else if (op.status === 'conflict') conflict += 1;
    else if (op.status === 'synced') synced += 1;
  }
  return {
    pending,
    syncing,
    failed,
    conflict: Math.max(conflict, unresolvedConflicts.length),
    synced,
    ops: [...ops].reverse().slice(0, 30),
    conflicts: unresolvedConflicts,
  };
}

// ==================== Real Server Reachability Probe ====================

export async function probeServerReachability(timeoutMs = 4000): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/manifest.webmanifest?rtm_ping=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

// ==================== Automatic Sequential Sync Runner ====================

export interface RunOutboxSyncReport {
  reachable: boolean;
  syncedCount: number;
  failedCount: number;
  conflictCount: number;
}

export async function runOutboxSync(uid: string): Promise<RunOutboxSyncReport> {
  if (!uid || !registeredExecutor || activeSyncLock) {
    return { reachable: true, syncedCount: 0, failedCount: 0, conflictCount: 0 };
  }

  const reachable = await probeServerReachability();
  if (!reachable) {
    return { reachable: false, syncedCount: 0, failedCount: 0, conflictCount: 0 };
  }

  activeSyncLock = true;
  let syncedCount = 0;
  let failedCount = 0;
  let conflictCount = 0;

  try {
    const ops = await listOutboxOperations(uid);
    const opStatusMap = new Map<string, OutboxOpStatus>();
    for (const op of ops) {
      opStatusMap.set(op.opId, op.status);
    }

    for (const op of ops) {
      if (op.status !== 'pending' && op.status !== 'failed') continue;
      // Preserve strict dependency ordering
      if (op.dependsOnOpId) {
        const depStatus = opStatusMap.get(op.dependsOnOpId);
        if (depStatus && depStatus !== 'synced') {
          continue;
        }
      }

      const syncingOp: OutboxOperation = {
        ...op,
        status: 'syncing',
        updatedAt: Date.now(),
      };
      await updateOutboxOperation(syncingOp);

      try {
        const res = await registeredExecutor(syncingOp);
        if (res.outcome === 'synced') {
          await updateOutboxOperation({
            ...syncingOp,
            status: 'synced',
            lastError: undefined,
            updatedAt: Date.now(),
          });
          opStatusMap.set(op.opId, 'synced');
          syncedCount += 1;
        } else if (res.outcome === 'conflict') {
          const conflictId = createOutboxOpId('cnf');
          const cInfo = res.conflict || {
            reason: res.errorMessage || 'تم اكتشاف تعارض مع بيانات الخادم.',
            localSummary: op.summary,
            serverSummary: '—',
          };
          await saveSyncConflict({
            conflictId,
            uid,
            opId: op.opId,
            kind: op.kind,
            vehicleId: cInfo.vehicleId,
            regNo: cInfo.regNo,
            lesseeName: cInfo.lesseeName,
            reason: cInfo.reason,
            localSummary: cInfo.localSummary,
            serverSummary: cInfo.serverSummary,
            localPayload: op.payload,
            createdAt: Date.now(),
            resolved: false,
          });
          await updateOutboxOperation({
            ...syncingOp,
            status: 'conflict',
            conflictId,
            lastError: cInfo.reason,
            updatedAt: Date.now(),
          });
          opStatusMap.set(op.opId, 'conflict');
          conflictCount += 1;
        } else if (res.outcome === 'retry') {
          await updateOutboxOperation({
            ...syncingOp,
            status: 'pending',
            retryCount: op.retryCount + 1,
            lastError: res.errorMessage,
            updatedAt: Date.now(),
          });
          return { reachable: false, syncedCount, failedCount, conflictCount };
        } else {
          await updateOutboxOperation({
            ...syncingOp,
            status: 'failed',
            retryCount: op.retryCount + 1,
            lastError: res.errorMessage || 'Sync failed',
            updatedAt: Date.now(),
          });
          opStatusMap.set(op.opId, 'failed');
          failedCount += 1;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        await updateOutboxOperation({
          ...syncingOp,
          status: 'failed',
          retryCount: op.retryCount + 1,
          lastError: msg,
          updatedAt: Date.now(),
        });
        opStatusMap.set(op.opId, 'failed');
        failedCount += 1;
      }
    }

    if (syncedCount > 0) {
      await pruneOldSyncedOps(uid);
    }

    return { reachable: true, syncedCount, failedCount, conflictCount };
  } finally {
    activeSyncLock = false;
    notifyOfflineStateChanged();
  }
}
