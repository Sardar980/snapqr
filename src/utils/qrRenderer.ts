import QRCode from 'qrcode';
import type { ErrorCorrectionLevel, QRStyleConfig } from '../types/qr';

export interface QRMatrixData {
  data: Uint8Array;
  size: number;
  version: number;
}

export interface QRSvgRenderResult {
  svgString: string;
  moduleCount: number;
  version: number;
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function generateQRMatrix(
  payload: string,
  errorCorrectionLevel: ErrorCorrectionLevel
): QRMatrixData {
  const qr = QRCode.create(payload, { errorCorrectionLevel });
  return {
    data: qr.modules.data,
    size: qr.modules.size,
    version: qr.version,
  };
}

/**
 * Merges consecutive dark modules on each row into clean SVG path segments
 * so vector exports are compact and free of anti-aliasing hairline seams.
 */
export function buildQRPathData(matrix: QRMatrixData, margin: number): string {
  const { data, size } = matrix;
  const segments: string[] = [];

  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (data[row * size + col]) {
        const startCol = col;
        while (col < size && data[row * size + col]) {
          col++;
        }
        const runLen = col - startCol;
        segments.push(`M${startCol + margin} ${row + margin}h${runLen}v1h-${runLen}Z`);
      } else {
        col++;
      }
    }
  }

  return segments.join('');
}

export function buildQRCodeSvg(payload: string, style: QRStyleConfig): QRSvgRenderResult {
  const matrix = generateQRMatrix(payload, style.errorCorrection);
  const margin = Math.max(0, Math.min(8, Math.round(style.margin)));
  const totalUnits = matrix.size + margin * 2;
  const pathData = buildQRPathData(matrix, margin);

  const bgRect = style.transparentBg
    ? ''
    : `<rect width="${totalUnits}" height="${totalUnits}" fill="${escapeXmlAttr(style.bgColor)}"/>`;

  let logoDefs = '';
  let logoMarkup = '';

  if (style.logoDataUrl) {
    const clampedRatio = Math.max(0.12, Math.min(0.3, style.logoSizeRatio));
    const qrAreaUnits = matrix.size;
    const logoUnits = qrAreaUnits * clampedRatio;
    const logoX = (totalUnits - logoUnits) / 2;
    const logoY = (totalUnits - logoUnits) / 2;
    const radiusUnits = (logoUnits * Math.max(0, Math.min(50, style.logoBorderRadius))) / 100;

    const padUnits = style.logoBgEnabled ? Math.max(0.65, logoUnits * 0.14) : 0;
    const bgBoxSize = logoUnits + padUnits * 2;
    const bgBoxX = (totalUnits - bgBoxSize) / 2;
    const bgBoxY = (totalUnits - bgBoxSize) / 2;
    const bgRadius = style.logoBgEnabled
      ? Math.min(bgBoxSize / 2, radiusUnits + padUnits * 0.65)
      : radiusUnits;

    const clipId = 'snapqr-logo-clip';
    logoDefs = `<defs><clipPath id="${clipId}"><rect x="${logoX.toFixed(3)}" y="${logoY.toFixed(3)}" width="${logoUnits.toFixed(3)}" height="${logoUnits.toFixed(3)}" rx="${radiusUnits.toFixed(3)}" ry="${radiusUnits.toFixed(3)}"/></clipPath></defs>`;

    const backdropRect = style.logoBgEnabled
      ? `<rect x="${bgBoxX.toFixed(3)}" y="${bgBoxY.toFixed(3)}" width="${bgBoxSize.toFixed(3)}" height="${bgBoxSize.toFixed(3)}" rx="${bgRadius.toFixed(3)}" ry="${bgRadius.toFixed(3)}" fill="${escapeXmlAttr(style.transparentBg ? '#FFFFFF' : style.bgColor)}"/>`
      : '';

    logoMarkup = `<g>${backdropRect}<image x="${logoX.toFixed(3)}" y="${logoY.toFixed(3)}" width="${logoUnits.toFixed(3)}" height="${logoUnits.toFixed(3)}" href="${escapeXmlAttr(style.logoDataUrl)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/></g>`;
  }

  const svgString = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${style.size}" height="${style.size}" viewBox="0 0 ${totalUnits} ${totalUnits}" role="img" aria-label="Generated QR code">`,
    logoDefs,
    bgRect,
    `<path d="${pathData}" fill="${escapeXmlAttr(style.fgColor)}" shape-rendering="crispEdges"/>`,
    logoMarkup,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('');

  return {
    svgString,
    moduleCount: matrix.size,
    version: matrix.version,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load center logo image.'));
    img.src = src;
  });
}

