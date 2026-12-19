import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Languages, Maximize2, Minimize2, Printer, Share2, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { AppLanguage, PrintLanguage } from '../types/rental';
import { PRINT_LANGUAGE_OPTIONS } from '../lib/printTranslations';
import { getLangDir } from '../lib/uiI18n';

interface PrintModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  lang?: AppLanguage;
  language?: PrintLanguage;
  onLanguageChange?: (lang: PrintLanguage) => void;
  includeTerms?: boolean;
  onIncludeTermsChange?: (include: boolean) => void;
  trilingualTerms?: boolean;
  onTrilingualTermsChange?: (trilingual: boolean) => void;
  onSharePng?: () => void | Promise<void>;
  sharePngLabel?: string;
  sharePngBusy?: boolean;
  children: React.ReactNode;
}

const A4_FALLBACK_WIDTH_PX = 794;

const PRINT_MODAL_TEXT: Record<
  AppLanguage,
  {
    printPdf: string;
    close: string;
    fitScreen: string;
    actualSize: string;
    zoomIn: string;
    zoomOut: string;
    printLangLabel: string;
    includeTermsLabel: string;
  }
> = {
  ar: {
    printPdf: 'طباعة / PDF',
    close: 'إغلاق',
    fitScreen: 'ملاءمة الشاشة',
    actualSize: '100%',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    printLangLabel: 'اللغة:',
    includeTermsLabel: 'ورقة الشروط (3 لغات)',
  },
  ku: {
    printPdf: 'چاپکرن / PDF',
    close: 'گرتن',
    fitScreen: 'گونجاندن',
    actualSize: '100%',
    zoomIn: 'مەزنکرن',
    zoomOut: 'بچووککرن',
    printLangLabel: 'زمان:',
    includeTermsLabel: 'پەڕێ مەرجان (3 زمان)',
  },
  en: {
    printPdf: 'Print / PDF',
    close: 'Close',
    fitScreen: 'Fit',
    actualSize: '100%',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    printLangLabel: 'Lang:',
    includeTermsLabel: 'Additional Terms (3 Langs)',
  },
};

