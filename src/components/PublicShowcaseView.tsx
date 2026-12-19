import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  Headset,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AppLanguage,
  PublicOfficeState,
  PublicVehicleSummary,
  VehicleCategory,
} from '../types/rental';
import {
  buildGoogleMapsCoordsUrl,
  buildWhatsappDirectUrl,
  extractCoordsFromMapInput,
  formatMoney,
  getVehicleFallbackImage,
  isSafeHttpUrl,
  MAX_SHOWCASE_IMAGES,
  normalizeMapLocationUrl,
  SYSTEM_ICON_URL,
} from '../lib/rentalUtils';
import { UI_I18N } from '../lib/uiI18n';

interface PublicShowcaseViewProps {
  publicState: PublicOfficeState;
  lang: AppLanguage;
  onGoToLogin?: () => void;
  onBackToDashboard?: () => void;
}

export function PublicShowcaseView({
  publicState,
  lang,
  onGoToLogin,
  onBackToDashboard,
}: PublicShowcaseViewProps) {
  const t = UI_I18N[lang];
  const currency = publicState.currency || '$';

  const [imgIndex, setImgIndex] = useState(0);
  const [txtIndex, setTxtIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | VehicleCategory>('all');
  const [galleryVehicle, setGalleryVehicle] = useState<PublicVehicleSummary | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const zoomStageRef = useRef<HTMLDivElement | null>(null);
  const zoomImgRef = useRef<HTMLImageElement | null>(null);
  const gestureRef = useRef({
    startDistance: 0,
    startScale: 1,
    lastX: 0,
    lastY: 0,
    swipeStartX: 0,
    swipeStartY: 0,
    lastTap: 0,
    dragging: false,
  });

  const images = publicState.carouselImages || [];
  const texts = publicState.carouselTexts || [];

  const availableVehicles = useMemo(
    () => (publicState.vehicles || []).filter((v) => v.status === 'available'),
    [publicState.vehicles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableVehicles.filter((v) => {
      if (catFilter !== 'all' && v.category !== catFilter) return false;
      if (!q) return true;
      return (
        v.make.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.year.toLowerCase().includes(q) ||
        (v.color || '').toLowerCase().includes(q)
      );
    });
  }, [availableVehicles, search, catFilter]);

  const phones = useMemo(
    () =>
      String(publicState.phones || '')
        .split(/[-–/,|\n]+/)
        .map((x) => x.trim())
        .filter(Boolean),
    [publicState.phones]
  );
  const primaryPhone = phones[0] || '';

  const officeDisplayName =
    lang === 'en' && publicState.officeNameEn
      ? publicState.officeNameEn
      : lang === 'ku' && publicState.officeNameKu
        ? publicState.officeNameKu
        : publicState.officeNameAr;

  const officeDisplayAddress =
    lang === 'en' && publicState.englishAddress
      ? publicState.englishAddress
      : lang === 'ku' && publicState.kurdishAddress
        ? publicState.kurdishAddress
        : publicState.address;

  const whatsappPhone = publicState.whatsapp || primaryPhone;
  const callCenterWhatsappUrl = buildWhatsappDirectUrl(whatsappPhone);
  const locationQuery = [officeDisplayName, publicState.city, officeDisplayAddress]
    .filter(Boolean)
    .join(' ');
  const normalizedPinnedMapUrl = normalizeMapLocationUrl(publicState.mapUrl);
  const pinnedCoords = extractCoordsFromMapInput(publicState.mapUrl);
  const resolvedMapUrl = isSafeHttpUrl(normalizedPinnedMapUrl)
    ? normalizedPinnedMapUrl
    : pinnedCoords
      ? buildGoogleMapsCoordsUrl(pinnedCoords.lat, pinnedCoords.lng)
      : locationQuery
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationQuery)}`
        : '';
  const hasMap = Boolean(resolvedMapUrl);
  const locationLabel = lang === 'en' ? 'Location' : lang === 'ku' ? 'نەخشە' : 'الموقع';
  const locationTooltip = pinnedCoords
    ? `${locationLabel} (${pinnedCoords.lat}, ${pinnedCoords.lng})`
    : locationLabel;
  const logoSrc = publicState.logoUrl || SYSTEM_ICON_URL;

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = window.setInterval(() => setImgIndex((i) => (i + 1) % images.length), 5000);
    return () => window.clearInterval(timer);
  }, [images.length]);

  useEffect(() => {
    if (texts.length <= 1) return;
    const timer = window.setInterval(() => setTxtIndex((i) => (i + 1) % texts.length), 4500);
    return () => window.clearInterval(timer);
  }, [texts.length]);

  useEffect(() => {
    if (zoomImgRef.current) {
      if (zoomScale <= 1.01) {
        zoomImgRef.current.style.transform = 'translate(0px, 0px) scale(1)';
      } else {
        zoomImgRef.current.style.transform = `translate(${translate.x}px, ${translate.y}px) scale(${zoomScale})`;
      }
    }
  }, [zoomScale, translate, galleryVehicle, galleryIndex]);

  function getVehicleShowcasePhotos(v: PublicVehicleSummary): string[] {
    const list = (v.showcaseImages || []).filter(Boolean).slice(0, MAX_SHOWCASE_IMAGES);
    if (list.length > 0) return list;
    return [getVehicleFallbackImage(v.category)];
  }

  const galleryImages = galleryVehicle ? getVehicleShowcasePhotos(galleryVehicle) : [];

  const resetGalleryZoom = () => {
    setZoomScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  const adjustGalleryZoom = (delta: number) => {
    setZoomScale((prev) => {
      const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next <= 1.01) {
        setTranslate({ x: 0, y: 0 });
        return 1;
      }
      return next;
    });
  };

  const nextGallerySlide = () => {
    if (galleryImages.length <= 1) return;
    resetGalleryZoom();
    setGalleryIndex((i) => (i + 1) % galleryImages.length);
  };

  const prevGallerySlide = () => {
    if (galleryImages.length <= 1) return;
    resetGalleryZoom();
    setGalleryIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      g.startDistance = Math.hypot(dx, dy);
      g.startScale = zoomScale;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - g.lastTap < 280) {
        if (zoomScale > 1.05) resetGalleryZoom();
        else {
          setZoomScale(2.2);
          setTranslate({ x: 0, y: 0 });
        }
      }
      g.lastTap = now;
      g.lastX = e.touches[0].clientX;
      g.lastY = e.touches[0].clientY;
      g.swipeStartX = e.touches[0].clientX;
      g.swipeStartY = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (e.touches.length === 2 && g.startDistance > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const next = Math.min(4, Math.max(1, g.startScale * (Math.hypot(dx, dy) / g.startDistance)));
      setZoomScale(next);
      if (next <= 1.01) setTranslate({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && zoomScale > 1.05) {
      const dx = e.touches[0].clientX - g.lastX;
      const dy = e.touches[0].clientY - g.lastY;
      g.lastX = e.touches[0].clientX;
      g.lastY = e.touches[0].clientY;
      setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (zoomScale <= 1.05 && e.changedTouches.length === 1) {
      const dx = e.changedTouches[0].clientX - g.swipeStartX;
      const dy = e.changedTouches[0].clientY - g.swipeStartY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0) nextGallerySlide();
        else prevGallerySlide();
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoomScale <= 1.05) return;
    e.preventDefault();
    gestureRef.current.dragging = true;
    gestureRef.current.lastX = e.clientX;
    gestureRef.current.lastY = e.clientY;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!gestureRef.current.dragging || zoomScale <= 1.05) return;
    const dx = e.clientX - gestureRef.current.lastX;
    const dy = e.clientY - gestureRef.current.lastY;
    gestureRef.current.lastX = e.clientX;
    gestureRef.current.lastY = e.clientY;
    setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  };

  const handleMouseUp = () => {
    gestureRef.current.dragging = false;
  };

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-5 space-y-6">
      <div className="main-public-showcase text-center space-y-5">
        {/* Office Branding */}
        <div className="space-y-3 pt-1">
          <img
            src={logoSrc}
            alt={officeDisplayName}
            className={`w-24 h-24 rounded-3xl shadow-lg mx-auto ${
              publicState.logoUrl
                ? 'object-contain bg-white p-1.5 border border-[var(--theme-border-soft)]'
                : 'object-cover'
            }`}
          />
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              {officeDisplayName}
            </h2>
            {(publicState.city || officeDisplayAddress) && (
              <p className="text-sm opacity-75 mt-1">
                {[publicState.city, officeDisplayAddress].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          {onBackToDashboard && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="btn-grad-secondary px-4 py-2 text-xs"
              >
                <ArrowRight className="w-4 h-4" />
                <span>{t.backToDashboardBtn}</span>
              </button>
            </div>
          )}
        </div>

        {/* Promotional Banner Carousel — Centered crisp framing for mobile & wide photos */}
        {images.length > 0 && (
          <div className="relative rounded-2xl overflow-hidden border border-[var(--theme-border-soft)] max-w-4xl mx-auto shadow-lg bg-slate-950 h-64 sm:h-80 md:h-[400px]">
            <img
              src={images[imgIndex % images.length]}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-40 pointer-events-none select-none"
            />
            <img
              src={images[imgIndex % images.length]}
              alt={officeDisplayName}
              className="relative z-10 w-full h-full object-contain object-center"
            />
            {texts.length > 0 && (
              <div className="absolute inset-x-0 bottom-0 z-20 pt-8 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 text-white">
                <p className="font-display text-sm sm:text-base font-extrabold">
                  {texts[txtIndex % texts.length]}
                </p>
              </div>
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => (i - 1 + images.length) % images.length)}
                  className="absolute z-20 start-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/55 text-white hover:bg-black/75"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => (i + 1) % images.length)}
                  className="absolute z-20 end-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/55 text-white hover:bg-black/75"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Icon-Only Call Center & Location */}
        {(callCenterWhatsappUrl || hasMap) && (
          <div className="flex items-center justify-center gap-3 pt-1">
            {callCenterWhatsappUrl && (
              <a
                href={callCenterWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
                className="btn-grad-success w-11 h-11 p-0 rounded-2xl inline-flex items-center justify-center"
              >
                <Headset className="w-5 h-5" />
              </a>
            )}
            {hasMap && (
              <a
                href={resolvedMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={locationLabel}
                title={locationTooltip}
                className="btn-grad-info w-11 h-11 p-0 rounded-2xl inline-flex items-center justify-center"
              >
                <MapPin className="w-5 h-5" />
              </a>
            )}
          </div>
        )}

        {/* Contact Phones + Staff Login Below */}
        {(phones.length > 0 || onGoToLogin) && (
          <div className="flex flex-col items-center gap-3 pt-1">
            {phones.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
                {phones.map((ph) => (
                  <a
                    key={ph}
                    href={`tel:${ph}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] font-mono-num font-bold hover:border-[var(--theme-accent-primary)]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[var(--theme-accent-primary)]" />
                    <span>{ph}</span>
                  </a>
                ))}
              </div>
            )}

            {onGoToLogin && (
              <button
                type="button"
                onClick={onGoToLogin}
                className="btn-grad-secondary px-5 py-2.5 text-xs sm:text-sm font-extrabold"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{t.loginTitle}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Framed Available Vehicles Section with Top Name Search & Category Filter */}
      {availableVehicles.length > 0 && (
        <section className="card-custom overflow-hidden border border-[var(--theme-border-soft)] shadow-lg">
          {/* Top Frame Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base sm:text-lg font-extrabold flex items-center gap-2 min-w-0">
              <CarFront className="w-5 h-5 text-[var(--theme-accent-primary)] shrink-0" />
              <span className="truncate">
                {lang === 'en'
                  ? `Available Vehicles (${filtered.length})`
                  : lang === 'ku'
                    ? `تورمبێلێن بەردەست (${filtered.length})`
                    : `السيارات المتاحة (${filtered.length})`}
              </span>
            </h3>
            {(search.trim() !== '' || catFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCatFilter('all');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border border-[var(--theme-border-soft)] hover:bg-[var(--app-surface-muted)]"
              >
                <X className="w-3.5 h-3.5" />
                <span>
                  {lang === 'en' ? 'Clear' : lang === 'ku' ? 'پاقژکرن' : 'مسح الفلتر'}
                </span>
              </button>
            )}
          </div>

          {/* Top Search by Name & Filter by Category Bar */}
          <div className="p-3 sm:p-4 border-b border-[var(--theme-border-soft)] bg-[var(--app-surface)] flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 opacity-50 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Search by vehicle name, model, year...'
                    : lang === 'ku'
                      ? 'لێگەڕيان ب ناڤ، مۆدێل، ڕەنگ...'
                      : 'ابحث باسم السيارة أو الموديل أو اللون...'
                }
                className="hotel-input w-full ps-9 pe-3 text-xs sm:text-sm"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | VehicleCategory)}
              aria-label={t.allCategories}
              className="hotel-select px-3 text-xs sm:text-sm font-bold md:w-56 shrink-0"
            >
              <option value="all">{t.allCategories}</option>
              {(Object.keys(t.vehicleCategoryLabels) as VehicleCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {t.vehicleCategoryLabels[cat]}
                </option>
              ))}
            </select>
          </div>

          {/* Framed Vehicles Grid */}
          <div className="p-3.5 sm:p-5">
            {filtered.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-sm text-[var(--theme-text-muted)]">
                <CarFront className="w-9 h-9 mx-auto opacity-35" />
                <div className="font-bold">
                  {lang === 'en'
                    ? 'No vehicles match your search'
                    : lang === 'ku'
                      ? 'چ تورمبێل ل گۆر لێگەڕيانا تە نينن'
                      : 'لا توجد سيارات مطابقة للبحث'}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((v) => {
                  const photos = getVehicleShowcasePhotos(v);
                  return (
                    <div key={v.id} className="hotel-subtle-box overflow-hidden flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryVehicle(v);
                            setGalleryIndex(0);
                            resetGalleryZoom();
                          }}
                          className="relative w-full h-52 sm:h-56 block overflow-hidden group bg-slate-950"
                        >
                          <img
                            src={photos[0]}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-35 pointer-events-none select-none"
                          />
                          <img
                            src={photos[0]}
                            alt={`${v.make} ${v.model}`}
                            className="relative z-10 w-full h-full object-contain object-center p-1 group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <span className="absolute z-20 bottom-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-black/65 text-white text-[11px] font-bold">
                            {lang === 'en'
                              ? `${photos.length} photos`
                              : lang === 'ku'
                                ? `${photos.length} وێنە`
                                : `${photos.length} صور`}
                          </span>
                        </button>
                        <div className="p-4 space-y-2">
                          <div className="text-[11px] font-bold opacity-70">
                            {t.vehicleCategoryLabels[v.category]} · {v.year}{' '}
                            {v.color ? `· ${v.color}` : ''}
                          </div>
                          <h4 className="font-display text-base font-extrabold">
                            {v.make} {v.model}
                          </h4>
                          <div className="flex flex-wrap items-center gap-3 text-xs opacity-80">
                            <span className="inline-flex items-center gap-1">
                              <Gauge className="w-3.5 h-3.5" />
                              {t.transmissionLabels[v.transmission]}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Fuel className="w-3.5 h-3.5" />
                              {t.fuelLabels[v.fuelType]}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="px-4 py-3 border-t border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] opacity-65">
                            {lang === 'en' ? 'Daily' : lang === 'ku' ? 'ڕۆژانە' : 'يومي'}
                          </div>
                          <div className="font-mono-num text-base font-extrabold text-[var(--theme-accent-primary)]">
                            {formatMoney(v.dailyRate, v.currency || currency)}
                          </div>
                        </div>
                        {primaryPhone && (
                          <a
                            href={buildWhatsappDirectUrl(
                              primaryPhone,
                              lang === 'en'
                                ? `Hello ${officeDisplayName}, I would like to inquire about booking ${v.make} ${v.model} ${v.year}.`
                                : lang === 'ku'
                                  ? `سلاڤ ${officeDisplayName}، من دڤێت پسيارا حەجزكرنا تورمبێلا ${v.make} ${v.model} ${v.year} بكەم.`
                                  : `مرحباً ${officeDisplayName}، أرغب بالاستفسار عن حجز سيارة ${v.make} ${v.model} ${v.year}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-grad-success px-3.5 py-2 text-xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{lang === 'en' ? 'Inquire' : lang === 'ku' ? 'پسياركرن' : 'استفسار'}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Touch & Pinch-to-Zoom Gallery Modal */}
      {galleryVehicle && (
        <div
          className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-md flex flex-col justify-between p-4"
          onClick={() => setGalleryVehicle(null)}
        >
          <div className="flex items-center justify-between text-white" onClick={(e) => e.stopPropagation()}>
            <div className="font-display font-extrabold text-sm sm:text-base">
              {galleryVehicle.make} {galleryVehicle.model} {galleryVehicle.year}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustGalleryZoom(-0.4)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => adjustGalleryZoom(0.4)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setGalleryVehicle(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={zoomStageRef}
            className="touch-zoom-stage flex-1 flex items-center justify-center overflow-hidden relative my-3"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <img
              ref={zoomImgRef}
              src={galleryImages[galleryIndex % Math.max(1, galleryImages.length)]}
              alt={galleryVehicle.model}
              className="max-h-[72vh] max-w-full object-contain rounded-xl transition-transform duration-150 select-none"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevGallerySlide}
                  className="absolute start-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextGallerySlide}
                  className="absolute end-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto pb-1" onClick={(e) => e.stopPropagation()}>
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src.slice(0, 24)}-${idx}`}
                  type="button"
                  onClick={() => {
                    resetGalleryZoom();
                    setGalleryIndex(idx);
                  }}
                  className={`w-14 h-10 rounded-lg overflow-hidden border-2 bg-slate-900 shrink-0 ${
                    idx === galleryIndex ? 'border-white' : 'border-transparent opacity-60'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-contain object-center" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