export async function renderQRCodeToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  style: QRStyleConfig
): Promise<{ moduleCount: number; version: number }> {
  const matrix = generateQRMatrix(payload, style.errorCorrection);
  const margin = Math.max(0, Math.min(8, Math.round(style.margin)));
  const totalUnits = matrix.size + margin * 2;
  const outputSize = Math.max(128, Math.min(2048, Math.round(style.size)));

  canvas.width = outputSize;
  canvas.height = outputSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  ctx.clearRect(0, 0, outputSize, outputSize);

  if (!style.transparentBg) {
    ctx.fillStyle = style.bgColor;
    ctx.fillRect(0, 0, outputSize, outputSize);
  }

  const unitPx = outputSize / totalUnits;
  ctx.fillStyle = style.fgColor;

  for (let row = 0; row < matrix.size; row++) {
    const y0 = Math.floor((row + margin) * unitPx);
    const y1 = Math.ceil((row + margin + 1) * unitPx);
    const h = Math.max(1, y1 - y0);

    let col = 0;
    while (col < matrix.size) {
      if (matrix.data[row * matrix.size + col]) {
        const startCol = col;
        while (col < matrix.size && matrix.data[row * matrix.size + col]) {
          col++;
        }
        const x0 = Math.floor((startCol + margin) * unitPx);
        const x1 = Math.ceil((col + margin) * unitPx);
        ctx.fillRect(x0, y0, Math.max(1, x1 - x0), h);
      } else {
        col++;
      }
    }
  }

  if (style.logoDataUrl) {
    const img = await loadImage(style.logoDataUrl);
    const clampedRatio = Math.max(0.12, Math.min(0.3, style.logoSizeRatio));
    const logoPx = matrix.size * unitPx * clampedRatio;
    const logoX = (outputSize - logoPx) / 2;
    const logoY = (outputSize - logoPx) / 2;
    const radiusPx = (logoPx * Math.max(0, Math.min(50, style.logoBorderRadius))) / 100;

    if (style.logoBgEnabled) {
      const padPx = Math.max(unitPx * 0.65, logoPx * 0.14);
      const bgSize = logoPx + padPx * 2;
      const bgX = (outputSize - bgSize) / 2;
      const bgY = (outputSize - bgSize) / 2;
      const bgRadius = Math.min(bgSize / 2, radiusPx + padPx * 0.65);

      ctx.save();
      drawRoundedRectPath(ctx, bgX, bgY, bgSize, bgSize, bgRadius);
      ctx.fillStyle = style.transparentBg ? '#FFFFFF' : style.bgColor;
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    drawRoundedRectPath(ctx, logoX, logoY, logoPx, logoPx, radiusPx);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Cover-fit image so non-square logos remain crisp and undistorted
    const imgW = img.naturalWidth || img.width || 1;
    const imgH = img.naturalHeight || img.height || 1;
    const scale = Math.max(logoPx / imgW, logoPx / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = logoX + (logoPx - drawW) / 2;
    const drawY = logoY + (logoPx - drawH) / 2;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  return {
    moduleCount: matrix.size,
    version: matrix.version,
  };
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadQRCodeSvg(
  payload: string,
  style: QRStyleConfig,
  baseFilename: string
): void {
  const { svgString } = buildQRCodeSvg(payload, style);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, `${baseFilename}.svg`);
}

export async function downloadQRCodePng(
  payload: string,
  style: QRStyleConfig,
  baseFilename: string
): Promise<void> {
  const canvas = document.createElement('canvas');
  await renderQRCodeToCanvas(canvas, payload, style);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });
  if (!blob) {
    throw new Error('Could not encode PNG image.');
  }
  triggerFileDownload(blob, `${baseFilename}.png`);
}

export async function copyQRCodePngToClipboard(
  payload: string,
  style: QRStyleConfig
): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Image clipboard copy is not supported in this browser.');
  }
  const canvas = document.createElement('canvas');
  await renderQRCodeToCanvas(canvas, payload, style);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });
  if (!blob) {
    throw new Error('Could not prepare PNG for clipboard.');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

/**
 * Validates and normalizes an uploaded logo file into a compact data URL
 * so history saves remain fast and within localStorage limits.
 */
export async function processUploadedLogo(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, SVG, or WebP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Logo image must be smaller than 5 MB.');
  }

  // Keep compact SVG files directly as UTF-8 data URLs
  if (file.type === 'image/svg+xml' && file.size < 40 * 1024) {
    const text = await file.text();
    if (!text.toLowerCase().includes('<svg')) {
      throw new Error('Invalid SVG file.');
    }
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read uploaded image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read uploaded image.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(rawDataUrl);
  const maxDim = 256;
  const srcW = img.naturalWidth || img.width || maxDim;
  const srcH = img.naturalHeight || img.height || maxDim;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outW, outH);
  return canvas.toDataURL('image/png');
}
