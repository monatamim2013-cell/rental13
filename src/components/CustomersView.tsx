import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  ActorRole,
  AppLanguage,
  AuditLogCategory,
  Contract,
  Customer,
  OfficeSettings,
} from '../types/rental';
import { ID_TYPES, NATIONALITIES } from '../types/rental';
import {
  compressDataUrl,
  compressImageToDataUrl,
  daysUntilDate,
  formatMoney,
  formatNumber,
} from '../lib/rentalUtils';
import {
  fetchMediaDataUrl,
  formatFirestoreActionError,
  removeCustomerRecord,
  saveCustomerRecord,
  saveMediaItem,
} from '../lib/firestoreService';
import { formatDayDate } from '../lib/dateUtils';
import { pickText } from '../lib/i18nViews';
import { ConfirmDialog, SectionBackButton } from './ShellComponents';
import { ComboSelectInput } from './ComboSelectInput';
import { WebcamModal } from './WebcamModal';

const CITY_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: ['دهوك', 'أربيل', 'زاخو', 'السليمانية', 'بغداد', 'الموصل', 'البصرة', 'كركوك'],
  ku: ['دهۆک', 'هەولێر', 'زاخۆ', 'سلێمانی', 'بەغدا', 'مووسڵ', 'بەسرە', 'کەرکووک'],
  en: ['Duhok', 'Erbil', 'Zakho', 'Sulaymaniyah', 'Baghdad', 'Mosul', 'Basra', 'Kirkuk'],
};

const BLACKLIST_REASON_PRESETS_I18N: Record<AppLanguage, string[]> = {
  ar: [
    'تأخر في السداد',
    'حادث غير مسوّى',
    'مخالفات مرورية غير مدفوعة',
    'سوء استخدام المركبة',
  ],
  ku: [
    'درەنگکەفتن د پارەدانێ دا',
    'رویدانەکا نەچارەسەرکری',
    'غەرامێن هاتوچۆ یێن نەهاتینە دان',
    'خراپ بکارهێنانا تورمبێلێ',
  ],
  en: [
    'Late payment history',
    'Unresolved accident',
    'Unpaid traffic fines',
    'Vehicle misuse',
  ],
};

const CUSTOMERS_TEXT: Record<
  AppLanguage,
  {
    title: string;
    subAdmin: string;
    subStaff: string;
    addBtn: string;
    searchPh: string;
    allTab: string;
    blacklistTab: string;
    emptyTitle: string;
    emptySub: string;
    thCustomer: string;
    thPhone: string;
    thIdLicense: string;
    thContracts: string;
    thBalance: string;
    thActions: string;
    blacklistedBadge: string;
    noAddress: string;
    idPrefix: string;
    licensePrefix: string;
    editTitle: string;
    deleteTitle: string;
    modalEdit: string;
    modalAdd: string;
    photoTitle: string;
    photoSub: string;
    cameraBtn: string;
    changePhoto: string;
    uploadPhoto: string;
    fullNameLabel: string;
    phoneLabel: string;
    phone2Label: string;
    nationalityLabel: string;
    nationalityPh: string;
    idTypeLabel: string;
    idTypePh: string;
    nationalIdLabel: string;
    idExpiryLabel: string;
    licenseNoLabel: string;
    licenseExpiryLabel: string;
    addressLabel: string;
    addressPh: string;
    blacklistCheck: string;
    blacklistPh: string;
    notesLabel: string;
    cancel: string;
    saving: string;
    saveBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmPrefix: string;
    deleteConfirmBtn: string;
    photoErr: string;
    saveErr: string;
    deleteErr: string;
    updatedToast: string;
    addedToast: string;
    deletedToast: string;
    auditEdit: string;
    auditAdd: string;
    webcamTitle: string;
  }
