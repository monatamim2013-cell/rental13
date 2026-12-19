import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, SwitchCamera, Upload, X } from 'lucide-react';
import type { AppLanguage } from '../types/rental';
import { compressCanvasVideo, compressImageFile } from '../lib/media';
import { getLangDir } from '../lib/uiI18n';

export type WebcamAspectMode = 'passport' | 'document' | 'photo';

interface WebcamModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
  lang?: AppLanguage;
  title?: string;
  defaultAspect?: WebcamAspectMode;
}

const ASPECT_RATIOS: Record<'passport' | 'document', number> = {
  passport: 35 / 45, // Official 35×45 mm passport & transaction photo ratio (7:9)
  document: 85.6 / 53.98, // Official ID-1 smart card / Iraqi vehicle registration ratio (85.6 × 53.98 mm)
};

const WEBCAM_TEXT: Record<
  AppLanguage,
  {
    title: string;
    rearCamera: string;
    frontCamera: string;
    switchCamera: string;
    switching: string;
    capture: string;
    retake: string;
    confirm: string;
    cancel: string;
    close: string;
    permissionError: string;
    noCameraSupport: string;
    mobileCameraUpload: string;
    loadingCamera: string;
    previewAlt: string;
    passportSize: string;
    documentSize: string;
    passportHint: string;
    documentHint: string;
  }
> = {
  ar: {
    title: 'الكاميرا',
    rearCamera: 'خلفية',
    frontCamera: 'أمامية',
    switchCamera: 'تبديل',
    switching: 'تبديل...',
    capture: 'التقاط',
    retake: 'إعادة',
    confirm: 'اعتماد',
    cancel: 'إلغاء',
    close: 'إغلاق',
    permissionError: 'تعذر فتح الكاميرا. اسمح بالصلاحية أو التقط من الجهاز أدناه.',
    noCameraSupport: 'البث المباشر غير مدعوم. التقط الصورة عبر كاميرا الجهاز أدناه.',
    mobileCameraUpload: 'كاميرا الجهاز / ملف',
    loadingCamera: 'تشغيل الكاميرا...',
    previewAlt: 'معاينة الصورة',
    passportSize: 'جواز 35×45',
    documentSize: 'بطاقة / مستند',
    passportHint: 'قياس رسمي 35×45 مم',
    documentHint: 'قياس بطاقة ID-1 (85.6×54 مم)',
  },
  ku: {
    title: 'کامێرا',
    rearCamera: 'پشتەوە',
    frontCamera: 'پێشەوە',
    switchCamera: 'گوهۆڕین',
    switching: 'گوهۆڕین...',
    capture: 'وێنەگرتن',
    retake: 'دووبارە',
    confirm: 'پەسەند',
    cancel: 'پاشگەزبوون',
    close: 'گرتن',
    permissionError: 'کامێرا نەڤەبوو. دەستویریێ بدە یان ل خوارێ وێنەی بگرە.',
    noCameraSupport: 'کامێرا راستەوخۆ کار ناکەت. ل خوارێ ب مۆبایلێ وێنەی بگرە.',
    mobileCameraUpload: 'کامێرایا مۆبایلێ / فایل',
    loadingCamera: 'کامێرا ڤەدبیت...',
    previewAlt: 'پێشبینینا وێنەی',
    passportSize: 'پاسەپۆرت 35×45',
    documentSize: 'کارت / بەلگە',
    passportHint: 'قیاسێ فەرمی 35×45 ملم',
    documentHint: 'قیاسێ کارتێ ID-1 (85.6×54 ملم)',
  },
  en: {
    title: 'Camera',
    rearCamera: 'Rear',
    frontCamera: 'Front',
    switchCamera: 'Switch',
    switching: 'Switching...',
    capture: 'Capture',
    retake: 'Retake',
    confirm: 'Use Photo',
    cancel: 'Cancel',
    close: 'Close',
    permissionError: 'Camera unavailable. Allow permission or use device capture below.',
    noCameraSupport: 'Live camera unavailable. Use device capture below.',
    mobileCameraUpload: 'Device Camera / Upload',
    loadingCamera: 'Starting camera...',
    previewAlt: 'Photo preview',
    passportSize: 'Passport 35×45',
    documentSize: 'Card / Doc',
    passportHint: 'Official 35×45 mm photo',
    documentHint: 'Official ID-1 card (85.6×54 mm)',
  },
};

