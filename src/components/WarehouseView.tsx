import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Edit3,
  Images,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  Currency,
  FuelType,
  OfficeSettings,
  TransmissionType,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
} from '../types/rental';
import {
  createVehicle,
  fetchMediaDataUrl,
  fetchVehicles,
  formatFirestoreActionError,
  removeVehicle,
  saveMediaItem,
  savePublicMediaItem,
  syncPublicShowcase,
  updateVehicle,
} from '../lib/firestoreService';
import {
  compressDataUrl,
  compressImageToDataUrl,
  getVehicleFallbackImage,
  MAX_DOCUMENT_IMAGES,
  MAX_SHOWCASE_IMAGES,
} from '../lib/rentalUtils';
import {
  FUEL_I18N,
  getLocalizedVehicleStatus,
  pickText,
  TRANSMISSION_I18N,
  VEHICLE_CATEGORY_I18N,
} from '../lib/i18nViews';
import { compressImageFile } from '../lib/media';
import { AmountCurrencyComboInput, ComboSelectInput } from './ComboSelectInput';
import { WebcamModal } from './WebcamModal';
import { getAllVehicleMakes, getModelsForMake } from '../lib/vehicleCatalog';
import { SectionBackButton } from './ShellComponents';

const COLOR_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['أبيض', 'أسود', 'فضي', 'رمادي', 'أزرق', 'أحمر', 'زيتوني', 'لؤلؤي', 'ذهبي', 'كحلي'],
  ku: ['سپی', 'ڕەش', 'زیوی', 'بۆر', 'شین', 'سور', 'زەیتونی', 'پێرڵ', 'زێڕین', 'نیلی'],
  en: ['White', 'Black', 'Silver', 'Gray', 'Blue', 'Red', 'Olive', 'Pearl', 'Gold', 'Navy'],
};
const MODEL_YEAR_PRESETS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];
const FUEL_LEVEL_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['10 لتر', '20 لتر', '30 لتر', '40 لتر', '50 لتر', '60 لتر', '70 لتر', '80 لتر'],
  ku: ['10 لیتر', '20 لیتر', '30 لیتر', '40 لیتر', '50 لیتر', '60 لیتر', '70 لیتر', '80 لیتر'],
  en: ['10 L', '20 L', '30 L', '40 L', '50 L', '60 L', '70 L', '80 L'],
};

const WAREHOUSE_TEXT: Record<
  AppLanguage,
  {
    formEditTitle: string;
    formAddTitle: string;
    cancelEdit: string;
    regNoLabel: string;
    regNoPh: string;
    brandLabel: string;
    brandPh: string;
    groupLabel: string;
    groupPhChoose: string;
    groupPhDefault: string;
    colorLabel: string;
    colorPh: string;
    yearLabel: string;
    yearPh: string;
    valueLabel: string;
    valuePh: string;
    chassisLabel: string;
    kmLabel: string;
    fuelLabel: string;
    fuelPh: string;
    regCardLabel: string;
    dailyRateLabel: string;
    statusLabel: string;
    codeLabel: string;
    codePh: string;
    categoryLabel: string;
    transmissionLabel: string;
    fuelTypeLabel: string;
    docsHeader: string;
    frontRegLabel: string;
    backRegLabel: string;
    frontAlt: string;
    backAlt: string;
    deleteImg: string;
    uploadFront: string;
    uploadBack: string;
    cameraBtn: string;
    webcamFront: string;
    webcamBack: string;
    webcamShowcase: string;
    showcaseHeader: string;
    showcaseHint: string;
    uploadPhotos: string;
    showcaseDrop: string;
    primaryBadge: string;
    setPrimaryTitle: string;
    removePhotoTitle: string;
    notesLabel: string;
    saving: string;
    saveChanges: string;
    addVehicleBtn: string;
    resetBtn: string;
    searchPh: string;
    filterAll: string;
    filterAvailable: string;
    filterRented: string;
    filterBooked: string;
    filterCleaning: string;
    filterMaintenance: string;
    thPlate: string;
    thVehicle: string;
    thColorYear: string;
    thDailyRate: string;
    thStatus: string;
    thActions: string;
    emptyList: string;
    showcaseCountLabel: string;
    editTitle: string;
    deleteTitle: string;
    deleteBlockedTitle: string;
    deleteModalTitle: string;
    deleteConfirmPrefix: string;
    deleteConfirmSuffix: string;
    cancel: string;
    deleteForever: string;
    errImgProcess: string;
    errMaxShowcase: string;
    errShowcaseProcess: string;
    errRequiredFields: string;
    errDuplicatePlate: string;
    updatedToast: string;
    addedToast: string;
    saveErr: string;
    deletedToast: string;
    deleteErr: string;
  }