> = {
  ar: {
    title: 'العملاء',
    subAdmin: 'ملفات العملاء والوثائق والمحظورين والذمم',
    subStaff: 'ملفات العملاء والوثائق والمحظورين',
    addBtn: 'إضافة عميل',
    searchPh: 'بحث...',
    allTab: 'الكل',
    blacklistTab: 'المحظورون',
    emptyTitle: 'لا يوجد عملاء',
    emptySub: 'أضف عميلاً أو أنشئ عقداً للحفظ تلقائياً.',
    thCustomer: 'العميل',
    thPhone: 'الهاتف',
    thIdLicense: 'الهوية والرخصة',
    thContracts: 'العقود',
    thBalance: 'الذمة',
    thActions: 'إجراء',
    blacklistedBadge: 'محظور',
    noAddress: 'بدون عنوان',
    idPrefix: 'هوية:',
    licensePrefix: 'رخصة:',
    editTitle: 'تعديل',
    deleteTitle: 'حذف',
    modalEdit: 'تعديل العميل',
    modalAdd: 'عميل جديد',
    photoTitle: 'صورة العميل',
    photoSub: 'تُحفظ تلقائياً',
    cameraBtn: 'كاميرا',
    changePhoto: 'تغيير',
    uploadPhoto: 'رفع',
    fullNameLabel: 'الاسم *',
    phoneLabel: 'الهاتف *',
    phone2Label: 'هاتف بديل',
    nationalityLabel: 'الجنسية',
    nationalityPh: 'عراقي',
    idTypeLabel: 'المستمسك',
    idTypePh: 'بطاقة وطنية',
    nationalIdLabel: 'رقم الهوية',
    idExpiryLabel: 'انتهاء الهوية',
    licenseNoLabel: 'رقم الرخصة',
    licenseExpiryLabel: 'انتهاء الرخصة',
    addressLabel: 'العنوان',
    addressPh: 'دهوك — المركز',
    blacklistCheck: 'إدراج في القائمة المحظورة',
    blacklistPh: 'سبب الحظر...',
    notesLabel: 'ملاحظات',
    cancel: 'إلغاء',
    saving: 'حفظ...',
    saveBtn: 'حفظ',
    deleteConfirmTitle: 'حذف العميل',
    deleteConfirmPrefix: 'حذف العميل',
    deleteConfirmBtn: 'حذف',
    photoErr: 'تعذر حفظ الصورة',
    saveErr: 'تعذر الحفظ',
    deleteErr: 'تعذر الحذف',
    updatedToast: 'تم التحديث',
    addedToast: 'تمت الإضافة',
    deletedToast: 'تم الحذف',
    auditEdit: 'تعديل عميل',
    auditAdd: 'إضافة عميل',
    webcamTitle: 'تصوير العميل',
  },
  ku: {
    title: 'كڕيار',
    subAdmin: 'فایلێن كڕياران، بەلگەنامە، قەدەغەكرى و قەرز',
    subStaff: 'فایلێن كڕياران، بەلگەنامە و قەدەغەكرى',
    addBtn: 'زێدەكرنا كڕيارى',
    searchPh: 'لێگەڕيان...',
    allTab: 'هەمی',
    blacklistTab: 'قەدەغەکری',
    emptyTitle: 'چ كڕيار نينن',
    emptySub: 'كڕيارەكى زێدە بكە يان گرێبەستێ چێبكە.',
    thCustomer: 'کڕیار',
    thPhone: 'موبایل',
    thIdLicense: 'ناسنامە و مۆڵەت',
    thContracts: 'گرێبەست',
    thBalance: 'قەرز',
    thActions: 'كار',
    blacklistedBadge: 'قەدەغەکری',
    noAddress: 'بێ ناڤونیشان',
    idPrefix: 'ناسنامە:',
    licensePrefix: 'مۆڵەت:',
    editTitle: 'گوهۆڕین',
    deleteTitle: 'ژێبرن',
    modalEdit: 'گوهۆڕينا كڕيارى',
    modalAdd: 'كڕيارێ نوى',
    photoTitle: 'وێنێ کڕیاری',
    photoSub: 'خوەکار دهێتە پاراستن',
    cameraBtn: 'كامێرا',
    changePhoto: 'گوهۆڕين',
    uploadPhoto: 'باركرن',
    fullNameLabel: 'ناڤ *',
    phoneLabel: 'موبایل *',
    phone2Label: 'مۆبايلا دووێ',
    nationalityLabel: 'نەتەوە',
    nationalityPh: 'عێراقی',
    idTypeLabel: 'بەلگەنامە',
    idTypePh: 'کارتا نیشتیمانی',
    nationalIdLabel: 'ژمارا ناسنامێ',
    idExpiryLabel: 'ب سەرچوونا ناسنامێ',
    licenseNoLabel: 'ژمارا مۆڵەتێ',
    licenseExpiryLabel: 'ب سەرچوونا مۆڵەتێ',
    addressLabel: 'ناڤونیشان',
    addressPh: 'دهۆک — سەنتەر',
    blacklistCheck: 'دانان د لیستا قەدەغەکرى دا',
    blacklistPh: 'ئەگەرێ قەدەغەکرنێ...',
    notesLabel: 'تێبینی',
    cancel: 'پاشگەزبوون',
    saving: 'پاراستن...',
    saveBtn: 'پاراستن',
    deleteConfirmTitle: 'ژێبرنا كڕيارى',
    deleteConfirmPrefix: 'ژێبرنا كڕيارى',
    deleteConfirmBtn: 'ژێبرن',
    photoErr: 'وێنە نەهاتە پاراستن',
    saveErr: 'نەهاتە پاراستن',
    deleteErr: 'نەهاتە ژێبرن',
    updatedToast: 'هاتە نویکرن',
    addedToast: 'هاتە زێدەکرن',
    deletedToast: 'هاتە ژێبرن',
    auditEdit: 'گوهۆڕينا كڕيارى',
    auditAdd: 'كڕيارێ نوى',
    webcamTitle: 'وێنێ کڕیاری',
  },
  en: {
    title: 'Customers',
    subAdmin: 'Profiles, IDs, blacklist & balances',
    subStaff: 'Profiles, IDs & blacklist',
    addBtn: 'Add Customer',
    searchPh: 'Search...',
    allTab: 'All',
    blacklistTab: 'Blacklisted',
    emptyTitle: 'No customers yet',
    emptySub: 'Add a customer or create a contract.',
    thCustomer: 'Customer',
    thPhone: 'Phone',
    thIdLicense: 'ID & License',
    thContracts: 'Contracts',
    thBalance: 'Balance',
    thActions: 'Action',
    blacklistedBadge: 'Blacklisted',
    noAddress: 'No address',
    idPrefix: 'ID:',
    licensePrefix: 'Lic:',
    editTitle: 'Edit',
    deleteTitle: 'Delete',
    modalEdit: 'Edit Customer',
    modalAdd: 'New Customer',
    photoTitle: 'Customer Photo',
    photoSub: 'Saved automatically',
    cameraBtn: 'Camera',
    changePhoto: 'Change',
    uploadPhoto: 'Upload',
    fullNameLabel: 'Name *',
    phoneLabel: 'Phone *',
    phone2Label: 'Alt Phone',
    nationalityLabel: 'Nationality',
    nationalityPh: 'Iraqi',
    idTypeLabel: 'ID Type',
    idTypePh: 'National ID',
    nationalIdLabel: 'ID Number',
    idExpiryLabel: 'ID Expiry',
    licenseNoLabel: 'License #',
    licenseExpiryLabel: 'License Expiry',
    addressLabel: 'Address',
    addressPh: 'Duhok Center',
    blacklistCheck: 'Add to Blacklist',
    blacklistPh: 'Reason...',
    notesLabel: 'Notes',
    cancel: 'Cancel',
    saving: 'Saving...',
    saveBtn: 'Save',
    deleteConfirmTitle: 'Delete Customer',
    deleteConfirmPrefix: 'Delete',
    deleteConfirmBtn: 'Delete',
    photoErr: 'Photo error',
    saveErr: 'Save failed',
    deleteErr: 'Delete failed',
    updatedToast: 'Updated',
    addedToast: 'Added',
    deletedToast: 'Deleted',
    auditEdit: 'Updated customer',
    auditAdd: 'Added customer',
    webcamTitle: 'Customer Photo',
  },
};