export const WebcamModal: React.FC<WebcamModalProps> = ({
  open,
  onClose,
  onCapture,
  lang = 'ar',
  title,
  defaultAspect = 'passport',
}) => {
  const t = WEBCAM_TEXT[lang];
  const dir = getLangDir(lang);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [aspectMode, setAspectMode] = useState<WebcamAspectMode>(defaultAspect);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [preview, setPreview] = useState<string>('');
  const [starting, setStarting] = useState<boolean>(false);

  const stopActiveStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore track stop failure
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cams);
    } catch {
      // ignore enumeration errors
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopActiveStream();
      return;
    }
    if (preview) {
      stopActiveStream();
      return;
    }

    let cancelled = false;
    setError('');
    setStarting(true);

    async function startCamera() {
      stopActiveStream();

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setError(t.noCameraSupport);
          setStarting(false);
        }
        return;
      }

      const attempts: MediaStreamConstraints[] = selectedDeviceId
        ? [
            { video: { deviceId: { exact: selectedDeviceId }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false },
            { video: { deviceId: { exact: selectedDeviceId } }, audio: false },
          ]
        : [
            { video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false },
            { video: { facingMode }, audio: false },
            { video: true, audio: false },
          ];

      let stream: MediaStream | null = null;
      for (const constraints of attempts) {
        if (cancelled) return;
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch {
          // try fallback constraint
        }
      }

      if (cancelled) {
        stream?.getTracks().forEach((tr) => tr.stop());
        return;
      }

      if (!stream) {
        setError(t.permissionError);
        setStarting(false);
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.();
      if (settings?.facingMode === 'user' || settings?.facingMode === 'environment') {
        setFacingMode(settings.facingMode);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        try {
          await videoRef.current.play();
        } catch {
          // autoplay fallback handled by browser
        }
      }

      await refreshDevices();
      if (!cancelled) {
        setStarting(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopActiveStream();
    };
  }, [open, facingMode, selectedDeviceId, preview, stopActiveStream, refreshDevices, t.noCameraSupport, t.permissionError]);

  useEffect(() => {
    if (open) {
      setAspectMode(defaultAspect);
    } else {
      setPreview('');
      setError('');
      setSelectedDeviceId('');
      setFacingMode('environment');
    }
  }, [open, defaultAspect]);

  if (!open) return null;

  const isPassport = aspectMode === 'passport';
  const isFreePhoto = aspectMode === 'photo';
  const targetRatio = isFreePhoto ? undefined : ASPECT_RATIOS[aspectMode === 'document' ? 'document' : 'passport'];

  const handleToggleCamera = () => {
    if (starting) return;
    if (videoDevices.length > 1 && selectedDeviceId) {
      const idx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextDev = videoDevices[(idx + 1) % videoDevices.length];
      setSelectedDeviceId(nextDev.deviceId);
      const label = nextDev.label.toLowerCase();
      if (label.includes('front') || label.includes('user')) setFacingMode('user');
      else if (label.includes('back') || label.includes('rear') || label.includes('environment'))
        setFacingMode('environment');
      return;
    }

    setSelectedDeviceId('');
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleSnap = () => {
    if (!videoRef.current || !videoRef.current.videoWidth) return;
    const maxDim = isPassport ? 680 : isFreePhoto ? 1280 : 1080;
    const dataUrl = compressCanvasVideo(
      videoRef.current,
      maxDim,
      0.84,
      targetRatio,
      facingMode === 'user'
    );
    if (dataUrl) {
      setPreview(dataUrl);
    }
  };

  const handleFileFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const maxDim = isPassport ? 680 : isFreePhoto ? 1280 : 1080;
      const compressed = await compressImageFile(file, maxDim, 0.84, targetRatio);
      if (compressed) {
        setError('');
        setPreview(compressed);
      }
    } catch {
      setError(t.permissionError);
    }
  };

  const handleConfirm = () => {
    if (preview) {
      onCapture(preview);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      dir={dir}
      onClick={onClose}
    >
      <div
        className="card-custom w-full max-w-md max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)]">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-[var(--theme-accent-primary)] shrink-0" />
            <h3 className="text-sm sm:text-base font-extrabold truncate">{title || t.title}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!preview && (
              <button
                type="button"
                onClick={handleToggleCamera}
                disabled={starting}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-xl border border-[var(--theme-border-accent)] bg-[var(--app-surface)] hover:bg-[var(--theme-surface-tint)] disabled:opacity-50 whitespace-nowrap"
                title={t.switchCamera}
              >
                <SwitchCamera className="w-3.5 h-3.5 text-[var(--theme-accent-primary)]" />
                <span>{facingMode === 'environment' ? t.rearCamera : t.frontCamera}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 space-y-3 overflow-y-auto">
          {/* Official Proportions Switcher */}
          {!preview && !isFreePhoto && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--theme-border-soft)]">
                <button
                  type="button"
                  onClick={() => setAspectMode('passport')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                    isPassport
                      ? 'bg-[var(--theme-accent-primary)] text-white shadow-sm'
                      : 'opacity-75'
                  }`}
                >
                  {t.passportSize}
                </button>
                <button
                  type="button"
                  onClick={() => setAspectMode('document')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                    !isPassport
                      ? 'bg-[var(--theme-accent-primary)] text-white shadow-sm'
                      : 'opacity-75'
                  }`}
                >
                  {t.documentSize}
                </button>
              </div>
              <span className="text-[11px] font-mono-num font-bold opacity-70">
                {isPassport ? t.passportHint : t.documentHint}
              </span>
            </div>
          )}

          {error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs sm:text-sm text-rose-700 dark:text-rose-300 text-center space-y-3">
              <p className="font-semibold leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-grad-primary px-4 py-2.5 text-xs w-full sm:w-auto"
              >
                <Upload className="w-4 h-4" />
                <span>{t.mobileCameraUpload}</span>
              </button>
            </div>
          ) : (
            <div className="w-full py-2.5 px-3 bg-slate-900/95 rounded-2xl flex items-center justify-center border border-[var(--theme-border-soft)]">
              <div
                className={`relative overflow-hidden bg-slate-950 shadow-xl border-2 border-white/80 ${
                  isPassport
                    ? 'w-[210px] sm:w-[235px] aspect-[35/45] rounded-xl'
                    : isFreePhoto
                      ? 'w-full max-w-[360px] aspect-[4/3] rounded-xl'
                      : 'w-full max-w-[350px] aspect-[85.6/53.98] rounded-xl'
                }`}
              >
                {preview ? (
                  <img
                    src={preview}
                    alt={t.previewAlt}
                    className="w-full h-full object-contain bg-slate-950"
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${
                        facingMode === 'user' ? 'scale-x-[-1]' : ''
                      }`}
                    />
                    {/* Official passport / ID alignment guides */}
                    <div className="pointer-events-none absolute inset-0">
                      <span className="absolute top-2 start-2 w-4 h-4 border-t-2 border-s-2 border-emerald-400 rounded-ss" />
                      <span className="absolute top-2 end-2 w-4 h-4 border-t-2 border-e-2 border-emerald-400 rounded-se" />
                      <span className="absolute bottom-2 start-2 w-4 h-4 border-b-2 border-s-2 border-emerald-400 rounded-es" />
                      <span className="absolute bottom-2 end-2 w-4 h-4 border-b-2 border-e-2 border-emerald-400 rounded-ee" />
                      {isPassport && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-[56%] h-[62%] -translate-y-2 rounded-full border border-dashed border-white/45" />
                        </div>
                      )}
                    </div>
                    {starting && (
                      <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center text-xs font-bold text-white">
                        {t.loadingCamera}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture={facingMode === 'user' ? 'user' : 'environment'}
            onChange={(e) => void handleFileFallback(e)}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] hover:bg-[var(--theme-surface-tint)]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.mobileCameraUpload}</span>
            </button>

            <div className="flex flex-wrap items-center justify-end gap-2 ms-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-bold bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
              >
                {t.cancel}
              </button>

              {!error && !preview && (
                <button
                  type="button"
                  onClick={handleSnap}
                  disabled={starting}
                  className="btn-grad-teal px-4 py-2 text-xs disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.capture}</span>
                </button>
              )}

              {preview && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreview('')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border border-[var(--theme-border-accent)] rounded-xl hover:bg-[var(--theme-surface-light)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.retake}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="btn-grad-success px-4 py-2 text-xs"
                  >
                    {t.confirm}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
