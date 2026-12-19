import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  RefreshCw,
  RotateCcw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/rental';
import {
  getOutboxSyncSummary,
  resolveConflictRecord,
  retryFailedOutboxOps,
  subscribeOfflineState,
  type OutboxOpKind,
  type OutboxOpStatus,
  type OutboxSyncSummary,
} from '../lib/offlineSyncEngine';
import { pickText } from '../lib/i18nViews';

interface SyncStatusIndicatorProps {
  uid: string;
  lang: AppLanguage;
  isServerOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  onTriggerSync: () => Promise<void>;
}

const EMPTY_SUMMARY: OutboxSyncSummary = {
  pending: 0,
  syncing: 0,
  failed: 0,
  conflict: 0,
  synced: 0,
  ops: [],
  conflicts: [],
};

const SYNC_TEXT: Record<
  AppLanguage,
  {
    title: string;
    onlineLabel: string;
    offlineLabel: string;
    syncingLabel: string;
    pendingLabel: string;
    failedLabel: string;
    conflictLabel: string;
    syncedLabel: string;
    lastSyncPrefix: string;
    syncNowBtn: string;
    retryFailedBtn: string;
    conflictsHeading: string;
    recentOpsHeading: string;
    emptyOps: string;
    localLbl: string;
    serverLbl: string;
    dismissBtn: string;
    opKinds: Record<OutboxOpKind, string>;
    opStatuses: Record<OutboxOpStatus, string>;
  }
> = {
  ar: {
    title: 'حالة الاتصال والمزامنة',
    onlineLabel: 'متصل بالخادم',
    offlineLabel: 'وضع دون إنترنت',
    syncingLabel: 'جاري المزامنة...',
    pendingLabel: 'بانتظار الإرسال',
    failedLabel: 'تعذر الإرسال',
    conflictLabel: 'تعارضات',
    syncedLabel: 'متزامن',
    lastSyncPrefix: 'آخر مزامنة:',
    syncNowBtn: 'مزامنة الآن',
    retryFailedBtn: 'إعادة المحاولة',
    conflictsHeading: 'تعارضات تحتاج مراجعة',
    recentOpsHeading: 'سجل العمليات المحلية',
    emptyOps: 'جميع البيانات متزامنة ولا توجد عمليات معلّقة.',
    localLbl: 'المحلي:',
    serverLbl: 'الخادم:',
    dismissBtn: 'تمت المراجعة',
    opKinds: {
      create_contract: 'عقد جديد',
      update_contract: 'تعديل عقد',
      complete_return: 'استرجاع مركبة',
      save_expense: 'مصروف مركبة',
    },
    opStatuses: {
      pending: 'معلّق',
      syncing: 'جاري',
      synced: 'متزامن',
      failed: 'فشل',
      conflict: 'تعارض',
    },
  },
  ku: {
    title: 'بارودۆخێ گرێدان و هەڤدەمكرنێ',
    onlineLabel: 'گرێدايە ب سێرڤەرى',
    offlineLabel: 'بێ ئينتەرنێت',
    syncingLabel: 'هەڤدەمكرن...',
    pendingLabel: 'ل چاڤەڕێكرنێ',
    failedLabel: 'نەهاتە هنارتن',
    conflictLabel: 'دژيەكى',
    syncedLabel: 'هەڤدەمبوو',
    lastSyncPrefix: 'دوماهيک هەڤدەمكرن:',
    syncNowBtn: 'هەڤدەمكرنا نها',
    retryFailedBtn: 'دووبارە هەولبدە',
    conflictsHeading: 'دژيەكيێن پێدڤى ب پێداچوونێ',
    recentOpsHeading: 'تۆمارا كردارێن ناڤخۆيى',
    emptyOps: 'هەمى داتا هەڤدەمن و چ كردارێن هەلاويستى نينن.',
    localLbl: 'ناڤخۆيى:',
    serverLbl: 'سێرڤەر:',
    dismissBtn: 'هاتە پێداچوون',
    opKinds: {
      create_contract: 'گرێبەستا نوو',
      update_contract: 'دەستكاريكرنا گرێبەستێ',
      complete_return: 'ڤەگەڕاندنا تورمبێلێ',
      save_expense: 'خەرجييا تورمبێلێ',
    },
    opStatuses: {
      pending: 'ل چاڤەڕێ',
      syncing: 'د كارى دا',
      synced: 'هەڤدەمبوو',
      failed: 'شكەستن',
      conflict: 'دژيەكى',
    },
  },
  en: {
    title: 'Connection & Sync Status',
    onlineLabel: 'Connected',
    offlineLabel: 'Offline Mode',
    syncingLabel: 'Syncing...',
    pendingLabel: 'Pending',
    failedLabel: 'Failed',
    conflictLabel: 'Conflicts',
    syncedLabel: 'Synced',
    lastSyncPrefix: 'Last sync:',
    syncNowBtn: 'Sync Now',
    retryFailedBtn: 'Retry Failed',
    conflictsHeading: 'Conflicts Requiring Review',
    recentOpsHeading: 'Recent Local Queue',
    emptyOps: 'Everything is synced with no pending operations.',
    localLbl: 'Local:',
    serverLbl: 'Server:',
    dismissBtn: 'Mark Reviewed',
    opKinds: {
      create_contract: 'New Contract',
      update_contract: 'Edit Contract',
      complete_return: 'Vehicle Return',
      save_expense: 'Vehicle Expense',
    },
    opStatuses: {
      pending: 'Pending',
      syncing: 'Syncing',
      synced: 'Synced',
      failed: 'Failed',
      conflict: 'Conflict',
    },
  },
};