interface CustomersViewProps {
  uid: string;
  office: OfficeSettings;
  customers: Customer[];
  contracts: Contract[];
  actorRole?: ActorRole;
  lang?: AppLanguage;
  onRefresh: () => Promise<void>;
  onRecordAudit?: (category: AuditLogCategory, action: string, target: string, details: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onBackToDashboard?: () => void;
}

const emptyForm = {
  fullName: '',
  phone: '',
  phone2: '',
  photoUrl: '',
  photoMediaId: '',
  idType: 'بطاقة وطنية',
  nationalId: '',
  idIssuePlace: '',
  idIssueDate: '',
  idExpiryDate: '',
  licenseNumber: '',
  licenseIssueDate: '',
  licenseExpiry: '',
  address: '',
  nationality: 'عراقي',
  isBlacklisted: false,
  blacklistReason: '',
  notes: '',
};

export function CustomersView({
  uid,
  office,
  customers,
  contracts,
  actorRole = 'ADMIN',
  lang = 'ar',
  onRefresh,
  onRecordAudit,
  onNotify,
  onBackToDashboard,
}: CustomersViewProps) {
  const t = pickText(lang, CUSTOMERS_TEXT);
  const cityPresets = pickText(lang, CITY_PRESETS_I18N);
  const blacklistPresets = pickText(lang, BLACKLIST_REASON_PRESETS_I18N);
  const isAdmin = actorRole === 'ADMIN';
  const currency = office.currency || '$';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'blacklisted'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const [photoMap, setPhotoMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const missing = customers.filter((c) => c.photoMediaId && !c.photoUrl && !photoMap[c.id]);
    if (missing.length === 0) return;
    void (async () => {
      const updates: Record<string, string> = {};
      await Promise.all(
        missing.slice(0, 15).map(async (c) => {
          const url = await fetchMediaDataUrl(uid, c.photoMediaId);
          if (url) updates[c.id] = url;
        })
      );
      if (active && Object.keys(updates).length > 0) {
        setPhotoMap((prev) => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      active = false;
    };
  }, [customers, uid, photoMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'blacklisted' && !c.isBlacklisted) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.nationalId || '').toLowerCase().includes(q) ||
        (c.licenseNumber || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  const customerStats = useMemo(() => {
    const map = new Map<string, { rentals: number; totalSpent: number; balanceDue: number }>();
    for (const c of contracts) {
      if (c.status === 'cancelled') continue;
      const key = c.customerId || c.phone || c.lesseeName;
      if (!key) continue;
      const cur = map.get(key) || { rentals: 0, totalSpent: 0, balanceDue: 0 };
      cur.rentals += 1;
      cur.totalSpent += Number(c.totalAmount || 0);
      cur.balanceDue += Number(c.remainingAmount || 0);
      map.set(key, cur);
    }
    return map;
  }, [contracts]);

  function openAdd() {
    setEditingId(undefined);
    setForm(emptyForm);
    setModalOpen(true);
  }

  async function openEdit(c: Customer) {
    setEditingId(c.id);
    let photoUrl = c.photoUrl || photoMap[c.id] || '';
    if (!photoUrl && c.photoMediaId) {
      photoUrl = await fetchMediaDataUrl(uid, c.photoMediaId);
    }
    setForm({
      fullName: c.fullName,
      phone: c.phone,
      phone2: c.phone2 || '',
      photoUrl,
      photoMediaId: c.photoMediaId || '',
      idType: c.idType || 'بطاقة وطنية',
      nationalId: c.nationalId || '',
      idIssuePlace: c.idIssuePlace || '',
      idIssueDate: c.idIssueDate || '',
      idExpiryDate: c.idExpiryDate || '',
      licenseNumber: c.licenseNumber || '',
      licenseIssueDate: c.licenseIssueDate || '',
      licenseExpiry: c.licenseExpiry || '',
      address: c.address || '',
      nationality: c.nationality || 'عراقي',
      isBlacklisted: Boolean(c.isBlacklisted),
      blacklistReason: c.blacklistReason || '',
      notes: c.notes || '',
    });
    setModalOpen(true);
  }

  async function handlePhotoUpload(file?: File) {
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 460, 22000);
      const mediaId = await saveMediaItem(uid, 'client_photo', compressed);
      setForm((prev) => ({ ...prev, photoUrl: compressed, photoMediaId: mediaId }));
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.photoErr), 'error');
    }
  }

