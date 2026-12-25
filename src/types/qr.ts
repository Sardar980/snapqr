export type QRContentType = 'url' | 'text' | 'email' | 'phone' | 'wifi';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export type ThemeMode = 'light' | 'dark';

export interface QRFormData {
  url: {
    value: string;
  };
  text: {
    value: string;
  };
  email: {
    to: string;
    subject: string;
    body: string;
  };
  phone: {
    number: string;
  };
  wifi: {
    ssid: string;
    password: string;
    encryption: WifiEncryption;
    hidden: boolean;
  };
}

export interface QRStyleConfig {
  fgColor: string;
  bgColor: string;
  transparentBg: boolean;
  size: number;
  margin: number;
  errorCorrection: ErrorCorrectionLevel;
  logoDataUrl: string | null;
  logoName: string | null;
  logoSizeRatio: number;
  logoBgEnabled: boolean;
  logoBorderRadius: number;
}

export interface QRHistoryItem {
  id: string;
  name: string;
  type: QRContentType;
  payload: string;
  formData: QRFormData;
  style: QRStyleConfig;
  createdAt: number;
  updatedAt: number;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const DEFAULT_FORM_DATA: QRFormData = {
  url: {
    value: 'https://github.com/Sardar980/snapqr',
  },
  text: {
    value: '',
  },
  email: {
    to: '',
    subject: '',
    body: '',
  },
  phone: {
    number: '',
  },
  wifi: {
    ssid: '',
    password: '',
    encryption: 'WPA',
    hidden: false,
  },
};

export const DEFAULT_STYLE_CONFIG: QRStyleConfig = {
  fgColor: '#0F172A',
  bgColor: '#FFFFFF',
  transparentBg: false,
  size: 512,
  margin: 4,
  errorCorrection: 'M',
  logoDataUrl: null,
  logoName: null,
  logoSizeRatio: 0.22,
  logoBgEnabled: true,
  logoBorderRadius: 22,
};

export const CONTENT_TYPE_META: Record<
  QRContentType,
  { label: string; shortLabel: string; description: string }
> = {
  url: {
    label: 'Website URL',
    shortLabel: 'URL',
    description: 'Link to any webpage, portfolio, or app',
  },
  text: {
    label: 'Plain Text',
    shortLabel: 'Text',
    description: 'Encode notes, coupons, or short messages',
  },
  email: {
    label: 'Email Message',
    shortLabel: 'Email',
    description: 'Pre-fill recipient, subject, and body',
  },
  phone: {
    label: 'Phone Number',
    shortLabel: 'Phone',
    description: 'One-tap dial on mobile cameras',
  },
  wifi: {
    label: 'Wi-Fi Network',
    shortLabel: 'Wi-Fi',
    description: 'Instant network join without typing',
  },
};
