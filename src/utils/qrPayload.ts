import type { QRContentType, QRFormData } from '../types/qr';

export interface PayloadResult {
  payload: string;
  valid: boolean;
  error?: string;
  warning?: string;
  byteLength: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

function getUtf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function buildQRPayload(type: QRContentType, formData: QRFormData): PayloadResult {
  switch (type) {
    case 'url': {
      const raw = formData.url.value.trim();
      if (!raw) {
        return {
          payload: '',
          valid: false,
          error: 'Enter a website URL to generate your QR code.',
          byteLength: 0,
        };
      }
      const normalized = normalizeUrlInput(raw);
      try {
        const parsed = new URL(normalized);
        const host = parsed.hostname;
        if (!host || (!host.includes('.') && host !== 'localhost')) {
          return {
            payload: '',
            valid: false,
            error: 'Enter a valid domain name (for example, example.com).',
            byteLength: 0,
          };
        }
        const byteLength = getUtf8ByteLength(normalized);
        return {
          payload: normalized,
          valid: true,
          warning:
            byteLength > 300
              ? 'Long URLs create denser QR codes. Consider a shorter link for easier scanning.'
              : undefined,
          byteLength,
        };
      } catch {
        return {
          payload: '',
          valid: false,
          error: 'That does not look like a valid URL.',
          byteLength: 0,
        };
      }
    }

    case 'text': {
      const value = formData.text.value;
      if (!value.trim()) {
        return {
          payload: '',
          valid: false,
          error: 'Type any text, note, or message to encode.',
          byteLength: 0,
        };
      }
      const byteLength = getUtf8ByteLength(value);
      if (byteLength > 2000) {
        return {
          payload: '',
          valid: false,
          error: 'Text exceeds 2,000 bytes. Shorten the message for reliable QR scanning.',
          byteLength,
        };
      }
      return {
        payload: value,
        valid: true,
        warning:
          byteLength > 600
            ? 'Large text payloads produce dense QR codes. Increase size for easier scanning.'
            : undefined,
        byteLength,
      };
    }

    case 'email': {
      const to = formData.email.to.trim();
      const subject = formData.email.subject.trim();
      const body = formData.email.body.trim();
      if (!to) {
        return {
          payload: '',
          valid: false,
          error: 'Enter a recipient email address.',
          byteLength: 0,
        };
      }
      if (!EMAIL_PATTERN.test(to)) {
        return {
          payload: '',
          valid: false,
          error: 'Enter a valid email address (for example, hello@studio.com).',
          byteLength: 0,
        };
      }
      const queryParts: string[] = [];
      if (subject) queryParts.push(`subject=${encodeURIComponent(subject)}`);
      if (body) queryParts.push(`body=${encodeURIComponent(body)}`);
      const payload = `mailto:${to}${queryParts.length > 0 ? `?${queryParts.join('&')}` : ''}`;
      const byteLength = getUtf8ByteLength(payload);
      return {
        payload,
        valid: true,
        byteLength,
      };
    }

    case 'phone': {
      const raw = formData.phone.number.trim();
      if (!raw) {
        return {
          payload: '',
          valid: false,
          error: 'Enter a phone number including country code if needed.',
          byteLength: 0,
        };
      }
      const hasLeadingPlus = raw.startsWith('+');
      const digitsOnly = raw.replace(/\D/g, '');
      if (digitsOnly.length < 3 || digitsOnly.length > 20) {
        return {
          payload: '',
          valid: false,
          error: 'Phone number must contain between 3 and 20 digits.',
          byteLength: 0,
        };
      }
      const formatted = `${hasLeadingPlus ? '+' : ''}${digitsOnly}`;
      const payload = `tel:${formatted}`;
      return {
        payload,
        valid: true,
        byteLength: getUtf8ByteLength(payload),
      };
    }

    case 'wifi': {
      const ssid = formData.wifi.ssid.trim();
      const password = formData.wifi.password;
      const encryption = formData.wifi.encryption;
      const hidden = formData.wifi.hidden;

      if (!ssid) {
        return {
          payload: '',
          valid: false,
          error: 'Enter the Wi-Fi network name (SSID).',
          byteLength: 0,
        };
      }

      if (encryption !== 'nopass' && !password) {
        return {
          payload: '',
          valid: false,
          error: 'Enter the Wi-Fi password, or select "Open (No password)".',
          byteLength: 0,
        };
      }

      const parts = [
        `T:${encryption}`,
        `S:${escapeWifiField(ssid)}`,
      ];
      if (encryption !== 'nopass') {
        parts.push(`P:${escapeWifiField(password)}`);
      }
      if (hidden) {
        parts.push('H:true');
      }

      const payload = `WIFI:${parts.join(';')};;`;
      return {
        payload,
        valid: true,
        byteLength: getUtf8ByteLength(payload),
      };
    }
  }
}

export function suggestQRTitle(type: QRContentType, formData: QRFormData): string {
  switch (type) {
    case 'url': {
      const normalized = normalizeUrlInput(formData.url.value);
      try {
        const parsed = new URL(normalized);
        const host = parsed.hostname.replace(/^www\./, '');
        const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.slice(0, 18) : '';
        return `${host}${path}` || 'Website Link';
      } catch {
        return formData.url.value.trim().slice(0, 32) || 'Website Link';
      }
    }
    case 'text': {
      const firstLine = formData.text.value.trim().split('\n')[0] || 'Plain Text';
      return firstLine.length > 36 ? `${firstLine.slice(0, 35)}…` : firstLine;
    }
    case 'email': {
      const to = formData.email.to.trim();
      return to ? `Email · ${to}` : 'Email QR';
    }
    case 'phone': {
      const num = formData.phone.number.trim();
      return num ? `Call · ${num}` : 'Phone QR';
    }
    case 'wifi': {
      const ssid = formData.wifi.ssid.trim();
      return ssid ? `Wi-Fi · ${ssid}` : 'Wi-Fi QR';
    }
  }
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'snapqr-code';
}
