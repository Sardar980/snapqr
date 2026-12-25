import { describe, expect, it } from 'vitest';
import { DEFAULT_FORM_DATA, type QRFormData } from '../types/qr';
import { buildQRPayload, sanitizeFilename, suggestQRTitle } from './qrPayload';

function makeForm(overrides: Partial<QRFormData>): QRFormData {
  return {
    ...DEFAULT_FORM_DATA,
    ...overrides,
  };
}

describe('buildQRPayload', () => {
  it('normalizes bare domains with https:// and validates URLs', () => {
    const valid = buildQRPayload('url', makeForm({ url: { value: 'snapqr.studio/docs' } }));
    expect(valid.valid).toBe(true);
    expect(valid.payload).toBe('https://snapqr.studio/docs');

    const invalid = buildQRPayload('url', makeForm({ url: { value: 'not-a-domain' } }));
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toMatch(/valid domain/i);
  });

  it('encodes plain text and rejects empty or oversized text', () => {
    const empty = buildQRPayload('text', makeForm({ text: { value: '   ' } }));
    expect(empty.valid).toBe(false);

    const ok = buildQRPayload('text', makeForm({ text: { value: 'Hello SnapQR!' } }));
    expect(ok.valid).toBe(true);
    expect(ok.payload).toBe('Hello SnapQR!');
    expect(ok.byteLength).toBe(13);

    const huge = buildQRPayload('text', makeForm({ text: { value: 'a'.repeat(2100) } }));
    expect(huge.valid).toBe(false);
  });

  it('builds RFC-compliant mailto payloads with %20 spaces', () => {
    const res = buildQRPayload(
      'email',
      makeForm({
        email: {
          to: 'hello@snapqr.dev',
          subject: 'New Project',
          body: 'Let us build!',
        },
      })
    );
    expect(res.valid).toBe(true);
    expect(res.payload).toBe(
      'mailto:hello@snapqr.dev?subject=New%20Project&body=Let%20us%20build!'
    );

    const bad = buildQRPayload(
      'email',
      makeForm({ email: { to: 'invalid-email', subject: '', body: '' } })
    );
    expect(bad.valid).toBe(false);
  });

  it('formats international phone numbers into tel: URIs', () => {
    const res = buildQRPayload(
      'phone',
      makeForm({ phone: { number: '+1 (555) 890-1234' } })
    );
    expect(res.valid).toBe(true);
    expect(res.payload).toBe('tel:+15558901234');

    const short = buildQRPayload('phone', makeForm({ phone: { number: '12' } }));
    expect(short.valid).toBe(false);
  });

  it('escapes special characters in Wi-Fi SSID and password and supports open/hidden networks', () => {
    const wpa = buildQRPayload(
      'wifi',
      makeForm({
        wifi: {
          ssid: 'Studio;Guest:5G',
          password: 'pass,word"1\\',
          encryption: 'WPA',
          hidden: true,
        },
      })
    );
    expect(wpa.valid).toBe(true);
    expect(wpa.payload).toBe('WIFI:T:WPA;S:Studio\\;Guest\\:5G;P:pass\\,word\\"1\\\\;H:true;;');

    const open = buildQRPayload(
      'wifi',
      makeForm({
        wifi: {
          ssid: 'LobbyFree',
          password: '',
          encryption: 'nopass',
          hidden: false,
        },
      })
    );
    expect(open.valid).toBe(true);
    expect(open.payload).toBe('WIFI:T:nopass;S:LobbyFree;;');
  });
});

describe('title and filename helpers', () => {
  it('suggests concise titles and safe filenames', () => {
    expect(
      suggestQRTitle('url', makeForm({ url: { value: 'https://www.example.com/pricing' } }))
    ).toBe('example.com/pricing');
    expect(
      suggestQRTitle('wifi', makeForm({ wifi: { ssid: 'OfficeNet', password: 'x', encryption: 'WPA', hidden: false } }))
    ).toBe('Wi-Fi · OfficeNet');
    expect(sanitizeFilename('Wi-Fi · Office Net (5G)!')).toBe('wi-fi-office-net-5g');
  });
});