export const PrintModal: React.FC<PrintModalProps> = ({
  open,
  title,
  onClose,
  lang = 'ar',
  language,
  onLanguageChange,
  includeTerms,
  onIncludeTermsChange,
  trilingualTerms: _trilingualTerms,
  onTrilingualTermsChange: _onTrilingualTermsChange,
  onSharePng,
  sharePngLabel,
  sharePngBusy = false,
  children,
}) => {
  void _trilingualTerms;
  void _onTrilingualTermsChange;

  const t = PRINT_MODAL_TEXT[lang];
  const dir = getLangDir(lang);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );
  const [sheetSize, setSheetSize] = useState<{ width: number; height: number }>({
    width: A4_FALLBACK_WIDTH_PX,
    height: 1123,
  });
  const [zoomMode, setZoomMode] = useState<'fit' | 'custom'>('fit');
  const [customScale, setCustomScale] = useState<number>(1);

  useEffect(() => {
    if (open) {
      setZoomMode('fit');
      setCustomScale(1);
    }
  }, [open]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('printing-portal-active');
    const handleEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.classList.remove('printing-portal-active');
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const stageEl = stageRef.current;
    const sheetEl = sheetRef.current;

    const measure = () => {
      if (stageEl) {
        const vw = window.visualViewport?.width || window.innerWidth;
        setStageWidth(Math.min(stageEl.clientWidth || vw, vw));
      }
      if (sheetEl) {
        const w = sheetEl.offsetWidth || A4_FALLBACK_WIDTH_PX;
        const h = sheetEl.scrollHeight || sheetEl.offsetHeight || 1123;
        setSheetSize((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h }
        );
      }
    };

    measure();
    const raf = requestAnimationFrame(measure);
    const observers: ResizeObserver[] = [];
    if (typeof ResizeObserver !== 'undefined') {
      if (stageEl) {
        const obs = new ResizeObserver(measure);
        obs.observe(stageEl);
        observers.push(obs);
      }
      if (sheetEl) {
        const obs = new ResizeObserver(measure);
        obs.observe(sheetEl);
        observers.push(obs);
      }
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    window.visualViewport?.addEventListener('resize', measure);

    return () => {
      cancelAnimationFrame(raf);
      observers.forEach((o) => o.disconnect());
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, [open, language, includeTerms, children]);

  if (!open || typeof document === 'undefined') return null;

  const isMobile = stageWidth < 640;
  const horizontalPad = isMobile ? 16 : 32;
  const availableWidth = Math.max(240, stageWidth - horizontalPad);
  const baseWidth = sheetSize.width || A4_FALLBACK_WIDTH_PX;
  const fitScale = Math.min(1, Math.max(0.25, availableWidth / baseWidth));
  const activeScale = zoomMode === 'fit' ? fitScale : customScale;
  const isScaled = Math.abs(activeScale - 1) > 0.005;
  const needsHorizontalScroll = Math.round(baseWidth * activeScale) > availableWidth + 2;
  const activePercent = Math.round(activeScale * 100);

  const handleZoomOut = () => {
    const base = zoomMode === 'fit' ? fitScale : customScale;
    const next = Math.max(fitScale, Number((base - 0.15).toFixed(2)));
    if (next <= fitScale + 0.02) {
      setZoomMode('fit');
    } else {
      setZoomMode('custom');
      setCustomScale(next);
    }
  };

  const handleZoomIn = () => {
    const base = zoomMode === 'fit' ? fitScale : customScale;
    const next = Math.min(1.35, Number((base + 0.2).toFixed(2)));
    setZoomMode('custom');
    setCustomScale(next);
  };

  return createPortal(
    <div
      className="print-portal-root fixed inset-0 z-[120] h-[100dvh] bg-slate-950/80 backdrop-blur-md overflow-y-auto overscroll-contain print:static print:inset-auto print:h-auto print:bg-white print:overflow-visible"
      dir={dir}
    >
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-2.5 sm:px-6 py-2 sm:py-3 space-y-2 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs sm:text-base font-extrabold text-slate-900 truncate min-w-0 flex-1">
            {title}
          </h3>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1.5 text-slate-700 hover:bg-white rounded-md transition-colors"
                title={t.zoomOut}
                aria-label={t.zoomOut}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (zoomMode === 'fit') {
                    setZoomMode('custom');
                    setCustomScale(1);
                  } else {
                    setZoomMode('fit');
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-white rounded-md transition-colors whitespace-nowrap font-mono-num"
                title={zoomMode === 'fit' ? t.actualSize : t.fitScreen}
              >
                {zoomMode === 'fit' ? (
                  <Maximize2 className="w-3 h-3 text-teal-600" />
                ) : (
                  <Minimize2 className="w-3 h-3 text-teal-600" />
                )}
                <span>{activePercent}%</span>
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1.5 text-slate-700 hover:bg-white rounded-md transition-colors"
                title={t.zoomIn}
                aria-label={t.zoomIn}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {onSharePng && (
              <button
                type="button"
                disabled={sharePngBusy}
                onClick={() => void onSharePng()}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{sharePngLabel || 'PNG / WhatsApp'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{t.printPdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">{t.close}</span>
            </button>
          </div>
        </div>

        {(language && onLanguageChange) || onIncludeTermsChange !== undefined ? (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {language && onLanguageChange && (
              <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 max-w-full">
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-slate-600 px-0.5">
                  <Languages className="w-3.5 h-3.5 text-teal-600" />
                  <span className="hidden sm:inline">{t.printLangLabel}</span>
                </span>
                <div className="flex items-center gap-1">
                  {PRINT_LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onLanguageChange(opt.id)}
                      className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                        language === opt.id
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {onIncludeTermsChange !== undefined && (
              <label className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-700 cursor-pointer bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                <input
                  type="checkbox"
                  checked={!!includeTerms}
                  onChange={(e) => onIncludeTermsChange(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>{t.includeTermsLabel}</span>
              </label>
            )}
          </div>
        ) : null}
      </div>

      <div
        ref={stageRef}
        className={`py-3 sm:py-6 px-2 sm:px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] print:block print:p-0 ${
          needsHorizontalScroll ? 'overflow-x-auto touch-pan-x touch-pan-y' : 'overflow-x-hidden'
        }`}
      >
        <div
          className="print-scale-frame relative mx-auto"
          dir="ltr"
          style={
            isScaled
              ? {
                  width: `${Math.round(baseWidth * activeScale)}px`,
                  height: `${Math.round(sheetSize.height * activeScale)}px`,
                }
              : {
                  width: 'fit-content',
                }
          }
        >
          <div
            ref={sheetRef}
            dir="rtl"
            className="print-only-sheet shadow-2xl border border-slate-300 bg-white print:border-none print:shadow-none"
            style={
              isScaled
                ? {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: `${baseWidth}px`,
                    transform: `scale(${activeScale})`,
                    transformOrigin: 'top left',
                  }
                : undefined
            }
          >
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