> = {
  ar: {
    formEditTitle: 'تعديل مركبة',
    formAddTitle: 'إضافة مركبة',
    cancelEdit: 'إلغاء',
    regNoLabel: 'رقم اللوحة *',
    regNoPh: '22-S 21322',
    brandLabel: 'الماركة *',
    brandPh: 'Toyota, Kia...',
    groupLabel: 'الموديل',
    groupPhChoose: 'اختر',
    groupPhDefault: 'Camry / Sportage',
    colorLabel: 'اللون',
    colorPh: 'أبيض / أسود',
    yearLabel: 'السنة',
    yearPh: '2025',
    valueLabel: 'القيمة والعملة',
    valuePh: '29500',
    chassisLabel: 'الشاصي',
    kmLabel: 'العداد (Km)',
    fuelLabel: 'الوقود (لتر)',
    fuelPh: '40 لتر',
    regCardLabel: 'رقم السنوية',
    dailyRateLabel: 'الأجرة اليومية',
    statusLabel: 'الحالة',
    codeLabel: 'الرمز',
    codePh: 'C-101',
    categoryLabel: 'الفئة',
    transmissionLabel: 'القير',
    fuelTypeLabel: 'الوقود',
    docsHeader: `السنوية (حد أقصى ${MAX_DOCUMENT_IMAGES})`,
    frontRegLabel: 'أمامي',
    backRegLabel: 'خلفي',
    frontAlt: 'الأمامية',
    backAlt: 'الخلفية',
    deleteImg: 'حذف',
    uploadFront: 'رفع أمامي',
    uploadBack: 'رفع خلفي',
    cameraBtn: 'كاميرا',
    webcamFront: 'تصوير أمامي',
    webcamBack: 'تصوير خلفي',
    webcamShowcase: 'تصوير السيارة',
    showcaseHeader: `صور العرض (حد أقصى ${MAX_SHOWCASE_IMAGES})`,
    showcaseHint: 'تظهر للزوار في المعرض.',
    uploadPhotos: 'رفع صور',
    showcaseDrop: `اضغط لرفع حتى ${MAX_SHOWCASE_IMAGES} صور`,
    primaryBadge: 'رئيسية',
    setPrimaryTitle: 'تعيين رئيسية',
    removePhotoTitle: 'حذف',
    notesLabel: 'ملاحظات',
    saving: 'حفظ...',
    saveChanges: 'حفظ',
    addVehicleBtn: 'إضافة مركبة',
    resetBtn: 'تفريغ',
    searchPh: 'بحث...',
    filterAll: 'الكل',
    filterAvailable: 'متاحة',
    filterRented: 'مؤجرة',
    filterBooked: 'محجوزة',
    filterCleaning: 'غسيل',
    filterMaintenance: 'صيانة',
    thPlate: 'اللوحة',
    thVehicle: 'المركبة',
    thColorYear: 'اللون / السنة',
    thDailyRate: 'اليومي',
    thStatus: 'الحالة',
    thActions: 'إجراء',
    emptyList: 'لا توجد مركبات.',
    showcaseCountLabel: 'صور',
    editTitle: 'تعديل',
    deleteTitle: 'حذف',
    deleteBlockedTitle: 'مركبة مؤجرة حالياً',
    deleteModalTitle: 'حذف المركبة',
    deleteConfirmPrefix: 'حذف المركبة',
    deleteConfirmSuffix: '؟ لا يمكن التراجع.',
    cancel: 'إلغاء',
    deleteForever: 'حذف',
    errImgProcess: 'تعذر معالجة الصورة',
    errMaxShowcase: `الحد الأقصى ${MAX_SHOWCASE_IMAGES} صور`,
    errShowcaseProcess: 'تعذر معالجة الصور',
    errRequiredFields: 'أدخل اللوحة والماركة',
    errDuplicatePlate: 'اللوحة مسجلة مسبقاً',
    updatedToast: 'تم التحديث',
    addedToast: 'تمت الإضافة',
    saveErr: 'تعذر الحفظ',
    deletedToast: 'تم الحذف',
    deleteErr: 'تعذر الحذف',
  },
  ku: {
    formEditTitle: 'گوهۆڕينا تورمبێلێ',
    formAddTitle: 'زێدەكرنا تورمبێلێ',
    cancelEdit: 'پاشگەزبوون',
    regNoLabel: 'ژمارا تابلۆيێ *',
    regNoPh: '22-S 21322',
    brandLabel: 'ماركە *',
    brandPh: 'Toyota, Kia...',
    groupLabel: 'مۆدێل',
    groupPhChoose: 'هەلبژێرە',
    groupPhDefault: 'Camry / Sportage',
    colorLabel: 'ڕەنگ',
    colorPh: 'سپی / ڕەش',
    yearLabel: 'ساڵ',
    yearPh: '2025',
    valueLabel: 'بها و دراڤ',
    valuePh: '29500',
    chassisLabel: 'شاسی',
    kmLabel: 'عەداد (Km)',
    fuelLabel: 'پانزین (لیتر)',
    fuelPh: '40 لیتر',
    regCardLabel: 'ژمارا ساڵیانێ',
    dailyRateLabel: 'كرێيا ڕۆژانە',
    statusLabel: 'رەوش',
    codeLabel: 'كۆد',
    codePh: 'C-101',
    categoryLabel: 'جۆر',
    transmissionLabel: 'گێڕ',
    fuelTypeLabel: 'سوتەمەنی',
    docsHeader: `ساڵيانە (هەتا ${MAX_DOCUMENT_IMAGES})`,
    frontRegLabel: 'پێشی',
    backRegLabel: 'پشتی',
    frontAlt: 'پێشی',
    backAlt: 'پشتی',
    deleteImg: 'ژێبرن',
    uploadFront: 'باركرنا پێشى',
    uploadBack: 'باركرنا پشتى',
    cameraBtn: 'كامێرا',
    webcamFront: 'وێنێ پێشی',
    webcamBack: 'وێنێ پشتی',
    webcamShowcase: 'وێنێ تورمبێلێ',
    showcaseHeader: `وێنێن پێشاندانێ (هەتا ${MAX_SHOWCASE_IMAGES})`,
    showcaseHint: 'بۆ سەرەدانكەران ديار دبن.',
    uploadPhotos: 'باركرنا وێنان',
    showcaseDrop: `کلیک بکە بۆ هەتا ${MAX_SHOWCASE_IMAGES} وێنان`,
    primaryBadge: 'سەرەکی',
    setPrimaryTitle: 'سەرەکی',
    removePhotoTitle: 'ژێبرن',
    notesLabel: 'تێبینی',
    saving: 'پاراستن...',
    saveChanges: 'پاراستن',
    addVehicleBtn: 'زێدەكرنا تورمبێلێ',
    resetBtn: 'ڤالاکرن',
    searchPh: 'لێگەڕيان...',
    filterAll: 'هەمی',
    filterAvailable: 'بەردەست',
    filterRented: 'ب كرێ',
    filterBooked: 'حەجز',
    filterCleaning: 'شويشتن',
    filterMaintenance: 'صيانە',
    thPlate: 'تابلۆ',
    thVehicle: 'تورمبێل',
    thColorYear: 'ڕەنگ / ساڵ',
    thDailyRate: 'ڕۆژانە',
    thStatus: 'رەوش',
    thActions: 'كار',
    emptyList: 'چ تورمبێل نينن.',
    showcaseCountLabel: 'وێنە',
    editTitle: 'گوهۆڕین',
    deleteTitle: 'ژێبرن',
    deleteBlockedTitle: 'نوكە يا ب كرێدايە',
    deleteModalTitle: 'ژێبرنا تورمبێلێ',
    deleteConfirmPrefix: 'ژێبرنا تورمبێلا',
    deleteConfirmSuffix: '؟ ناهێتە زڤڕاندن.',
    cancel: 'پاشگەزبوون',
    deleteForever: 'ژێبرن',
    errImgProcess: 'وێنە نەهاتە وەرگرتن',
    errMaxShowcase: `هەتا ${MAX_SHOWCASE_IMAGES} وێنان`,
    errShowcaseProcess: 'وێنە نەهاتنە وەرگرتن',
    errRequiredFields: 'تابلۆ و ماركێ بنڤيسە',
    errDuplicatePlate: 'ئەڤ تابلۆيە تۆماركريە',
    updatedToast: 'هاتە نویکرن',
    addedToast: 'هاتە زێدەکرن',
    saveErr: 'نەهاتە پاراستن',
    deletedToast: 'هاتە ژێبرن',
    deleteErr: 'نەهاتە ژێبرن',
  },
  en: {
    formEditTitle: 'Edit Vehicle',
    formAddTitle: 'Add Vehicle',
    cancelEdit: 'Cancel',
    regNoLabel: 'Plate # *',
    regNoPh: '22-S 21322',
    brandLabel: 'Make *',
    brandPh: 'Toyota, Kia...',
    groupLabel: 'Model',
    groupPhChoose: 'Select',
    groupPhDefault: 'Camry / Sportage',
    colorLabel: 'Color',
    colorPh: 'White / Black',
    yearLabel: 'Year',
    yearPh: '2025',
    valueLabel: 'Value & Currency',
    valuePh: '29500',
    chassisLabel: 'VIN / Chassis',
    kmLabel: 'Odometer (Km)',
    fuelLabel: 'Fuel (L)',
    fuelPh: '40 L',
    regCardLabel: 'Reg. Card #',
    dailyRateLabel: 'Daily Rate',
    statusLabel: 'Status',
    codeLabel: 'Code',
    codePh: 'C-101',
    categoryLabel: 'Category',
    transmissionLabel: 'Gearbox',
    fuelTypeLabel: 'Fuel Type',
    docsHeader: `Reg. Photos (Max ${MAX_DOCUMENT_IMAGES})`,
    frontRegLabel: 'Front',
    backRegLabel: 'Back',
    frontAlt: 'Front',
    backAlt: 'Back',
    deleteImg: 'Remove',
    uploadFront: 'Upload Front',
    uploadBack: 'Upload Back',
    cameraBtn: 'Camera',
    webcamFront: 'Front Reg.',
    webcamBack: 'Back Reg.',
    webcamShowcase: 'Vehicle Photo',
    showcaseHeader: `Gallery (Max ${MAX_SHOWCASE_IMAGES})`,
    showcaseHint: 'Shown to visitors in showcase.',
    uploadPhotos: 'Upload',
    showcaseDrop: `Upload up to ${MAX_SHOWCASE_IMAGES} photos`,
    primaryBadge: 'Main',
    setPrimaryTitle: 'Set main',
    removePhotoTitle: 'Delete',
    notesLabel: 'Notes',
    saving: 'Saving...',
    saveChanges: 'Save',
    addVehicleBtn: 'Add Vehicle',
    resetBtn: 'Clear',
    searchPh: 'Search...',
    filterAll: 'All',
    filterAvailable: 'Available',
    filterRented: 'Rented',
    filterBooked: 'Booked',
    filterCleaning: 'Prep',
    filterMaintenance: 'Service',
    thPlate: 'Plate',
    thVehicle: 'Vehicle',
    thColorYear: 'Color / Year',
    thDailyRate: 'Daily',
    thStatus: 'Status',
    thActions: 'Action',
    emptyList: 'No vehicles.',
    showcaseCountLabel: 'Gallery',
    editTitle: 'Edit',
    deleteTitle: 'Delete',
    deleteBlockedTitle: 'Currently rented',
    deleteModalTitle: 'Delete Vehicle',
    deleteConfirmPrefix: 'Delete vehicle',
    deleteConfirmSuffix: '? Cannot be undone.',
    cancel: 'Cancel',
    deleteForever: 'Delete',
    errImgProcess: 'Image error',
    errMaxShowcase: `Max ${MAX_SHOWCASE_IMAGES} photos`,
    errShowcaseProcess: 'Photo upload failed',
    errRequiredFields: 'Enter plate and make',
    errDuplicatePlate: 'Plate already exists',
    updatedToast: 'Updated',
    addedToast: 'Added',
    saveErr: 'Save failed',
    deletedToast: 'Deleted',
    deleteErr: 'Delete failed',
  },
};

