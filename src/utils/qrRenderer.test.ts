import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE_CONFIG } from '../types/qr';
import { evaluateQRContrast, normalizeHex } from './colorContrast';
import { LOGO_PRESETS } from './logoPresets';
import { buildQRCodeSvg, generateQRMatrix } from './qrRenderer';

describe('qrRenderer', () => {
  it('generates a valid QR matrix and crisp merged-path SVG', () => {
    const matrix = generateQRMatrix('https://snapqr.studio', 'M');
    expect(matrix.size).toBeGreaterThanOrEqual(21);
    expect(matrix.version).toBeGreaterThanOrEqual(1);

    const result = buildQRCodeSvg('https://snapqr.studio', {
      ...DEFAULT_STYLE_CONFIG,
      fgColor: '#0F4C5C',
      bgColor: '#FFFFFF',
      size: 512,
    });

    expect(result.svgString).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(result.svgString).toContain('width="512" height="512"');
    expect(result.svgString).toContain('fill="#0F4C5C"');
    expect(result.svgString).toContain('fill="#FFFFFF"');
  });

  it('omits background rect when transparentBg is enabled and embeds center logos cleanly', () => {
    const result = buildQRCodeSvg('https://snapqr.studio', {
      ...DEFAULT_STYLE_CONFIG,
      transparentBg: true,
      errorCorrection: 'H',
      logoDataUrl: LOGO_PRESETS[0].dataUrl,
      logoName: 'Link Badge',
      logoBgEnabled: true,
    });

    expect(result.svgString).toContain('<clipPath id="snapqr-logo-clip">');
    expect(result.svgString).toContain('<image ');
    // Transparent background omits the full-canvas background rect
    expect(result.svgString).not.toContain('width="37" height="37" fill="#FFFFFF"');
  });
});

describe('colorContrast', () => {
  it('normalizes 3-digit and 6-digit hex codes', () => {
    expect(normalizeHex('#0f7')).toBe('#00FF77');
    expect(normalizeHex('112233')).toBe('#112233');
    expect(normalizeHex('not-hex')).toBeNull();
  });

  it('flags low contrast and inverted color pairs accurately', () => {
    const optimal = evaluateQRContrast('#0F172A', '#FFFFFF', false);
    expect(optimal.status).toBe('optimal');
    expect(optimal.ratio).toBeGreaterThan(10);

    const poor = evaluateQRContrast('#CBD5E1', '#FFFFFF', false);
    expect(poor.status).toBe('poor');

    const inverted = evaluateQRContrast('#FFFFFF', '#0F172A', false);
    expect(inverted.inverted).toBe(true);
    expect(inverted.status).toBe('caution');
  });
});