  async function handlePhotoDataUrl(dataUrl: string) {
    if (!dataUrl) return;
    try {
      const compressed = await compressDataUrl(dataUrl, 460, 22000);
      const mediaId = await saveMediaItem(uid, 'client_photo', compressed);
      setForm((prev) => ({ ...prev, photoUrl: compressed, photoMediaId: mediaId }));
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.photoErr), 'error');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) return;
    setBusy(true);
    try {
      const existing = editingId ? customers.find((x) => x.id === editingId) : undefined;
      await saveCustomerRecord(
        uid,
        {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          phone2: form.phone2.trim(),
          photoMediaId: form.photoMediaId || undefined,
          idType: form.idType.trim(),
          nationalId: form.nationalId.trim(),
          idIssuePlace: form.idIssuePlace.trim(),
          idIssueDate: form.idIssueDate.trim(),
          idExpiryDate: form.idExpiryDate.trim(),
          licenseNumber: form.licenseNumber.trim(),
          licenseIssueDate: form.licenseIssueDate.trim(),
          licenseExpiry: form.licenseExpiry.trim(),
          address: form.address.trim(),
          nationality: form.nationality.trim(),
          isBlacklisted: form.isBlacklisted,
          blacklistReason: form.blacklistReason.trim(),
          notes: form.notes.trim(),
          totalRentals: existing?.totalRentals || 0,
        },
        editingId
      );
      if (onRecordAudit) {
        await onRecordAudit(
          'admin',
          editingId ? t.auditEdit : t.auditAdd,
          form.fullName,
          form.phone
        );
      }
      await onRefresh();
      setModalOpen(false);
      onNotify(editingId ? t.updatedToast : t.addedToast);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.saveErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await removeCustomerRecord(uid, deleteTarget.id);
      await onRefresh();
      setDeleteTarget(null);
      onNotify(t.deletedToast);
    } catch (err) {
      onNotify(formatFirestoreActionError(err, t.deleteErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">{t.title}</h2>
          <p className="text-sm opacity-75">
            {isAdmin ? t.subAdmin : t.subStaff}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={openAdd}
            className="btn-grad-primary w-full sm:w-auto h-[40px] px-4 text-xs font-extrabold justify-center whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.addBtn}</span>
          </button>
          <SectionBackButton lang={lang} onClick={onBackToDashboard} />
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="card-custom p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="w-4 h-4 opacity-50 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.searchPh}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="hotel-input w-full ps-9 pe-3 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center gap-1 p-1 bg-[var(--app-surface-muted)] rounded-xl border border-[var(--theme-border-soft)] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 min-h-[36px] text-xs font-bold rounded-lg whitespace-nowrap inline-flex items-center justify-center ${
              filter === 'all' ? 'bg-[var(--app-surface)] shadow-sm' : 'opacity-70'
            }`}
          >
            {t.allTab} ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('blacklisted')}
            className={`px-3 min-h-[36px] text-xs font-bold rounded-lg whitespace-nowrap inline-flex items-center justify-center ${
              filter === 'blacklisted'
                ? 'bg-[var(--app-surface)] text-rose-600 dark:text-rose-400 shadow-sm'
                : 'opacity-70'
            }`}
          >
            {t.blacklistTab} ({customers.filter((c) => c.isBlacklisted).length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-custom p-12 text-center space-y-3">
          <Users className="w-10 h-10 opacity-40 mx-auto" />
          <h3 className="font-display text-lg font-extrabold">{t.emptyTitle}</h3>
          <p className="text-sm opacity-75">{t.emptySub}</p>
        </div>
      ) : (
        <div className="card-custom overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[var(--app-surface-muted)] border-b border-[var(--theme-border-soft)] text-xs opacity-75">
                <tr>
                  <th className="py-3.5 px-4">{t.thCustomer}</th>
                  <th className="py-3.5 px-4">{t.thPhone}</th>
                  <th className="py-3.5 px-4">{t.thIdLicense}</th>
                  <th className="py-3.5 px-4">{t.thContracts}</th>
                  {isAdmin && <th className="py-3.5 px-4">{t.thBalance}</th>}
                  <th className="py-3.5 px-4">{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {filtered.map((c) => {
                  const st =
                    customerStats.get(c.id) ||
                    customerStats.get(c.phone) ||
                    customerStats.get(c.fullName) || { rentals: 0, totalSpent: 0, balanceDue: 0 };
                  const licDays = daysUntilDate(c.licenseExpiry);
                  const photoSrc = c.photoUrl || photoMap[c.id];
                  return (
                    <tr key={c.id} className="hover:bg-[var(--theme-surface-light)]/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {photoSrc ? (
                            <img
                              src={photoSrc}
                              alt={c.fullName}
                              className="w-10 h-10 rounded-xl object-cover border border-[var(--theme-border-soft)] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-[var(--app-surface-muted)] flex items-center justify-center opacity-60 shrink-0">
                              <User className="w-5 h-5" />
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2 font-semibold">
                              <span>{c.fullName}</span>
                              {c.isBlacklisted && (
                                <span className="text-xs text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 font-bold">
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  {t.blacklistedBadge}
                                </span>
                              )}
                            </div>
                            <div className="text-xs opacity-70">
                              {c.nationality || '—'} · {c.address || t.noAddress}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono-num" dir="ltr">
                        <div>{c.phone}</div>
                        {c.phone2 && <div className="text-xs opacity-60">{c.phone2}</div>}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono-num">
                        <div>{t.idPrefix} {c.nationalId || '—'}</div>
                        <div
                          className={
                            licDays !== null && licDays <= 30
                              ? 'text-rose-600 dark:text-rose-400 font-bold'
                              : 'opacity-70'
                          }
                        >
                          {t.licensePrefix} {c.licenseNumber || '—'}
                          {c.licenseExpiry ? ` (${formatDayDate(c.licenseExpiry, lang)})` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono-num">
                        <div className="font-semibold">{formatNumber(Math.max(c.totalRentals || 0, st.rentals))}</div>
                        {isAdmin && (
                          <div className="text-xs opacity-70">{formatMoney(st.totalSpent, currency)}</div>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="py-3.5 px-4 font-mono-num">
                          <span
                            className={
                              st.balanceDue > 0 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'opacity-70'
                            }
                          >
                            {formatMoney(st.balanceDue, currency)}
                          </span>
                        </td>
                      )}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void openEdit(c)}
                            title={t.editTitle}
                            className="p-2 opacity-70 hover:opacity-100 rounded-xl"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title={t.deleteTitle}
                            className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-xl"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="card-custom max-w-2xl w-full max-h-[94dvh] overflow-y-auto p-4 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-4">
              <h3 className="font-display text-lg font-extrabold">
                {editingId ? t.modalEdit : t.modalAdd}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 opacity-70 hover:opacity-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="hotel-subtle-box p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {form.photoUrl ? (
                    <img
                      src={form.photoUrl}
                      alt={form.fullName || t.photoTitle}
                      className="w-14 h-14 rounded-2xl object-cover border border-[var(--theme-border-soft)]"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-[var(--app-surface)] border border-dashed border-[var(--theme-border-soft)] flex items-center justify-center opacity-60">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-extrabold">{t.photoTitle}</div>
                    <div className="text-[11px] opacity-70">{t.photoSub}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWebcamOpen(true)}
                    className="btn-grad-teal px-3 py-1.5 text-xs"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{t.cameraBtn}</span>
                  </button>
                  <label className="btn-grad-info px-3 py-1.5 text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{form.photoUrl ? t.changePhoto : t.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handlePhotoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 [&>div]:min-w-0">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.fullNameLabel}</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.phoneLabel}</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.phone2Label}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.phone2}
                    onChange={(e) => setForm({ ...form, phone2: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.nationalityLabel}</label>
                  <ComboSelectInput
                    value={form.nationality}
                    onChange={(val) => setForm({ ...form, nationality: val })}
                    options={[...NATIONALITIES]}
                    placeholder={t.nationalityPh}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.idTypeLabel}</label>
                  <ComboSelectInput
                    value={form.idType}
                    onChange={(val) => setForm({ ...form, idType: val })}
                    options={[...ID_TYPES]}
                    placeholder={t.idTypePh}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.nationalIdLabel}</label>
                  <input
                    type="text"
                    value={form.nationalId}
                    onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.idExpiryLabel}</label>
                  <input
                    type="date"
                    value={form.idExpiryDate}
                    onChange={(e) => setForm({ ...form, idExpiryDate: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.licenseNoLabel}</label>
                  <input
                    type="text"
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.licenseExpiryLabel}</label>
                  <input
                    type="date"
                    value={form.licenseExpiry}
                    onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })}
                    className="hotel-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.addressLabel}</label>
                  <ComboSelectInput
                    value={form.address}
                    onChange={(val) => setForm({ ...form, address: val })}
                    options={cityPresets}
                    placeholder={t.addressPh}
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
                <label className="flex items-center gap-2 text-xs font-extrabold text-rose-700 dark:text-rose-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBlacklisted}
                    onChange={(e) => setForm({ ...form, isBlacklisted: e.target.checked })}
                  />
                  <span>{t.blacklistCheck}</span>
                </label>
                {form.isBlacklisted && (
                  <ComboSelectInput
                    placeholder={t.blacklistPh}
                    value={form.blacklistReason}
                    onChange={(val) => setForm({ ...form, blacklistReason: val })}
                    options={blacklistPresets}
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">{t.notesLabel}</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="hotel-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-grad-cancel px-4 py-2 text-xs">
                  {t.cancel}
                </button>
                <button type="submit" disabled={busy} className="btn-grad-primary px-5 py-2 text-xs">
                  {busy ? t.saving : t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <WebcamModal
        open={webcamOpen}
        lang={lang}
        title={t.webcamTitle}
        onClose={() => setWebcamOpen(false)}
        onCapture={(dataUrl) => {
          setWebcamOpen(false);
          void handlePhotoDataUrl(dataUrl);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        lang={lang}
        title={t.deleteConfirmTitle}
        description={deleteTarget ? `${t.deleteConfirmPrefix} "${deleteTarget.fullName}"؟` : ''}
        confirmLabel={t.deleteConfirmBtn}
        tone="danger"
        busy={busy}
        onConfirm={() => void executeDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
