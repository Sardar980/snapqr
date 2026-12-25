export interface LogoPreset {
  id: string;
  label: string;
  dataUrl: string;
}

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const LOGO_PRESETS: LogoPreset[] = [
  {
    id: 'preset-link',
    label: 'Link',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="16" fill="#0F766E"/>
        <path d="M27.5 36.5L36.5 27.5M23 32l-3.5 3.5a7 7 0 0 0 9.9 9.9L33 41.8M41 32l3.5-3.5a7 7 0 0 0-9.9-9.9L31 22.2" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'preset-wifi',
    label: 'Wi-Fi',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="16" fill="#0F172A"/>
        <path d="M16 28.5C24.8 20.5 39.2 20.5 48 28.5M22 35.5C27.5 30.5 36.5 30.5 42 35.5M28 42.5C30.2 40.5 33.8 40.5 36 42.5" fill="none" stroke="#2DD4BF" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="32" cy="48.5" r="3" fill="#FFFFFF"/>
      </svg>
    `),
  },
  {
    id: 'preset-mail',
    label: 'Mail',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="16" fill="#1E293B"/>
        <rect x="14" y="20" width="36" height="24" rx="4" fill="none" stroke="#FFFFFF" stroke-width="4"/>
        <path d="M16 23l16 12 16-12" fill="none" stroke="#2DD4BF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'preset-phone',
    label: 'Phone',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="16" fill="#14532D"/>
        <path d="M22.5 18h5.2c1 0 1.8.7 2 1.7l1.2 5.4c.2.9-.2 1.8-1 2.3l-2.6 1.7a18.5 18.5 0 0 0 7.6 7.6l1.7-2.6c.5-.8 1.4-1.2 2.3-1l5.4 1.2c1 .2 1.7 1 1.7 2v5.2c0 1.2-1 2.2-2.2 2.2C28.4 46 18 35.6 18 20.2c0-1.2 1-2.2 2.2-2.2z" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linejoin="round"/>
      </svg>
    `),
  },
];