export const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({
  uid,
  lang,
  isServerOnline,
  isSyncing,
  lastSyncedAt,
  onTriggerSync,
}) => {
  const t = pickText(lang, SYNC_TEXT);
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<OutboxSyncSummary>(EMPTY_SUMMARY);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      if (!uid) return;
      const next = await getOutboxSyncSummary(uid);
      if (active) setSummary(next);
    };
    void loadSummary();
    const unsub = subscribeOfflineState(() => {
      void loadSummary();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [uid]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const activeSyncing = isSyncing || summary.syncing > 0;
  const attentionCount = summary.conflict + summary.failed;
  const badgeCount = attentionCount > 0 ? attentionCount : summary.pending;

  let buttonToneClass =
    'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-600 dark:text-emerald-400';
  let statusIcon = <CheckCircle2 className="w-4 h-4" />;
  let statusTitle = t.onlineLabel;

  if (activeSyncing) {
    buttonToneClass =
      'bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/30 text-sky-600 dark:text-sky-400';
    statusIcon = <RefreshCw className="w-4 h-4 animate-spin" />;
    statusTitle = t.syncingLabel;
  } else if (attentionCount > 0) {
    buttonToneClass =
      'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-600 dark:text-rose-400';
    statusIcon = <AlertTriangle className="w-4 h-4" />;
    statusTitle = summary.conflict > 0 ? t.conflictLabel : t.failedLabel;
  } else if (summary.pending > 0) {
    buttonToneClass =
      'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/35 text-amber-600 dark:text-amber-400';
    statusIcon = <CloudUpload className="w-4 h-4" />;
    statusTitle = `${t.pendingLabel} (${summary.pending})`;
  } else if (!isServerOnline) {
    buttonToneClass =
      'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-600 dark:text-amber-400';
    statusIcon = <WifiOff className="w-4 h-4" />;
    statusTitle = t.offlineLabel;
  }

  const formatShortTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString(lang === 'en' ? 'en-US' : 'ar-IQ', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div ref={containerRef} className="no-print relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`relative p-2 rounded-xl border transition-colors inline-flex items-center justify-center cursor-pointer ${buttonToneClass}`}
        title={statusTitle}
        aria-label={t.title}
        aria-expanded={open}
      >
        {statusIcon}
        {badgeCount > 0 && (
          <span
            className={`absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono-num font-extrabold text-white flex items-center justify-center shadow-sm ${
              attentionCount > 0 ? 'bg-rose-600' : 'bg-amber-500'
            }`}
          >
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-full sm:end-0 sm:mt-2 sm:w-[340px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--theme-border-soft)] bg-[var(--app-surface)] shadow-2xl z-[90] overflow-hidden"
          role="dialog"
          aria-label={t.title}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[var(--theme-border-soft)] flex items-center justify-between gap-2 bg-[var(--app-surface-muted)]">
            <div className="flex items-center gap-2 min-w-0">
              {isServerOnline ? (
                <Wifi className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[var(--theme-heading)] truncate">
                  {t.title}
                </div>
                <div className="text-[11px] text-[var(--theme-text-muted)] truncate">
                  {activeSyncing
                    ? t.syncingLabel
                    : isServerOnline
                      ? t.onlineLabel
                      : t.offlineLabel}
                  {lastSyncedAt ? ` · ${t.lastSyncPrefix} ${formatShortTime(lastSyncedAt)}` : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-[var(--theme-surface-tint)] text-[var(--theme-text-muted)] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-3 max-h-[65vh] overflow-y-auto">
            {/* Compact Status Counters */}
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl p-2 bg-amber-500/10 border border-amber-500/20">
                <div className="text-sm font-mono-num font-extrabold text-amber-600 dark:text-amber-400">
                  {summary.pending + summary.syncing}
                </div>
                <div className="text-[10px] font-bold text-[var(--theme-text-muted)] truncate">
                  {t.pendingLabel}
                </div>
              </div>
              <div className="rounded-xl p-2 bg-rose-500/10 border border-rose-500/20">
                <div className="text-sm font-mono-num font-extrabold text-rose-600 dark:text-rose-400">
                  {summary.failed}
                </div>
                <div className="text-[10px] font-bold text-[var(--theme-text-muted)] truncate">
                  {t.failedLabel}
                </div>
              </div>
              <div className="rounded-xl p-2 bg-orange-500/10 border border-orange-500/25">
                <div className="text-sm font-mono-num font-extrabold text-orange-600 dark:text-orange-400">
                  {summary.conflict}
                </div>
                <div className="text-[10px] font-bold text-[var(--theme-text-muted)] truncate">
                  {t.conflictLabel}
                </div>
              </div>
              <div className="rounded-xl p-2 bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-sm font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400">
                  {summary.synced}
                </div>
                <div className="text-[10px] font-bold text-[var(--theme-text-muted)] truncate">
                  {t.syncedLabel}
                </div>
              </div>
            </div>

            {/* Conflicts requiring manual review (never auto-deleted) */}
            {summary.conflicts.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.conflictsHeading}</span>
                </div>
                <div className="space-y-2">
                  {summary.conflicts.map((c) => (
                    <div
                      key={c.conflictId}
                      className="rounded-xl p-2.5 border border-rose-500/30 bg-rose-500/5 text-[11px] space-y-1"
                    >
                      <div className="font-bold text-[var(--theme-text-main)]">
                        {c.regNo ? `${c.regNo} — ` : ''}
                        {c.lesseeName || t.opKinds[c.kind]}
                      </div>
                      <div className="text-rose-700 dark:text-rose-300 leading-snug">
                        {c.reason}
                      </div>
                      <div className="text-[10px] text-[var(--theme-text-muted)]">
                        <span className="font-bold">{t.localLbl}</span> {c.localSummary}
                      </div>
                      <div className="text-[10px] text-[var(--theme-text-muted)]">
                        <span className="font-bold">{t.serverLbl}</span> {c.serverSummary}
                      </div>
                      <button
                        type="button"
                        onClick={() => void resolveConflictRecord(c.conflictId)}
                        className="mt-1 px-2.5 py-1 rounded-lg bg-[var(--app-surface)] border border-[var(--theme-border-soft)] text-[10px] font-bold hover:bg-[var(--theme-surface-tint)] cursor-pointer"
                      >
                        {t.dismissBtn}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Outbox Operations */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold text-[var(--theme-text-muted)]">
                {t.recentOpsHeading}
              </div>
              {summary.ops.length === 0 ? (
                <div className="rounded-xl p-3 bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] text-[11px] text-[var(--theme-text-muted)] text-center">
                  {t.emptyOps}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {summary.ops.slice(0, 8).map((op) => {
                    const pillClass =
                      op.status === 'synced'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : op.status === 'conflict'
                          ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                          : op.status === 'failed'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : op.status === 'syncing'
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
                    return (
                      <div
                        key={op.opId}
                        className="rounded-xl p-2 bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)] text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[var(--theme-text-main)] truncate">
                            {t.opKinds[op.kind]}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${pillClass}`}>
                            {t.opStatuses[op.status]}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--theme-text-muted)] truncate">
                          {op.summary}
                        </div>
                        {op.lastError && op.status !== 'synced' && (
                          <div className="text-[10px] text-rose-600 dark:text-rose-400 break-words">
                            {op.lastError}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              {summary.failed > 0 && (
                <button
                  type="button"
                  disabled={activeSyncing}
                  onClick={async () => {
                    await retryFailedOutboxOps(uid);
                    await onTriggerSync();
                  }}
                  className="flex-1 px-3 py-2 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.retryFailedBtn}</span>
                </button>
              )}
              <button
                type="button"
                disabled={activeSyncing}
                onClick={() => void onTriggerSync()}
                className="flex-1 btn-grad-primary px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${activeSyncing ? 'animate-spin' : ''}`} />
                <span>{t.syncNowBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
