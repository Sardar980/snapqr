import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileCode2,
  Loader2,
  QrCode,
  Save,
  X,
} from 'lucide-react';
import type { QRStyleConfig } from '../types/qr';
import type { PayloadResult } from '../utils/qrPayload';
import { sanitizeFilename } from '../utils/qrPayload';
import {
  buildQRCodeSvg,
  copyQRCodePngToClipboard,
  downloadQRCodePng,
  downloadQRCodeSvg,
} from '../utils/qrRenderer';

interface QRPreviewCardProps {
  qrName: string;
  suggestedName: string;
  editingHistoryId: string | null;
  payloadResult: PayloadResult;
  style: QRStyleConfig;
  onNameChange: (name: string) => void;
  onSaveToHistory: (mode: 'new' | 'update') => void;
  onCancelEditing: () => void;
  onNotify: (toast: {
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    description?: string;
  }) => void;
}

export function QRPreviewCard({
  qrName,
  suggestedName,
  editingHistoryId,
  payloadResult,
  style,
  onNameChange,
  onSaveToHistory,
  onCancelEditing,
  onNotify,
}: QRPreviewCardProps) {
  const [exportingFormat, setExportingFormat] = useState<'png' | 'svg' | 'copy' | null>(
    null
  );
  const [copiedPayload, setCopiedPayload] = useState(false);

  const effectiveName = qrName.trim() || suggestedName;

  const renderState = useMemo(() => {
    if (!payloadResult.valid || !payloadResult.payload) {
      return { svg: null, moduleCount: 0, version: 0, error: null as string | null };
    }
    try {
      const result = buildQRCodeSvg(payloadResult.payload, style);
      return {
        svg: result.svgString,
        moduleCount: result.moduleCount,
        version: result.version,
        error: null as string | null,
      };
    } catch (err) {
      return {
        svg: null,
        moduleCount: 0,
        version: 0,
        error:
          err instanceof Error
            ? err.message
            : 'Payload is too large for the current error correction level.',
      };
    }
  }, [payloadResult.valid, payloadResult.payload, style]);

  const canExport = Boolean(renderState.svg && payloadResult.valid);

  const handleDownloadPng = async () => {
    if (!canExport) return;
    setExportingFormat('png');
    try {
      const filename = sanitizeFilename(effectiveName);
      await downloadQRCodePng(payloadResult.payload, style, filename);
      onNotify({
        type: 'success',
        title: 'PNG downloaded',
        description: `${filename}.png (${style.size}×${style.size}px)`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'PNG export failed',
        description:
          err instanceof Error ? err.message : 'Unable to generate PNG file.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDownloadSvg = () => {
    if (!canExport) return;
    setExportingFormat('svg');
    try {
      const filename = sanitizeFilename(effectiveName);
      downloadQRCodeSvg(payloadResult.payload, style, filename);
      onNotify({
        type: 'success',
        title: 'SVG downloaded',
        description: `${filename}.svg (scalable vector)`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'SVG export failed',
        description:
          err instanceof Error ? err.message : 'Unable to generate SVG file.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCopyPng = async () => {
    if (!canExport) return;
    setExportingFormat('copy');
    try {
      await copyQRCodePngToClipboard(payloadResult.payload, style);
      onNotify({
        type: 'success',
        title: 'QR image copied',
        description: 'Ready to paste as PNG into docs, slides, or chat.',
      });
    } catch (err) {
      onNotify({
        type: 'warning',
        title: 'Clipboard copy unavailable',
        description:
          err instanceof Error
            ? err.message
            : 'Use Download PNG instead in this browser.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCopyPayload = async () => {
    if (!payloadResult.payload) return;
    try {
      await navigator.clipboard.writeText(payloadResult.payload);
      setCopiedPayload(true);
      window.setTimeout(() => setCopiedPayload(false), 1800);
      onNotify({ type: 'info', title: 'Encoded string copied' });
    } catch {
      onNotify({
        type: 'warning',
        title: 'Could not copy to clipboard',
      });
    }
  };

  return (
    <aside className="panel-card preview-card" aria-label="Live QR code preview and export">
      {editingHistoryId && (
        <div className="editing-banner">
          <span>Editing saved history item</span>
          <button
            id="btn-cancel-editing"
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={onCancelEditing}
            style={{ color: 'inherit' }}
          >
            <X size={13} />
            <span>Detach</span>
          </button>
        </div>
      )}

      <div className="field">
        <div className="field-label-row">
          <label htmlFor="input-qr-name" className="field-label">
            Label / Filename
          </label>
          <span className="field-hint">Used for history &amp; exports</span>
        </div>
        <input
          id="input-qr-name"
          type="text"
          className="input"
          placeholder={suggestedName}
          value={qrName}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>

      <div className="preview-stage">
        {renderState.svg ? (
          <div
            className={`preview-frame ${style.transparentBg ? 'is-transparent' : ''}`}
            style={{
              backgroundColor: style.transparentBg ? undefined : style.bgColor,
            }}
          >
            <div
              key={`${payloadResult.payload}-${style.fgColor}-${style.bgColor}-${style.errorCorrection}-${style.margin}-${style.logoDataUrl ?? ''}`}
              className="preview-svg-wrap"
              data-testid="live-qr-preview"
              dangerouslySetInnerHTML={{ __html: renderState.svg }}
            />
            {exportingFormat && (
              <div className="preview-loading-overlay" aria-live="polite">
                <Loader2 size={18} className="spin" />
                <span>Preparing {exportingFormat.toUpperCase()}…</span>
              </div>
            )}
          </div>
        ) : (
          <div className="preview-empty" data-testid="qr-preview-empty">
            <div className="preview-empty-icon">
              <QrCode size={22} />
            </div>
            <div>
              <strong>{renderState.error ? 'Cannot encode payload' : 'Waiting for content'}</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem' }}>
                {renderState.error ??
                  payloadResult.error ??
                  'Fill in the fields to see your live QR code.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {canExport && (
        <>
          <div className="meta-strip">
            <div className="meta-pills">
              <span>
                {renderState.moduleCount}×{renderState.moduleCount} (v{renderState.version})
              </span>
              <span>·</span>
              <span>ECC {style.errorCorrection}</span>
              <span>·</span>
              <span>{style.size}px</span>
            </div>
            <span>{payloadResult.byteLength} B</span>
          </div>

          <div className="payload-box" title={payloadResult.payload}>
            <code className="payload-code" data-testid="encoded-payload">
              {payloadResult.payload}
            </code>
            <button
              id="btn-copy-payload"
              type="button"
              className="btn btn-ghost btn-icon-sm"
              aria-label="Copy encoded payload"
              title="Copy encoded payload"
              onClick={() => void handleCopyPayload()}
            >
              {copiedPayload ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </>
      )}

      <div className="export-actions">
        <button
          id="btn-download-png"
          type="button"
          className="btn btn-primary"
          disabled={!canExport || exportingFormat !== null}
          onClick={() => void handleDownloadPng()}
        >
          {exportingFormat === 'png' ? (
            <Loader2 size={16} className="spin" />
          ) : (
            <Download size={16} />
          )}
          <span>Download PNG</span>
        </button>

        <button
          id="btn-download-svg"
          type="button"
          className="btn btn-secondary"
          disabled={!canExport || exportingFormat !== null}
          onClick={handleDownloadSvg}
        >
          {exportingFormat === 'svg' ? (
            <Loader2 size={16} className="spin" />
          ) : (
            <FileCode2 size={16} />
          )}
          <span>Download SVG</span>
        </button>
      </div>

      <div className="secondary-actions">
        {editingHistoryId ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              id="btn-update-history"
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={!canExport}
              onClick={() => onSaveToHistory('update')}
            >
              <Save size={15} />
              <span>Update Saved</span>
            </button>
            <button
              id="btn-save-history-copy"
              type="button"
              className="btn btn-ghost"
              disabled={!canExport}
              onClick={() => onSaveToHistory('new')}
              title="Save as a separate new history item"
            >
              <BookmarkPlus size={15} />
              <span>Save New</span>
            </button>
          </div>
        ) : (
          <button
            id="btn-save-history"
            type="button"
            className="btn btn-secondary"
            disabled={!canExport}
            onClick={() => onSaveToHistory('new')}
          >
            <BookmarkPlus size={15} />
            <span>Save to History</span>
          </button>
        )}

        <button
          id="btn-copy-png"
          type="button"
          className="btn btn-ghost"
          disabled={!canExport || exportingFormat !== null}
          onClick={() => void handleCopyPng()}
          title="Copy QR code PNG image to clipboard"
        >
          {exportingFormat === 'copy' ? (
            <Loader2 size={15} className="spin" />
          ) : (
            <Copy size={15} />
          )}
          <span>Copy</span>
        </button>
      </div>
    </aside>
  );
}
