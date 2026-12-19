import type { PrivateSecurityConfig, PublicOfficeState } from '../types/rental';

export const DEVELOPER_WHATSAPP_RAW = '009647701608277';
export const DEVELOPER_WHATSAPP_INTL = '9647701608277';
export const INITIAL_TRIAL_DAYS = 15;

export const SYSTEM_DEVELOPER_EMAILS = [
  'agreenday83@gmail.com',
] as const;

export function isSystemDeveloperEmail(email?: string | null): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  return Boolean(normalized) && (SYSTEM_DEVELOPER_EMAILS as readonly string[]).includes(normalized);
}

export function getIsoDateDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function cleanIsoDate(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return '';
  const d = new Date(`${val}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return val;
}

export function isDeveloperModeFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('dev') === '1') return true;
    const hash = window.location.hash.trim().toLowerCase();
    if (hash === '#dev' || hash === '#dev=1') return true;
    const raw = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    return /(?:[?&#/]|^)dev(?:=1)?(?:[&#]|$)/.test(raw);
  } catch {
    return false;
  }
}

export interface LicenseVerificationResult {
  valid: boolean;
  expired: boolean;
  active: boolean;
  status: 'active' | 'expired' | 'revoked';
  daysRemaining: number | null; // null when open/no expiry date
  expiresAt: string; // YYYY-MM-DD or '' when unlimited
  message?: string;
}

export function checkLicenseEffective(
  pub?: Pick<PublicOfficeState, 'isSetup' | 'isExpired' | 'isActivated' | 'expiryMessage'> | null,
  priv?: Pick<PrivateSecurityConfig, 'exists' | 'licenseActive' | 'licenseExpiryDate'> | null
): LicenseVerificationResult {
  if (pub && pub.isSetup === false) {
    return {
      valid: true,
      expired: false,
      active: true,
      status: 'active',
      daysRemaining: null,
      expiresAt: '',
    };
  }

  if (priv && priv.exists) {
    if (!priv.licenseActive) {
      return {
        valid: false,
        expired: true,
        active: false,
        status: 'revoked',
        daysRemaining: 0,
        expiresAt: priv.licenseExpiryDate || '',
        message:
          'انتهت صلاحية تفعيل النظام أو تم إيقافه. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.',
      };
    }

    if (priv.licenseExpiryDate) {
      const exp = new Date(`${priv.licenseExpiryDate}T23:59:59.999`);
      if (!Number.isNaN(exp.getTime())) {
        if (Date.now() > exp.getTime()) {
          return {
            valid: false,
            expired: true,
            active: false,
            status: 'expired',
            daysRemaining: 0,
            expiresAt: priv.licenseExpiryDate,
            message:
              'انتهت صلاحية تفعيل النظام. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.',
          };
        }
        const diffDays = Math.max(0, Math.ceil((exp.getTime() - Date.now()) / 86_400_000));
        return {
          valid: true,
          expired: false,
          active: true,
          status: 'active',
          daysRemaining: diffDays,
          expiresAt: priv.licenseExpiryDate,
        };
      }
    }

    return {
      valid: true,
      expired: false,
      active: true,
      status: 'active',
      daysRemaining: null,
      expiresAt: '',
    };
  }

  if (pub && (pub.isExpired || pub.isActivated === false)) {
    const msg =
      pub.expiryMessage ||
      'انتهت صلاحية تفعيل النظام. يرجى التواصل مع واتساب النظام (009647701608277) لتجديد الترخيص.';
    return {
      valid: false,
      expired: true,
      active: false,
      status: pub.isActivated === false && msg.includes('إيقافه') ? 'revoked' : 'expired',
      daysRemaining: 0,
      expiresAt: '',
      message: msg,
    };
  }

  return {
    valid: true,
    expired: false,
    active: true,
    status: 'active',
    daysRemaining: null,
    expiresAt: '',
  };
}

export function buildDeveloperActivationWhatsappUrl(params: {
  uid: string;
  email?: string | null;
  officeName?: string;
  appUrl?: string;
}): string {
  const originUrl =
    params.appUrl ||
    (typeof window !== 'undefined'
      ? params.uid
        ? `${window.location.origin}/?office=${encodeURIComponent(params.uid)}`
        : `${window.location.origin}/`
      : '');
  const lines = [
    'السلام عليكم، أرجو تفعيل برنامج RTM لتأجير السيارات:',
    `اسم المكتب: ${params.officeName || 'مكتب جديد'}`,
    `البريد الإلكتروني: ${params.email || '—'}`,
    `معرف المكتب (UID): ${params.uid}`,
    `رابط النظام: ${originUrl}`,
  ];
  return `https://wa.me/${DEVELOPER_WHATSAPP_INTL}?text=${encodeURIComponent(lines.join('\n'))}`;
}
