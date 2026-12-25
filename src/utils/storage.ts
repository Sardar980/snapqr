import {
  DEFAULT_FORM_DATA,
  DEFAULT_STYLE_CONFIG,
  type QRContentType,
  type QRHistoryItem,
  type ThemeMode,
} from '../types/qr';

export const HISTORY_STORAGE_KEY = 'snapqr_history_v1';
export const THEME_STORAGE_KEY = 'snapqr_theme_v1';

const VALID_TYPES = new Set<QRContentType>(['url', 'text', 'email', 'phone', 'wifi']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function hydrateHistoryItem(raw: unknown): QRHistoryItem | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    typeof raw.payload !== 'string' ||
    typeof raw.type !== 'string' ||
    !VALID_TYPES.has(raw.type as QRContentType)
  ) {
    return null;
  }

  const rawForm = isRecord(raw.formData) ? raw.formData : {};
  const rawStyle = isRecord(raw.style) ? raw.style : {};

  return {
    id: raw.id,
    name: raw.name,
    type: raw.type as QRContentType,
    payload: raw.payload,
    formData: {
      url: {
        value:
          isRecord(rawForm.url) && typeof rawForm.url.value === 'string'
            ? rawForm.url.value
            : DEFAULT_FORM_DATA.url.value,
      },
      text: {
        value:
          isRecord(rawForm.text) && typeof rawForm.text.value === 'string'
            ? rawForm.text.value
            : DEFAULT_FORM_DATA.text.value,
      },
      email: {
        to:
          isRecord(rawForm.email) && typeof rawForm.email.to === 'string'
            ? rawForm.email.to
            : '',
        subject:
          isRecord(rawForm.email) && typeof rawForm.email.subject === 'string'
            ? rawForm.email.subject
            : '',
        body:
          isRecord(rawForm.email) && typeof rawForm.email.body === 'string'
            ? rawForm.email.body
            : '',
      },
      phone: {
        number:
          isRecord(rawForm.phone) && typeof rawForm.phone.number === 'string'
            ? rawForm.phone.number
            : '',
      },
      wifi: {
        ssid:
          isRecord(rawForm.wifi) && typeof rawForm.wifi.ssid === 'string'
            ? rawForm.wifi.ssid
            : '',
        password:
          isRecord(rawForm.wifi) && typeof rawForm.wifi.password === 'string'
            ? rawForm.wifi.password
            : '',
        encryption:
          isRecord(rawForm.wifi) &&
          (rawForm.wifi.encryption === 'WPA' ||
            rawForm.wifi.encryption === 'WEP' ||
            rawForm.wifi.encryption === 'nopass')
            ? rawForm.wifi.encryption
            : 'WPA',
        hidden:
          isRecord(rawForm.wifi) && typeof rawForm.wifi.hidden === 'boolean'
            ? rawForm.wifi.hidden
            : false,
      },
    },
    style: {
      fgColor:
        typeof rawStyle.fgColor === 'string'
          ? rawStyle.fgColor
          : DEFAULT_STYLE_CONFIG.fgColor,
      bgColor:
        typeof rawStyle.bgColor === 'string'
          ? rawStyle.bgColor
          : DEFAULT_STYLE_CONFIG.bgColor,
      transparentBg:
        typeof rawStyle.transparentBg === 'boolean'
          ? rawStyle.transparentBg
          : DEFAULT_STYLE_CONFIG.transparentBg,
      size:
        typeof rawStyle.size === 'number' && Number.isFinite(rawStyle.size)
          ? rawStyle.size
          : DEFAULT_STYLE_CONFIG.size,
      margin:
        typeof rawStyle.margin === 'number' && Number.isFinite(rawStyle.margin)
          ? rawStyle.margin
          : DEFAULT_STYLE_CONFIG.margin,
      errorCorrection:
        rawStyle.errorCorrection === 'L' ||
        rawStyle.errorCorrection === 'M' ||
        rawStyle.errorCorrection === 'Q' ||
        rawStyle.errorCorrection === 'H'
          ? rawStyle.errorCorrection
          : DEFAULT_STYLE_CONFIG.errorCorrection,
      logoDataUrl:
        typeof rawStyle.logoDataUrl === 'string' ? rawStyle.logoDataUrl : null,
      logoName: typeof rawStyle.logoName === 'string' ? rawStyle.logoName : null,
      logoSizeRatio:
        typeof rawStyle.logoSizeRatio === 'number' &&
        Number.isFinite(rawStyle.logoSizeRatio)
          ? rawStyle.logoSizeRatio
          : DEFAULT_STYLE_CONFIG.logoSizeRatio,
      logoBgEnabled:
        typeof rawStyle.logoBgEnabled === 'boolean'
          ? rawStyle.logoBgEnabled
          : DEFAULT_STYLE_CONFIG.logoBgEnabled,
      logoBorderRadius:
        typeof rawStyle.logoBorderRadius === 'number' &&
        Number.isFinite(rawStyle.logoBorderRadius)
          ? rawStyle.logoBorderRadius
          : DEFAULT_STYLE_CONFIG.logoBorderRadius,
    },
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : Date.now(),
  };
}

export function loadHistory(): QRHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(hydrateHistoryItem)
      .filter((item): item is QRHistoryItem => item !== null)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveHistory(items: QRHistoryItem[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage is full. Delete old QR items or use smaller logo images.'
        : 'Could not persist QR history to browser storage.',
    };
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function createHistoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `qr-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
