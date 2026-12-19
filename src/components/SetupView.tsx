import React, { useState } from 'react';
import { Building2, KeyRound, Mail, MapPin, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { type AppLanguage, type Currency, type OfficeSettings } from '../types/rental';
import { UI_I18N } from '../lib/uiI18n';
import { setupOfficeWorkspace, formatFirestoreActionError } from '../lib/firestoreService';
import { SoundFX } from '../lib/pngExport';

interface SetupViewProps {
  uid: string;
  userEmail?: string | null;
  userDisplayName?: string | null;
  lang: AppLanguage;
  busyAuth?: boolean;
  onSwitchGoogle: () => void;
  onCompleted: (office: OfficeSettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SetupView({
  uid,
  userEmail,
  userDisplayName,
  lang,
  busyAuth = false,
  onSwitchGoogle,
  onCompleted,
  onNotify,
}: SetupViewProps) {
  const t = UI_I18N[lang];
  const [officeName, setOfficeName] = useState('');
  const [address, setAddress] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState(userEmail || '');
  const [currency] = useState<Currency>('$');
  const [adminPassword, setAdminPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officeName.trim()) {
      onNotify(
        lang === 'en'
          ? 'Please enter the office name.'
          : lang === 'ku'
            ? 'ژ كەرەما خۆ ناڤێ نڤێسینگەهێ بنڤيسە.'
            : 'يرجى إدخال اسم المكتب.',
        'error'
      );
      return;
    }
    if (adminPassword.trim().length < 4) {
      onNotify(
        lang === 'en'
          ? 'Manager password must be at least 4 characters.'
          : lang === 'ku'
            ? 'پەيڤا نهێنى يا رێڤەبەرى نابيت ژ 4 پيت يان ژمارەيان كێمتر بيت.'
            : 'كلمة مرور المدير العام يجب أن لا تقل عن 4 أحرف أو أرقام.',
        'error'
      );
      return;
    }
    setBusy(true);
    try {
      const created = await setupOfficeWorkspace(uid, {
        officeNameAr: officeName.trim(),
        officeAddressAr: address.trim(),
        phone1: phone1.trim(),
        phone2: phone2.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        currency,
        managerName: userDisplayName || t.loginAdminOption,
        adminPassword: adminPassword.trim(),
      });
      SoundFX.playSuccess();
      onNotify(
        lang === 'en'
          ? `Office "${created.officeNameAr}" created successfully`
          : lang === 'ku'
            ? `نڤێسینگەها "${created.officeNameAr}" ب سەركەفتى هاتە دروستكرن`
            : `تم إنشاء المكتب "${created.officeNameAr}" بنجاح`
      );
      onCompleted(created);
    } catch (err) {
      onNotify(
        formatFirestoreActionError(
          err,
          lang === 'en'
            ? 'Could not create office'
            : lang === 'ku'
              ? 'نڤێسینگەهـ نەهاتە دروستكرن'
              : 'تعذر إنشاء المكتب'
        ),
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <form onSubmit={handleSubmit} className="card-custom p-6 sm:p-7 space-y-4 text-sm shadow-xl">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl btn-grad-primary mx-auto flex items-center justify-center shadow-sm">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-extrabold text-[var(--theme-heading)]">
            {t.setupHeader}
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
            {t.setupSubheader}
          </p>
        </div>

        {/* Linked Google Account */}
        <div className="hotel-subtle-box p-3.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs min-w-0">
            <div className="font-bold text-[var(--theme-text-main)]">{t.setupOwnerGoogle}</div>
            <div className="font-mono-num text-[var(--theme-text-muted)] truncate mt-0.5" dir="ltr">
              {userEmail || t.setupNotLinked}
            </div>
          </div>
          <button
            type="button"
            disabled={busy || busyAuth}
            onClick={onSwitchGoogle}
            className="btn-grad-secondary px-3 py-1.5 text-xs font-bold shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.setupChangeAccount}</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">
            {t.setupOfficeName} <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            value={officeName}
            onChange={(e) => setOfficeName(e.target.value)}
            placeholder={t.setupOfficeNamePh}
            className="hotel-input w-full px-3.5 text-sm"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold mb-1">
            <MapPin className="w-3.5 h-3.5 opacity-60" />
            <span>{t.setupAddress}</span>
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.setupAddressPh}
            className="hotel-input w-full px-3.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="flex items-center gap-1 text-xs font-bold mb-1">
              <Phone className="w-3 h-3 opacity-60" />
              <span>{t.setupPhone1}</span>
            </label>
            <input
              type="tel"
              dir="ltr"
              value={phone1}
              onChange={(e) => setPhone1(e.target.value)}
              placeholder="0750XXXXXXX"
              className="hotel-input w-full px-3 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">{t.setupPhone2}</label>
            <input
              type="tel"
              dir="ltr"
              value={phone2}
              onChange={(e) => setPhone2(e.target.value)}
              placeholder="0770XXXXXXX"
              className="hotel-input w-full px-3 text-sm font-mono-num"
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-bold mb-1">
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t.setupWhatsapp}</span>
          </label>
          <input
            type="tel"
            dir="ltr"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="00964750XXXXXXX"
            className="hotel-input w-full px-3.5 text-sm font-mono-num"
          />
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-bold mb-1">
            <Mail className="w-3.5 h-3.5 opacity-60" />
            <span>{t.setupEmail}</span>
          </label>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="info@office.com"
            className="hotel-input w-full px-3.5 text-sm font-mono-num"
          />
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-bold mb-1">
            <KeyRound className="w-3.5 h-3.5 text-[var(--theme-accent-primary)]" />
            <span>
              {t.setupAdminPass} <span className="text-rose-600">*</span>
            </span>
          </label>
          <input
            type="password"
            required
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder={t.setupAdminPassPh}
            className="hotel-input w-full px-3.5 text-sm font-mono-num"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="btn-grad-primary w-full py-3 text-sm font-extrabold min-h-[46px] disabled:opacity-60"
        >
          {busy ? t.setupSaving : t.setupSaveAndStart}
        </button>
      </form>
    </div>
  );
}
