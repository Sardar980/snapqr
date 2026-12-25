# SnapQR – Smart QR Code Studio

A fast, lightweight, 100% client-side QR code studio built with **React**, **TypeScript**, and **Vite**. Create, customize, preview, export, and manage QR codes for URLs, plain text, email, phone numbers, and Wi-Fi networks with persistent local history.

## Features

- **5 Content Encoders with Live Validation**
  - **URL** — auto-prefixes `https://` for bare domains and validates URL syntax.
  - **Plain Text** — live character and UTF-8 byte counter with density warnings.
  - **Email** — RFC-compliant `mailto:` encoding for recipient, subject, and message body.
  - **Phone** — international phone number formatting into `tel:` URIs.
  - **Wi-Fi** — standard `WIFI:` QR encoding with WPA/WEP/Open security, special-character escaping, password visibility toggle, and hidden SSID support.
- **Real-Time Customization & Scannability Guards**
  - Foreground & background color pickers, synced hex inputs, color swap, curated high-contrast studio presets, and transparent background export support.
  - Live **WCAG Contrast Ratio Checker** that warns on low-contrast or inverted palettes.
  - Output resolution (`128px` – `2048px`), quiet zone margin (`0` – `8` modules), and error correction levels (`L`, `M`, `Q`, `H`).
  - **Center Logo / Image** — drag-and-drop or upload PNG/JPG/SVG/WebP (automatically normalized for fast storage and sharp rendering), plus built-in vector studio badges, scale & corner radius controls, knockout frame toggle, and automatic error-correction boost to `H (30%)`.
- **Crisp Vector & High-DPI Exports**
  - Instant **SVG** export using merged single-path module geometry (no hairline seams).
  - High-DPI **PNG** export at the exact selected resolution (`128px` – `2048px`) with crisp module alignment and cover-fit center logo compositing.
  - One-click **Copy PNG** to clipboard and **Copy Encoded Payload**.
- **Persistent Local History (`localStorage`)**
  - Save QR snapshots with all content fields, colors, resolution, error correction, and logo settings.
  - Search by label, payload, or content type, and filter by type (`All`, `URL`, `Text`, `Email`, `Phone`, `Wi-Fi`).
  - Inline rename, one-click **Regenerate** back into the studio, direct PNG/SVG downloads from history, and delete/clear with instant **Undo** notifications.
- **Modern Responsive Studio UI**
  - Light & dark modes persisted in `localStorage` with system preference detection and anti-flash initialization.
  - Accessible keyboard navigation, toast notifications, loading states, and responsive desktop/mobile layouts.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **`qrcode`** for exact QR matrix generation
- **`lucide-react`** for crisp UI icons
- **Vanilla CSS** design system with semantic light/dark tokens
- **Vitest** + **Testing Library** for unit and integration testing

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run TypeScript type check
npm run typecheck

# Run linter
npm run lint

# Run unit & integration tests
npm test

# Build for production
npm run build
```

## Project Structure

```text
src/
├── components/
│   ├── ContentForm.tsx        # Type-specific input forms & validation banners
│   ├── ContentTypeTabs.tsx    # Segmented tab selector (URL, Text, Email, Phone, Wi-Fi)
│   ├── Header.tsx             # Top studio bar, history jump badge, reset & theme toggle
│   ├── HistorySection.tsx     # Searchable, filterable local history vault with inline rename
│   ├── QRPreviewCard.tsx      # Sticky live SVG stage, metadata strip, PNG/SVG export actions
│   ├── StyleCustomizer.tsx    # Colors, contrast checker, resolution/ECC, center logo controls
│   └── ToastContainer.tsx     # Animated feedback toasts with Undo support
├── types/
│   └── qr.ts                  # Shared TypeScript interfaces and defaults
├── utils/
│   ├── colorContrast.ts       # WCAG contrast calculator and curated studio palettes
│   ├── logoPresets.ts         # Built-in vector center-logo badges
│   ├── qrPayload.ts           # Payload encoders, validators, and filename sanitization
│   ├── qrRenderer.ts          # QR matrix -> merged-path SVG & high-DPI canvas PNG renderer
│   └── storage.ts             # Validated localStorage persistence for history and theme
├── App.tsx                    # Studio state orchestration
└── index.css                  # Custom light/dark CSS design system
```

## Privacy

All QR generation, logo processing, exports, and history storage run **100% locally in your browser**. No URLs, Wi-Fi passwords, or images ever leave your device.