function parseValueAndCurrency(raw: string | undefined, fallback: Currency): { amount: string; currency: Currency } {
  const clean = (raw || '').trim();
  if (!clean) return { amount: '', currency: fallback };
  const match = clean.match(/\b(IQD)\b|([$€£])/);
  const foundCur = (match ? (match[1] || match[2]) : fallback) as Currency;
  const amount = clean.replace(/\bIQD\b|[$€£]/g, '').trim();
  return { amount, currency: foundCur };
}

interface WarehouseViewProps {
  uid: string;
  office?: OfficeSettings | null;
  vehicles: Vehicle[];
  lang?: AppLanguage;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

type ShowcaseSlot = {
  mediaId: string;
  url: string;
};

const emptyForm = {
  code: '',
  regNo: '',
  brand: '',
  group: '',
  color: '',
  modelYear: '',
  category: 'sedan' as VehicleCategory,
  transmission: 'automatic' as TransmissionType,
  fuelType: 'petrol' as FuelType,
  vehicleValue: '',
  chassisNo: '',
  registrationNo: '',
  registrationExpiry: '',
  currentKm: '',
  currentFuel: '',
  defaultDailyRate: '',
  defaultCurrency: '$' as Currency,
  notes: '',
  status: 'available' as VehicleStatus,
};

export const WarehouseView: React.FC<WarehouseViewProps> = ({
  uid,
  office,
  vehicles,
  lang = 'ar',
  onRefresh,
  onNotify,
  onBackToDashboard,
}) => {
  const t = pickText(lang, WAREHOUSE_TEXT);
  const colorPresets = pickText(lang, COLOR_PRESETS_I18N);
  const fuelPresets = pickText(lang, FUEL_LEVEL_PRESETS_I18N);
  const categoryLabels = VEHICLE_CATEGORY_I18N[lang];
  const transmissionLabels = TRANSMISSION_I18N[lang];
  const fuelLabels = FUEL_I18N[lang];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VehicleStatus>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [vehicleValueCurrency, setVehicleValueCurrency] = useState<Currency>(office?.currency || '$');
  const [frontPreview, setFrontPreview] = useState('');
  const [backPreview, setBackPreview] = useState('');
  const [frontChanged, setFrontChanged] = useState(false);
  const [backChanged, setBackChanged] = useState(false);
  const [existingFrontId, setExistingFrontId] = useState('');
  const [existingBackId, setExistingBackId] = useState('');
  const [showcaseSlots, setShowcaseSlots] = useState<ShowcaseSlot[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [webcamSlot, setWebcamSlot] = useState<'front' | 'back' | 'showcase' | null>(null);

  const makeOptions = useMemo(() => getAllVehicleMakes(), []);

  const modelOptions = useMemo(
    () => getModelsForMake(form.brand),
    [form.brand]
  );

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.regNo.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        (v.group || '').toLowerCase().includes(q) ||
        (v.color || '').toLowerCase().includes(q) ||
        (v.modelYear || '').toLowerCase().includes(q)
      );
    });
  }, [vehicles, search, statusFilter]);

  useEffect(() => {
    if (!editingId) return;
    let mounted = true;
    async function loadImages() {
      const [fUrl, bUrl] = await Promise.all([
        existingFrontId ? fetchMediaDataUrl(uid, existingFrontId) : Promise.resolve(''),
        existingBackId ? fetchMediaDataUrl(uid, existingBackId) : Promise.resolve(''),
      ]);
      if (mounted) {
        setFrontPreview(fUrl);
        setBackPreview(bUrl);
      }
    }
    void loadImages();
    return () => {
      mounted = false;
    };
  }, [editingId, existingFrontId, existingBackId, uid]);

  const handleReset = () => {
    setEditingId(null);
    setForm({ ...emptyForm, defaultCurrency: office?.currency || '$' });
    setVehicleValueCurrency(office?.currency || '$');
    setFrontPreview('');
    setBackPreview('');
    setFrontChanged(false);
    setBackChanged(false);
    setExistingFrontId('');
    setExistingBackId('');
    setShowcaseSlots([]);
  };

  const handleSelectEdit = (v: Vehicle) => {
    const parsedVal = parseValueAndCurrency(v.vehicleValue, v.defaultCurrency || office?.currency || '$');
    setEditingId(v.id);
    setVehicleValueCurrency(parsedVal.currency);
    setForm({
      code: v.code || '',
      regNo: v.regNo,
      brand: v.brand,
      group: v.group || '',
      color: v.color || '',
      modelYear: v.modelYear || '',
      category: v.category || 'sedan',
      transmission: v.transmission || 'automatic',
      fuelType: v.fuelType || 'petrol',
      vehicleValue: parsedVal.amount,
      chassisNo: v.chassisNo || '',
      registrationNo: v.registrationNo || '',
      registrationExpiry: v.registrationExpiry || '',
      currentKm: v.currentKm || '',
      currentFuel: v.currentFuel || '',
      defaultDailyRate: v.defaultDailyRate ? String(v.defaultDailyRate) : '',
      defaultCurrency: v.defaultCurrency || '$',
      notes: v.notes || '',
      status: v.status,
    });
    setExistingFrontId(v.frontRegMediaId || '');
    setExistingBackId(v.backRegMediaId || '');
    setFrontPreview('');
    setBackPreview('');
    setFrontChanged(false);
    setBackChanged(false);
    const urls = (v.showcaseImages || []).slice(0, MAX_SHOWCASE_IMAGES);
    const ids = (v.showcaseMediaIds || []).slice(0, MAX_SHOWCASE_IMAGES);
    setShowcaseSlots(
      urls.map((url, idx) => ({ url, mediaId: ids[idx] || '' })).filter((x) => Boolean(x.url))
    );
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'front' | 'back'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      if (side === 'front') {
        setFrontPreview(compressed);
        setFrontChanged(true);
      } else {
        setBackPreview(compressed);
        setBackChanged(true);
      }
    } catch {
      onNotify(t.errImgProcess, 'error');
    }
    e.target.value = '';
  };

  const handleShowcaseFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = MAX_SHOWCASE_IMAGES - showcaseSlots.length;
    if (remaining <= 0) {
      onNotify(t.errMaxShowcase, 'error');
      e.target.value = '';
      return;
    }
    try {
      const selected = Array.from(files).slice(0, remaining);
      const compressedList = await Promise.all(
        selected.map((file) => compressImageToDataUrl(file, 1280, 220000))
      );
      setShowcaseSlots((prev) => [
        ...prev,
        ...compressedList.map((url) => ({ mediaId: '', url })),
      ].slice(0, MAX_SHOWCASE_IMAGES));
    } catch {
      onNotify(t.errShowcaseProcess, 'error');
    }
    e.target.value = '';
  };

  const handleWebcamCapture = async (dataUrl: string) => {
    const target = webcamSlot;
    setWebcamSlot(null);
    if (!target || !dataUrl) return;
    try {
      if (target === 'front') {
        const compressed = await compressDataUrl(dataUrl, 640, 28000);
        setFrontPreview(compressed);
        setFrontChanged(true);
      } else if (target === 'back') {
        const compressed = await compressDataUrl(dataUrl, 640, 28000);
        setBackPreview(compressed);
        setBackChanged(true);
      } else if (target === 'showcase') {
        if (showcaseSlots.length >= MAX_SHOWCASE_IMAGES) {
          onNotify(t.errMaxShowcase, 'error');
          return;
        }
        const compressed = await compressDataUrl(dataUrl, 1280, 220000);
        setShowcaseSlots((prev) => [...prev, { mediaId: '', url: compressed }].slice(0, MAX_SHOWCASE_IMAGES));
      }
    } catch {
      onNotify(t.errImgProcess, 'error');
    }
  };

  const handleSetPrimaryShowcase = (index: number) => {
    if (index <= 0 || index >= showcaseSlots.length) return;
    setShowcaseSlots((prev) => {
      const target = prev[index];
      return [target, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleRemoveShowcase = (index: number) => {
    setShowcaseSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.regNo.trim() || !form.brand.trim()) {
      onNotify(t.errRequiredFields, 'error');
      return;
    }

    const duplicate = vehicles.find(
      (v) => v.regNo.trim().toLowerCase() === form.regNo.trim().toLowerCase() && v.id !== editingId
    );
    if (duplicate) {
      onNotify(t.errDuplicatePlate, 'error');
      return;
    }

    setSaving(true);
    try {
      let frontMediaId = existingFrontId;
      let backMediaId = existingBackId;

      if (frontChanged) {
        frontMediaId = frontPreview ? await saveMediaItem(uid, 'vehicle_front', frontPreview) : '';
      }
      if (backChanged) {
        backMediaId = backPreview ? await saveMediaItem(uid, 'vehicle_back', backPreview) : '';
      }

      const resolvedShowcaseMediaIds: string[] = [];
      const resolvedShowcaseUrls: string[] = [];
      for (const slot of showcaseSlots.slice(0, MAX_SHOWCASE_IMAGES)) {
        if (slot.mediaId) {
          resolvedShowcaseMediaIds.push(slot.mediaId);
          resolvedShowcaseUrls.push(slot.url);
        } else if (slot.url) {
          const newId = await savePublicMediaItem(uid, 'vehicle_showcase', slot.url);
          resolvedShowcaseMediaIds.push(newId);
          resolvedShowcaseUrls.push(slot.url);
        }
      }

      const payload = {
        code: form.code.trim(),
        regNo: form.regNo.trim(),
        brand: form.brand.trim(),
        group: form.group.trim(),
        color: form.color.trim(),
        modelYear: form.modelYear.trim(),
        category: form.category,
        transmission: form.transmission,
        fuelType: form.fuelType,
        vehicleValue: form.vehicleValue.trim()
          ? /\b(IQD)\b|[$€£]/.test(form.vehicleValue.trim())
            ? form.vehicleValue.trim()
            : `${form.vehicleValue.trim()} ${vehicleValueCurrency}`
          : '',
        chassisNo: form.chassisNo.trim(),
        registrationNo: form.registrationNo.trim(),
        registrationExpiry: form.registrationExpiry.trim(),
        currentKm: form.currentKm.trim(),
        currentFuel: form.currentFuel.trim(),
        defaultDailyRate: form.defaultDailyRate ? Number(form.defaultDailyRate) : 0,
        defaultCurrency: form.defaultCurrency,
        notes: form.notes.trim(),
        frontRegMediaId: frontMediaId,
        backRegMediaId: backMediaId,
        showcaseMediaIds: resolvedShowcaseMediaIds,
        showcaseImages: resolvedShowcaseUrls,
        imageUrl: resolvedShowcaseUrls[0] || undefined,
        status: editingId ? form.status : ('available' as VehicleStatus),
      };

      if (editingId) {
        const baseVehicle = vehicles.find((x) => x.id === editingId);
        await updateVehicle(uid, editingId, payload, baseVehicle);
        onNotify(t.updatedToast);
      } else {
        await createVehicle(uid, payload);
        onNotify(t.addedToast);
      }

      if (office) {
        const freshVehicles = await fetchVehicles(uid);
        await syncPublicShowcase(uid, office, freshVehicles).catch(() => undefined);
      }

      handleReset();
      await onRefresh();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.saveErr), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeVehicle(uid, deleteTarget.id);
      if (editingId === deleteTarget.id) handleReset();
      if (office) {
        const freshVehicles = await fetchVehicles(uid);
        await syncPublicShowcase(uid, office, freshVehicles).catch(() => undefined);
      }
      setDeleteTarget(null);
      onNotify(t.deletedToast);
      await onRefresh();
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.deleteErr), 'error');
    }
  };

  const renderStatusLabel = (status: VehicleStatus) => {
    const label = getLocalizedVehicleStatus(status, lang);
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {label}
          </span>
        );
      case 'rented':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
            <Car className="w-3.5 h-3.5" />
            {label}
          </span>
        );
      case 'booked':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            {label}
          </span>
        );
      case 'cleaning':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
            <Clock className="w-3.5 h-3.5" />
            {label}
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Wrench className="w-3.5 h-3.5" />
            {label}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {onBackToDashboard && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--theme-heading)] flex items-center gap-2">
            <Car className="w-5 h-5 text-[var(--theme-accent-primary)]" />
            <span>{pickText(lang, { ar: 'المستودع والمركبات', ku: 'کۆگا و ئۆتۆمبێلەکان', en: 'Warehouse & Fleet' })}</span>
          </h2>
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      )}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Form Column */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-5 card-custom p-4 sm:p-5 space-y-5 min-w-0"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--theme-border-soft)]">
          <h2 className="text-base font-bold text-[var(--theme-heading)]">
            {editingId ? t.formEditTitle : t.formAddTitle}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)] inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              {t.cancelEdit}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
              {t.regNoLabel}
            </label>
            <input
              type="text"
              required
              value={form.regNo}
              onChange={(e) => setForm((f) => ({ ...f, regNo: e.target.value }))}
              placeholder={t.regNoPh}
              className="hotel-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">
              {t.brandLabel}
            </label>
            <ComboSelectInput
              required
              value={form.brand}
              onChange={(val) =>
                setForm((f) => {
                  const nextModels = getModelsForMake(val);
                  const keepGroup =
                    nextModels.length === 0 ||
                    nextModels.some((m) => m.toLowerCase() === f.group.trim().toLowerCase());
                  return { ...f, brand: val, group: keepGroup ? f.group : '' };
                })
              }
              options={makeOptions}
              placeholder={t.brandPh}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.groupLabel}</label>
            <ComboSelectInput
              value={form.group}
              onChange={(val) => setForm((f) => ({ ...f, group: val }))}
              options={modelOptions}
              placeholder={
                modelOptions.length > 0
                  ? `${t.groupPhChoose} (${modelOptions.slice(0, 2).join(' / ')})`
                  : t.groupPhDefault
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.colorLabel}</label>
            <ComboSelectInput
              value={form.color}
              onChange={(val) => setForm((f) => ({ ...f, color: val }))}
              options={colorPresets}
              placeholder={t.colorPh}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.yearLabel}</label>
            <ComboSelectInput
              value={form.modelYear}
              onChange={(val) => setForm((f) => ({ ...f, modelYear: val }))}
              options={MODEL_YEAR_PRESETS}
              placeholder={t.yearPh}
              inputClassName="font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.valueLabel}</label>
            <AmountCurrencyComboInput
              amount={form.vehicleValue}
              onAmountChange={(val) => setForm((f) => ({ ...f, vehicleValue: val }))}
              currency={vehicleValueCurrency}
              onCurrencyChange={setVehicleValueCurrency}
              placeholder={t.valuePh}
              ariaLabel={t.valueLabel}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.chassisLabel}</label>
            <input
              type="text"
              value={form.chassisNo}
              onChange={(e) => setForm((f) => ({ ...f, chassisNo: e.target.value }))}
              className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.kmLabel}</label>
            <input
              type="text"
              value={form.currentKm}
              onChange={(e) => setForm((f) => ({ ...f, currentKm: e.target.value }))}
              placeholder="0"
              className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.fuelLabel}</label>
            <ComboSelectInput
              value={form.currentFuel}
              onChange={(val) => setForm((f) => ({ ...f, currentFuel: val }))}
              options={fuelPresets}
              placeholder={t.fuelPh}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.regCardLabel}</label>
            <input
              type="text"
              value={form.registrationNo}
              onChange={(e) => setForm((f) => ({ ...f, registrationNo: e.target.value }))}
              className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.dailyRateLabel}</label>
            <AmountCurrencyComboInput
              amount={form.defaultDailyRate}
              onAmountChange={(val) => setForm((f) => ({ ...f, defaultDailyRate: val }))}
              currency={form.defaultCurrency}
              onCurrencyChange={(c) => setForm((f) => ({ ...f, defaultCurrency: c }))}
              placeholder="35"
              ariaLabel={t.dailyRateLabel}
            />
          </div>

          {editingId !== null && (
            <div>
              <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.statusLabel}</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as VehicleStatus }))
                }
                disabled={form.status === 'rented'}
                className="hotel-select w-full px-3 py-2 text-sm disabled:opacity-60"
              >
                <option value="available">{getLocalizedVehicleStatus('available', lang)}</option>
                <option value="booked">{getLocalizedVehicleStatus('booked', lang)}</option>
                <option value="cleaning">{getLocalizedVehicleStatus('cleaning', lang)}</option>
                <option value="maintenance">{getLocalizedVehicleStatus('maintenance', lang)}</option>
                {form.status === 'rented' && <option value="rented">{getLocalizedVehicleStatus('rented', lang)}</option>}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.codeLabel}</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder={t.codePh}
              className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.categoryLabel}</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as VehicleCategory }))}
              className="hotel-select w-full px-3 py-2 text-sm"
            >
              {Object.entries(categoryLabels).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.transmissionLabel}</label>
            <select
              value={form.transmission}
              onChange={(e) =>
                setForm((f) => ({ ...f, transmission: e.target.value as TransmissionType }))
              }
              className="hotel-select w-full px-3 py-2 text-sm"
            >
              {Object.entries(transmissionLabels).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.fuelTypeLabel}</label>
            <select
              value={form.fuelType}
              onChange={(e) => setForm((f) => ({ ...f, fuelType: e.target.value as FuelType }))}
              className="hotel-select w-full px-3 py-2 text-sm"
            >
              {Object.entries(fuelLabels).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Container 1: Registration Front / Back Documents (Max 2) */}
        <div className="pt-3 border-t border-[var(--theme-border-soft)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.docsHeader}</span>
            </div>
            <span className="text-[11px] font-mono-num opacity-70">
              {(frontPreview ? 1 : 0) + (backPreview ? 1 : 0)}/{MAX_DOCUMENT_IMAGES}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--theme-text-muted)] mb-1">
                {t.frontRegLabel}
              </label>
              <div className={`hotel-subtle-box border-dashed text-center overflow-hidden ${frontPreview ? 'p-0' : 'p-2.5 space-y-2'}`}>
                {frontPreview ? (
                  <div className="relative bg-slate-50 dark:bg-slate-900/40 p-1">
                    <img
                      src={frontPreview}
                      alt={t.frontAlt}
                      className="aspect-[85.6/53.98] max-h-36 w-full object-contain block mx-auto"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setFrontPreview('');
                        setFrontChanged(true);
                      }}
                      className="absolute top-1.5 end-1.5 px-2 py-0.5 rounded-md bg-rose-600/90 text-white text-[11px] font-bold shadow"
                    >
                      {t.deleteImg}
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="cursor-pointer flex flex-col items-center justify-center py-2 text-xs text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]">
                      <Upload className="w-4 h-4 mb-1 opacity-60" />
                      <span>{t.uploadFront}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleFileChange(e, 'front')}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setWebcamSlot('front')}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-bold bg-[var(--app-surface)] border border-[var(--theme-border-soft)] hover:border-[var(--theme-accent-primary)]"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.cameraBtn}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--theme-text-muted)] mb-1">
                {t.backRegLabel}
              </label>
              <div className={`hotel-subtle-box border-dashed text-center overflow-hidden ${backPreview ? 'p-0' : 'p-2.5 space-y-2'}`}>
                {backPreview ? (
                  <div className="relative bg-slate-50 dark:bg-slate-900/40 p-1">
                    <img
                      src={backPreview}
                      alt={t.backAlt}
                      className="aspect-[85.6/53.98] max-h-36 w-full object-contain block mx-auto"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setBackPreview('');
                        setBackChanged(true);
                      }}
                      className="absolute top-1.5 end-1.5 px-2 py-0.5 rounded-md bg-rose-600/90 text-white text-[11px] font-bold shadow"
                    >
                      {t.deleteImg}
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="cursor-pointer flex flex-col items-center justify-center py-2 text-xs text-[var(--theme-text-muted)] hover:text-[var(--theme-text-main)]">
                      <Upload className="w-4 h-4 mb-1 opacity-60" />
                      <span>{t.uploadBack}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleFileChange(e, 'back')}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setWebcamSlot('back')}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-bold bg-[var(--app-surface)] border border-[var(--theme-border-soft)] hover:border-[var(--theme-accent-primary)]"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.cameraBtn}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Container 2: Customer Showcase Photos (Max 5) */}
        <div className="pt-3 border-t border-[var(--theme-border-soft)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--theme-accent-primary)]">
                <Images className="w-4 h-4 shrink-0" />
                <span>{t.showcaseHeader}</span>
              </div>
              <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">
                {t.showcaseHint}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={showcaseSlots.length >= MAX_SHOWCASE_IMAGES}
                onClick={() => setWebcamSlot('showcase')}
                className="btn-grad-teal px-3 py-1.5 text-xs shrink-0 disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{t.cameraBtn}</span>
              </button>
              <label
                className={`btn-grad-info px-3 py-1.5 text-xs cursor-pointer shrink-0 ${
                  showcaseSlots.length >= MAX_SHOWCASE_IMAGES ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {t.uploadPhotos} ({showcaseSlots.length}/{MAX_SHOWCASE_IMAGES})
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={showcaseSlots.length >= MAX_SHOWCASE_IMAGES}
                  className="hidden"
                  onChange={(e) => void handleShowcaseFilesChange(e)}
                />
              </label>
            </div>
          </div>

          {showcaseSlots.length === 0 ? (
            <label className="hotel-subtle-box border-dashed p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[var(--theme-accent-primary)] transition-colors">
              <Images className="w-5 h-5 mb-1 opacity-60" />
              <span className="text-xs font-semibold text-[var(--theme-text-muted)]">
                {t.showcaseDrop}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleShowcaseFilesChange(e)}
              />
            </label>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {showcaseSlots.map((slot, idx) => (
                <div
                  key={`${slot.mediaId || 'new'}-${idx}`}
                  className="relative rounded-xl overflow-hidden border border-[var(--theme-border-soft)] bg-slate-950/90 group"
                >
                  <img
                    src={slot.url}
                    alt={`${t.showcaseCountLabel} ${idx + 1}`}
                    className="w-full h-24 sm:h-28 object-contain object-center p-1"
                  />
                  {idx === 0 ? (
                    <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">
                      {t.primaryBadge}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryShowcase(idx)}
                      title={t.setPrimaryTitle}
                      className="absolute top-1 start-1 p-1 rounded bg-slate-900/75 text-amber-300 hover:bg-slate-900"
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveShowcase(idx)}
                    title={t.removePhotoTitle}
                    className="absolute top-1 end-1 p-1 rounded bg-rose-600 text-white hover:bg-rose-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--theme-text-muted)] mb-1">{t.notesLabel}</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="hotel-input w-full px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="sm:flex-1 h-[42px] btn-grad-primary px-4 text-xs sm:text-sm disabled:opacity-60 justify-center"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">{saving ? t.saving : editingId ? t.saveChanges : t.addVehicleBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="h-[42px] px-4 text-xs sm:text-sm font-medium text-[var(--theme-text-main)] bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl hover:bg-[var(--theme-surface-tint)] transition-colors inline-flex items-center justify-center"
          >
            {t.resetBtn}
          </button>
        </div>
      </form>

      {/* Fleet Table Column */}
      <div className="xl:col-span-7 card-custom overflow-hidden min-w-0">
        <div className="p-3.5 sm:p-4 border-b border-[var(--theme-border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 opacity-50 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPh}
              className="hotel-input w-full ps-9 pe-3 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | VehicleStatus)}
            className="hotel-select w-full sm:w-48 px-3 text-xs sm:text-sm font-bold shrink-0"
          >
            <option value="all">{t.filterAll}</option>
            <option value="available">{t.filterAvailable}</option>
            <option value="rented">{t.filterRented}</option>
            <option value="booked">{t.filterBooked}</option>
            <option value="cleaning">{t.filterCleaning}</option>
            <option value="maintenance">{t.filterMaintenance}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-[var(--theme-surface-light)] border-b border-[var(--theme-border-soft)] text-xs font-semibold text-[var(--theme-text-muted)]">
              <tr>
                <th className="px-4 py-3">{t.thPlate}</th>
                <th className="px-4 py-3">{t.thVehicle}</th>
                <th className="px-4 py-3">{t.thColorYear}</th>
                <th className="px-4 py-3">{t.thDailyRate}</th>
                <th className="px-4 py-3">{t.thStatus}</th>
                <th className="px-4 py-3 text-end">{t.thActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-border-soft)]">
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[var(--theme-text-muted)] text-sm">
                    {t.emptyList}
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((v) => (
                  <tr
                    key={v.id}
                    className={`hover:bg-[var(--theme-surface-light)] transition-colors ${
                      editingId === v.id ? 'bg-[var(--app-accent-soft)]' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-semibold font-mono-num whitespace-nowrap">
                      {v.regNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            v.showcaseImages?.[0] ||
                            v.imageUrl ||
                            getVehicleFallbackImage(v.category || 'sedan')
                          }
                          alt={v.brand}
                          className="w-14 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/80 object-contain object-center p-0.5 border border-[var(--theme-border-soft)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium truncate">{v.brand}</div>
                          <div className="text-[11px] text-[var(--theme-text-muted)] flex items-center gap-1.5">
                            {v.group && <span>{v.group}</span>}
                            <span className="font-mono-num">
                              · {t.showcaseCountLabel} {v.showcaseImages?.length || v.showcaseMediaIds?.length || 0}/
                              {MAX_SHOWCASE_IMAGES}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--theme-text-muted)]">
                      <span>{v.color || '—'}</span>
                      <span className="mx-1 opacity-40">·</span>
                      <span className="font-mono-num">{v.modelYear || '—'}</span>
                    </td>
                    <td className="px-4 py-3 font-mono-num whitespace-nowrap">
                      {v.defaultDailyRate
                        ? `${v.defaultDailyRate} ${v.defaultCurrency || '$'}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{renderStatusLabel(v.status)}</td>
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSelectEdit(v)}
                          className="p-1.5 text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-primary)] hover:bg-[var(--theme-surface-tint)] rounded-md transition-colors"
                          title={t.editTitle}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(v)}
                          disabled={v.status === 'rented'}
                          className="p-1.5 text-[var(--theme-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors disabled:opacity-30"
                          title={v.status === 'rented' ? t.deleteBlockedTitle : t.deleteTitle}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4">
          <div className="card-custom p-5 sm:p-6 max-w-sm w-full shadow-xl max-h-[94dvh] overflow-y-auto">
            <h3 className="text-base font-bold mb-2">{t.deleteModalTitle}</h3>
            <p className="text-sm text-[var(--theme-text-muted)] mb-5">
              {t.deleteConfirmPrefix}{' '}
              <span className="font-bold text-[var(--theme-text-main)]">{deleteTarget.regNo}</span> (
              {deleteTarget.brand}){t.deleteConfirmSuffix}
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium bg-[var(--theme-surface-light)] border border-[var(--theme-border-soft)] rounded-xl"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="btn-grad-danger px-4 py-2 text-sm"
              >
                {t.deleteForever}
              </button>
            </div>
          </div>
        </div>
      )}

      <WebcamModal
        open={webcamSlot !== null}
        lang={lang}
        defaultAspect={webcamSlot === 'showcase' ? 'photo' : 'document'}
        title={
          webcamSlot === 'front'
            ? t.webcamFront
            : webcamSlot === 'back'
            ? t.webcamBack
            : t.webcamShowcase
        }
        onClose={() => setWebcamSlot(null)}
        onCapture={(dataUrl) => void handleWebcamCapture(dataUrl)}
      />
      </div>
    </div>
  );
};
