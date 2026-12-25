import { useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ErrorCorrectionLevel, QRStyleConfig } from '../types/qr';
import {
  COLOR_PRESETS,
  evaluateQRContrast,
  normalizeHex,
} from '../utils/colorContrast';
import { LOGO_PRESETS } from '../utils/logoPresets';
import { processUploadedLogo } from '../utils/qrRenderer';

interface StyleCustomizerProps {
  style: QRStyleConfig;
  onChange: (updater: (prev: QRStyleConfig) => QRStyleConfig) => void;
  onNotify: (toast: {
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    description?: string;
  }) => void;
}

type CustomizerTab = 'colors' | 'size' | 'logo';

const SIZE_PRESETS = [256, 512, 1024, 2048] as const;

const ECC_OPTIONS: Array<{
  level: ErrorCorrectionLevel;
  recovery: string;
  label: string;
}> = [
  { level: 'L', recovery: '7%', label: 'Compact' },
  { level: 'M', recovery: '15%', label: 'Balanced' },
  { level: 'Q', recovery: '25%', label: 'Resilient' },
  { level: 'H', recovery: '30%', label: 'Logo-ready' },
];

export function StyleCustomizer({ style, onChange, onNotify }: StyleCustomizerProps) {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('colors');
  const [fgDraft, setFgDraft] = useState(style.fgColor);
  const [bgDraft, setBgDraft] = useState(style.bgColor);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep local hex drafts in sync when style changes externally (e.g. preset or history load)
  const displayedFg = normalizeHex(fgDraft) === style.fgColor ? fgDraft : style.fgColor;
  const displayedBg = normalizeHex(bgDraft) === style.bgColor ? bgDraft : style.bgColor;

  const contrast = evaluateQRContrast(
    style.fgColor,
    style.bgColor,
    style.transparentBg
  );

  const handleFgHexInput = (val: string) => {
    setFgDraft(val);
    const normalized = normalizeHex(val);
    if (normalized) {
      onChange((prev) => ({ ...prev, fgColor: normalized }));
    }
  };

  const handleBgHexInput = (val: string) => {
    setBgDraft(val);
    const normalized = normalizeHex(val);
    if (normalized) {
      onChange((prev) => ({ ...prev, bgColor: normalized, transparentBg: false }));
    }
  };

  const applyLogoDataUrl = (dataUrl: string, name: string) => {
    const needsHigherEcc =
      style.errorCorrection === 'L' || style.errorCorrection === 'M';

    onChange((prev) => ({
      ...prev,
      logoDataUrl: dataUrl,
      logoName: name,
      errorCorrection: needsHigherEcc ? 'H' : prev.errorCorrection,
    }));

    onNotify({
      type: 'success',
      title: 'Center logo applied',
      description: needsHigherEcc
        ? 'Error correction automatically raised to H (30%) for reliable scanning.'
        : `"${name}" added to your QR code.`,
    });
  };

  const handleLogoFile = async (file: File) => {
    setIsProcessingLogo(true);
    try {
      const processedUrl = await processUploadedLogo(file);
      applyLogoDataUrl(processedUrl, file.name);
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Could not load logo image',
        description:
          err instanceof Error ? err.message : 'Please select a valid image file.',
      });
    } finally {
      setIsProcessingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingLogo(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleLogoFile(file);
    }
  };

  return (
    <section className="panel-card" aria-label="QR style customization">
      <div className="panel-header" style={{ marginBottom: 8 }}>
        <h2 className="panel-heading">
          <SlidersHorizontal size={17} />
          <span>Customize Appearance</span>
        </h2>
        <span className="panel-meta">Live preview</span>
      </div>

      <div className="customizer-tabs" role="tablist" aria-label="Customization sections">
        <button
          id="tab-style-colors"
          type="button"
          role="tab"
          aria-selected={activeTab === 'colors'}
          className={`customizer-tab ${activeTab === 'colors' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('colors')}
        >
          <Palette size={15} />
          <span>Colors</span>
        </button>

        <button
          id="tab-style-size"
          type="button"
          role="tab"
          aria-selected={activeTab === 'size'}
          className={`customizer-tab ${activeTab === 'size' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('size')}
        >
          <ShieldCheck size={15} />
          <span>Size &amp; Quality</span>
        </button>

        <button
          id="tab-style-logo"
          type="button"
          role="tab"
          aria-selected={activeTab === 'logo'}
          className={`customizer-tab ${activeTab === 'logo' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('logo')}
        >
          <ImageIcon size={15} />
          <span>Center Logo</span>
          {style.logoDataUrl && (
            <span className="customizer-tab-dot" aria-label="Logo active" />
          )}
        </button>
      </div>

      {activeTab === 'colors' && (
        <div className="form-stack">
          <div className="field">
            <span className="field-label">Studio Presets</span>
            <div className="preset-row">
              {COLOR_PRESETS.map((preset) => {
                const isActive =
                  !style.transparentBg &&
                  style.fgColor.toUpperCase() === preset.fgColor.toUpperCase() &&
                  style.bgColor.toUpperCase() === preset.bgColor.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    id={`btn-preset-${preset.id}`}
                    type="button"
                    className={`color-preset-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setFgDraft(preset.fgColor);
                      setBgDraft(preset.bgColor);
                      onChange((prev) => ({
                        ...prev,
                        fgColor: preset.fgColor,
                        bgColor: preset.bgColor,
                        transparentBg: false,
                      }));
                    }}
                  >
                    <span className="preset-swatch" aria-hidden="true">
                      <span
                        className="preset-swatch-half"
                        style={{ backgroundColor: preset.fgColor }}
                      />
                      <span
                        className="preset-swatch-half"
                        style={{ backgroundColor: preset.bgColor }}
                      />
                    </span>
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="color-picker-grid">
            <div className="field">
              <label htmlFor="input-fg-hex" className="field-label">
                QR Modules (Foreground)
              </label>
              <div className="color-input-box">
                <input
                  id="input-fg-picker"
                  type="color"
                  className="color-native"
                  aria-label="Pick foreground color"
                  value={style.fgColor}
                  onChange={(e) => {
                    const hex = e.target.value.toUpperCase();
                    setFgDraft(hex);
                    onChange((prev) => ({ ...prev, fgColor: hex }));
                  }}
                />
                <input
                  id="input-fg-hex"
                  type="text"
                  className="color-hex-input"
                  value={displayedFg}
                  maxLength={7}
                  onChange={(e) => handleFgHexInput(e.target.value)}
                  onBlur={() => setFgDraft(style.fgColor)}
                />
              </div>
            </div>

            <button
              id="btn-swap-colors"
              type="button"
              className="btn btn-secondary btn-icon color-swap-btn"
              title="Swap foreground and background colors"
              aria-label="Swap foreground and background colors"
              disabled={style.transparentBg}
              onClick={() => {
                setFgDraft(style.bgColor);
                setBgDraft(style.fgColor);
                onChange((prev) => ({
                  ...prev,
                  fgColor: prev.bgColor,
                  bgColor: prev.fgColor,
                }));
              }}
            >
              <ArrowLeftRight size={15} />
            </button>

            <div className="field">
              <label htmlFor="input-bg-hex" className="field-label">
                Background
              </label>
              <div
                className={`color-input-box ${style.transparentBg ? 'is-disabled' : ''}`}
              >
                <input
                  id="input-bg-picker"
                  type="color"
                  className="color-native"
                  aria-label="Pick background color"
                  value={style.bgColor}
                  disabled={style.transparentBg}
                  onChange={(e) => {
                    const hex = e.target.value.toUpperCase();
                    setBgDraft(hex);
                    onChange((prev) => ({
                      ...prev,
                      bgColor: hex,
                      transparentBg: false,
                    }));
                  }}
                />
                <input
                  id="input-bg-hex"
                  type="text"
                  className="color-hex-input"
                  value={style.transparentBg ? 'TRANSPARENT' : displayedBg}
                  maxLength={7}
                  disabled={style.transparentBg}
                  onChange={(e) => handleBgHexInput(e.target.value)}
                  onBlur={() => setBgDraft(style.bgColor)}
                />
              </div>
            </div>
          </div>

          <div className="switch-row">
            <div className="switch-label-group">
              <span className="switch-title">Transparent Background</span>
              <span className="switch-desc">
                Export PNG and SVG without a solid background fill
              </span>
            </div>
            <button
              id="switch-transparent-bg"
              type="button"
              role="switch"
              aria-checked={style.transparentBg}
              aria-label="Transparent QR background"
              className="switch"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  transparentBg: !prev.transparentBg,
                }))
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div
            className={`status-banner is-${contrast.status}`}
            role="status"
            aria-live="polite"
          >
            <div className="status-banner-content">
              {contrast.status === 'optimal' ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertTriangle size={16} />
              )}
              <div>
                <strong>
                  Contrast {contrast.ratio.toFixed(1)}:1 ·{' '}
                  {contrast.status === 'optimal'
                    ? 'Optimal'
                    : contrast.status === 'caution'
                      ? 'Caution'
                      : 'Low Contrast'}
                </strong>
                <div>{contrast.message}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'size' && (
        <div className="form-stack">
          <div className="field">
            <div className="slider-header">
              <label htmlFor="range-qr-size" className="field-label">
                Export Resolution
              </label>
              <span className="slider-value">
                {style.size} × {style.size} px
              </span>
            </div>
            <input
              id="range-qr-size"
              type="range"
              min={128}
              max={2048}
              step={64}
              value={style.size}
              className="range-input"
              onChange={(e) =>
                onChange((prev) => ({ ...prev, size: Number(e.target.value) }))
              }
            />
            <div className="size-chips">
              {SIZE_PRESETS.map((presetSize) => (
                <button
                  key={presetSize}
                  id={`btn-size-${presetSize}`}
                  type="button"
                  className={`chip-btn ${style.size === presetSize ? 'is-active' : ''}`}
                  onClick={() => onChange((prev) => ({ ...prev, size: presetSize }))}
                >
                  {presetSize}px
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="slider-header">
              <label htmlFor="range-qr-margin" className="field-label">
                Quiet Zone (Margin)
              </label>
              <span className="slider-value">{style.margin} modules</span>
            </div>
            <input
              id="range-qr-margin"
              type="range"
              min={0}
              max={8}
              step={1}
              value={style.margin}
              className="range-input"
              onChange={(e) =>
                onChange((prev) => ({ ...prev, margin: Number(e.target.value) }))
              }
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <span className="field-label">Error Correction Level</span>
              <span className="field-hint">Higher = safer with logos</span>
            </div>
            <div className="ecc-grid" role="radiogroup" aria-label="Error correction level">
              {ECC_OPTIONS.map((opt) => {
                const isActive = style.errorCorrection === opt.level;
                return (
                  <button
                    key={opt.level}
                    id={`btn-ecc-${opt.level}`}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`ecc-card ${isActive ? 'is-active' : ''}`}
                    onClick={() =>
                      onChange((prev) => ({ ...prev, errorCorrection: opt.level }))
                    }
                  >
                    <span className="ecc-level">{opt.level}</span>
                    <span className="ecc-pct">
                      {opt.recovery} · {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {style.logoDataUrl &&
            (style.errorCorrection === 'L' || style.errorCorrection === 'M') && (
              <div className="status-banner is-caution" role="status">
                <div className="status-banner-content">
                  <AlertTriangle size={16} />
                  <span>
                    Center logo is active. Use <strong>Q</strong> or <strong>H</strong>{' '}
                    error correction so scanners recover covered modules.
                  </span>
                </div>
                <button
                  id="btn-bump-ecc-h"
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, errorCorrection: 'H' }))
                  }
                >
                  Use H (30%)
                </button>
              </div>
            )}
        </div>
      )}

      {activeTab === 'logo' && (
        <div className="form-stack">
          <input
            ref={fileInputRef}
            id="input-logo-file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleLogoFile(file);
              }
            }}
          />

          {style.logoDataUrl ? (
            <div className="logo-active-card">
              <div className="logo-active-info">
                <img
                  src={style.logoDataUrl}
                  alt="Active center logo preview"
                  className="logo-thumb"
                />
                <div style={{ minWidth: 0 }}>
                  <div className="logo-name">{style.logoName || 'Custom Logo'}</div>
                  <div className="field-hint">Embedded in PNG &amp; SVG exports</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button
                  id="btn-replace-logo"
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </button>
                <button
                  id="btn-remove-logo"
                  type="button"
                  className="btn btn-danger-soft btn-xs"
                  aria-label="Remove center logo"
                  onClick={() => {
                    onChange((prev) => ({
                      ...prev,
                      logoDataUrl: null,
                      logoName: null,
                    }));
                    onNotify({ type: 'info', title: 'Center logo removed' });
                  }}
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              id="dropzone-logo"
              role="button"
              tabIndex={0}
              className={`dropzone ${isDraggingLogo ? 'is-dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingLogo(true);
              }}
              onDragLeave={() => setIsDraggingLogo(false)}
              onDrop={handleDrop}
            >
              {isProcessingLogo ? (
                <>
                  <Loader2 size={22} className="spin" />
                  <span className="dropzone-title">Processing image…</span>
                </>
              ) : (
                <>
                  <Upload size={20} />
                  <span className="dropzone-title">
                    Upload a center logo or drop an image
                  </span>
                  <span className="dropzone-sub">
                    PNG, SVG, JPG, or WebP · Auto-optimized for sharp exports
                  </span>
                </>
              )}
            </div>
          )}

          <div className="field">
            <span className="field-label">Quick Studio Badges</span>
            <div className="logo-preset-grid">
              {LOGO_PRESETS.map((preset) => {
                const isActive = style.logoDataUrl === preset.dataUrl;
                return (
                  <button
                    key={preset.id}
                    id={`btn-logo-${preset.id}`}
                    type="button"
                    className={`logo-preset-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => applyLogoDataUrl(preset.dataUrl, `${preset.label} Badge`)}
                  >
                    <img src={preset.dataUrl} alt="" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {style.logoDataUrl && (
            <>
              <div className="form-row-2">
                <div className="field">
                  <div className="slider-header">
                    <label htmlFor="range-logo-size" className="field-label">
                      Logo Scale
                    </label>
                    <span className="slider-value">
                      {Math.round(style.logoSizeRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="range-logo-size"
                    type="range"
                    min={14}
                    max={28}
                    step={1}
                    value={Math.round(style.logoSizeRatio * 100)}
                    className="range-input"
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        logoSizeRatio: Number(e.target.value) / 100,
                      }))
                    }
                  />
                </div>

                <div className="field">
                  <div className="slider-header">
                    <label htmlFor="range-logo-radius" className="field-label">
                      Corner Radius
                    </label>
                    <span className="slider-value">{style.logoBorderRadius}%</span>
                  </div>
                  <input
                    id="range-logo-radius"
                    type="range"
                    min={0}
                    max={50}
                    step={2}
                    value={style.logoBorderRadius}
                    className="range-input"
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        logoBorderRadius: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>

              <div className="switch-row">
                <div className="switch-label-group">
                  <span className="switch-title">Clean Knockout Frame</span>
                  <span className="switch-desc">
                    Adds subtle padding behind the logo so modules stay crisp
                  </span>
                </div>
                <button
                  id="switch-logo-backdrop"
                  type="button"
                  role="switch"
                  aria-checked={style.logoBgEnabled}
                  aria-label="Toggle logo backdrop frame"
                  className="switch"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      logoBgEnabled: !prev.logoBgEnabled,
                    }))
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
