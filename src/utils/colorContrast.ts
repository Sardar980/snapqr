export interface ColorPreset {
  id: string;
  name: string;
  fgColor: string;
  bgColor: string;
}

export interface ContrastEvaluation {
  ratio: number;
  status: 'optimal' | 'caution' | 'poor';
  inverted: boolean;
  message: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { id: 'classic-ink', name: 'Classic Ink', fgColor: '#0F172A', bgColor: '#FFFFFF' },
  { id: 'studio-teal', name: 'Deep Teal', fgColor: '#0F4C5C', bgColor: '#FFFFFF' },
  { id: 'forest-pine', name: 'Forest Pine', fgColor: '#14532D', bgColor: '#F7FEE7' },
  { id: 'espresso', name: 'Espresso', fgColor: '#3B2314', bgColor: '#FFFBF5' },
  { id: 'crimson-ink', name: 'Crimson', fgColor: '#881337', bgColor: '#FFF1F2' },
  { id: 'slate-paper', name: 'Graphite', fgColor: '#1E293B', bgColor: '#F1F5F9' },
];

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex) ?? '#000000';
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const lumFg = relativeLuminance(fgHex);
  const lumBg = relativeLuminance(bgHex);
  const lighter = Math.max(lumFg, lumBg);
  const darker = Math.min(lumFg, lumBg);
  return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateQRContrast(
  fgHex: string,
  bgHex: string,
  transparentBg: boolean
): ContrastEvaluation {
  const effectiveBg = transparentBg ? '#FFFFFF' : bgHex;
  const lumFg = relativeLuminance(fgHex);
  const lumBg = relativeLuminance(effectiveBg);
  const ratio = getContrastRatio(fgHex, effectiveBg);
  const inverted = lumFg > lumBg + 0.05;

  if (ratio < 3) {
    return {
      ratio,
      status: 'poor',
      inverted,
      message: 'Low contrast may fail to scan on many phone cameras. Choose darker modules or a lighter background.',
    };
  }

  if (inverted) {
    return {
      ratio,
      status: 'caution',
      inverted,
      message: 'Inverted colors (light foreground on dark background) can be harder for older QR scanners to read.',
    };
  }

  if (ratio < 4.5) {
    return {
      ratio,
      status: 'caution',
      inverted: false,
      message: 'Moderate contrast. Consider slightly darker modules for faster camera detection.',
    };
  }

  return {
    ratio,
    status: 'optimal',
    inverted: false,
    message: transparentBg
      ? 'Strong contrast on light surfaces. Place transparent exports over a light background.'
      : 'Excellent scannability across camera apps and print.',
  };
}
