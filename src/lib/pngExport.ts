import QRCode from 'qrcode';
import type { AppLanguage } from '../types/rental';
import { formatWhatsappPhone, SYSTEM_ICON_URL } from './rentalUtils';

export type QrCenterIconKind = 'link' | 'location';

export interface QrCenterBadgeOptions {
  icon?: QrCenterIconKind;
  subLabel?: string;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawQrCenterLinkIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const lw = Math.max(2, Math.round(size * 0.145));
  const rw = size * 0.48;
  const rh = size * 0.3;
  const rr = rh / 2;
  const offset = size * 0.21;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);
  ctx.lineWidth = lw;
  ctx.strokeStyle = '#0369a1';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceRoundedRect(ctx, -offset - rw / 2, -rh / 2, rw, rh, rr);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-offset * 0.3, -rh * 0.65, offset * 0.6, rh * 1.3);
  traceRoundedRect(ctx, offset - rw / 2, -rh / 2, rw, rh, rr);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, 0);
  ctx.lineTo(size * 0.16, 0);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2, lw * 0.9);
  ctx.stroke();
  ctx.restore();
}

function drawQrCenterLocationIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const ph = size * 0.94;
  const pr = size * 0.31;
  const py = cy - ph * 0.14;
  const tipY = cy + ph * 0.47;
  const theta = Math.PI * 0.18;
  const lx = cx - pr * Math.cos(theta);
  const ry = py + pr * Math.sin(theta);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, py, pr, Math.PI - theta, theta, false);
  ctx.quadraticCurveTo(cx + pr * 0.9, py + ph * 0.28, cx, tipY);
  ctx.quadraticCurveTo(cx - pr * 0.9, py + ph * 0.28, lx, ry);
  ctx.closePath();
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.strokeStyle = '#7f1d1d';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, py, Math.max(2, pr * 0.4), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

export async function generateQrPngDataUrl(
  text: string,
  pxSize = 320,
  centerBadge: string | QrCenterBadgeOptions = ''
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const clean = String(text || '').trim();
  if (!clean) return '';
  const icon = typeof centerBadge === 'object' && centerBadge ? centerBadge.icon : undefined;
  const label =
    typeof centerBadge === 'string'
      ? centerBadge.trim()
      : String(centerBadge?.subLabel || '').trim();
  const hasBadge = Boolean(icon || label);
  const size = hasBadge ? Math.max(320, pxSize) : pxSize;

  try {
    const canvas = document.createElement('canvas');
    await QRCode.toCanvas(canvas, clean, {
      width: size,
      margin: 3,
      errorCorrectionLevel: hasBadge ? 'H' : 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas.toDataURL('image/png');

    if (hasBadge) {
      const boxW = Math.round(size * 0.24);
      const boxH = label ? Math.round(size * 0.25) : boxW;
      const bx = (canvas.width - boxW) / 2;
      const by = (canvas.height - boxH) / 2;
      const radius = Math.max(6, Math.round(Math.min(boxW, boxH) * 0.22));
      const halo = 4;

      ctx.fillStyle = '#ffffff';
      traceRoundedRect(ctx, bx - halo, by - halo, boxW + halo * 2, boxH + halo * 2, radius + halo);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(2, Math.round(size * 0.01));
      traceRoundedRect(ctx, bx, by, boxW, boxH, radius);
      ctx.fill();
      ctx.stroke();

      const cx = canvas.width / 2;
      if (icon) {
        const iconCy = label ? by + boxH * 0.38 : canvas.height / 2;
        const iconSize = label
          ? Math.min(boxW * 0.56, boxH * 0.48)
          : Math.min(boxW, boxH) * 0.62;
        if (icon === 'link') drawQrCenterLinkIcon(ctx, cx, iconCy, iconSize);
        else if (icon === 'location') drawQrCenterLocationIcon(ctx, cx, iconCy, iconSize);
        if (label) {
          const subFont = Math.max(8, Math.round(boxH * 0.25));
          ctx.fillStyle = '#0f172a';
          ctx.font = `900 ${subFont}px 'Cairo', 'IBM Plex Mono', system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, cx, by + boxH * 0.8, boxW - 6);
        }
      } else if (label) {
        const fontSize = Math.max(11, Math.round(boxH * 0.62));
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 ${fontSize}px 'Cairo', 'IBM Plex Mono', system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, canvas.height / 2 + 1, boxW - 6);
      }
    }
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

export const SoundFX = (() => {
  let ctx: AudioContext | null = null;
  function getCtx() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    return ctx;
  }

  function beep(freq: number, durationMs: number, type: OscillatorType = 'sine', gain = 0.05) {
    try {
      const audioCtx = getCtx();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(gain, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationMs / 1000);
    } catch {
      // ignore audio restrictions
    }
  }

  return {
    playMessage: () => beep(620, 90, 'sine', 0.04),
    playSuccess: () => {
      beep(523, 90, 'triangle', 0.05);
      setTimeout(() => beep(784, 130, 'triangle', 0.05), 80);
    },
    playError: () => beep(220, 180, 'sawtooth', 0.04),
  };
})();

async function waitForDocumentFonts(timeoutMs = 800): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready,
    new Promise<void>((r) => setTimeout(r, timeoutMs)),
  ]);
}

function loadImageForCanvas(src: string, timeoutMs = 1500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export async function shareOrDownloadPngBlob(
  blob: Blob | null,
  fileName: string,
  whatsappPhone?: string,
  openWhatsappAfterDownload = false
): Promise<boolean> {
  if (!blob) return false;
  let file: File | null = null;
  if (typeof File !== 'undefined') {
    try {
      file = new File([blob], fileName, { type: 'image/png' });
    } catch {
      file = null;
    }
  }
  if (
    file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [file] }))
  ) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return true;
    } catch {
      // fallback to download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  if (openWhatsappAfterDownload && whatsappPhone) {
    const waDigits = formatWhatsappPhone(whatsappPhone);
    const waUrl = waDigits ? `https://wa.me/${waDigits}` : 'https://wa.me/';
    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }
  return true;
}

export interface TableReportPngOptions {
  title: string;
  subtitleLines?: string[];
  summaryBoxes?: { label: string; value: string }[];
  headers: string[];
  rows: string[][];
  footerRow?: string[];
  logoUrl?: string;
  lang?: AppLanguage;
}

export async function captureTableReportToPngAndShare(
  opts: TableReportPngOptions & {
    fileName: string;
    whatsappPhone?: string;
    openWhatsappAfterDownload?: boolean;
  }
): Promise<boolean> {
  await waitForDocumentFonts(800);
  const dir = opts.lang === 'en' ? 'ltr' : 'rtl';
  const fontStack = `'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif`;
  const WIDTH = 920;
  const PAD = 32;
  const INNER_W = WIDTH - PAD * 2;
  const HEADER_H = 38;
  const ROW_H = 34;
  const summaryBoxes = opts.summaryBoxes || [];
  const subtitleLines = opts.subtitleLines || [];
  const logoImg = opts.logoUrl ? await loadImageForCanvas(opts.logoUrl, 1500) : null;
  const systemIconImg = await loadImageForCanvas(SYSTEM_ICON_URL, 1500);

  const headerTextH = 56 + subtitleLines.length * 18;
  const headerDividerY = PAD + Math.max(logoImg ? 56 : 0, headerTextH) + 14;
  const summaryH = summaryBoxes.length > 0 ? 58 : 0;
  const tableRowsCount = Math.max(1, opts.rows.length) + (opts.footerRow ? 1 : 0);
  const footerDividerY = headerDividerY + 16 + summaryH + HEADER_H + tableRowsCount * ROW_H + 18;
  const totalH = footerDividerY + 56;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * 2;
  canvas.height = totalH * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.scale(2, 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, totalH);

  let curY = PAD + 14;
  if (logoImg && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, dir === 'rtl' ? WIDTH - PAD - 48 : PAD, PAD, 48, 48);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 18px ${fontStack}`;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(opts.title, WIDTH / 2, curY);
  curY += 24;

  ctx.font = `600 12.5px ${fontStack}`;
  ctx.fillStyle = '#475569';
  for (const line of subtitleLines) {
    ctx.fillText(line, WIDTH / 2, curY);
    curY += 18;
  }

  ctx.beginPath();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.moveTo(PAD, headerDividerY);
  ctx.lineTo(WIDTH - PAD, headerDividerY);
  ctx.stroke();

  let bodyY = headerDividerY + 16;
  if (summaryBoxes.length > 0) {
    const gap = 8;
    const boxW = (INNER_W - gap * (summaryBoxes.length - 1)) / summaryBoxes.length;
    summaryBoxes.forEach((box, idx) => {
      const visualIdx = dir === 'rtl' ? summaryBoxes.length - 1 - idx : idx;
      const bx = PAD + visualIdx * (boxW + gap);
      traceRoundedRect(ctx, bx, bodyY, boxW, 46, 8);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `700 10.5px ${fontStack}`;
      ctx.fillStyle = '#475569';
      ctx.fillText(box.label, bx + boxW / 2, bodyY + 15, boxW - 8);
      ctx.font = `800 11.5px ${fontStack}`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(box.value, bx + boxW / 2, bodyY + 33, boxW - 8);
    });
    bodyY += 58;
  }

  const colCount = Math.max(1, opts.headers.length);
  const colW = INNER_W / colCount;
  const drawTableRow = (
    cells: string[],
    rowY: number,
    rowH: number,
    bg: string,
    textColor: string,
    borderColor: string,
    bold: boolean
  ) => {
    ctx.fillStyle = bg;
    ctx.fillRect(PAD, rowY, INNER_W, rowH);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(PAD, rowY, INNER_W, rowH);
    cells.forEach((cell, cIdx) => {
      const visualIdx = dir === 'rtl' ? colCount - 1 - cIdx : cIdx;
      const cx = PAD + visualIdx * colW;
      if (visualIdx > 0) {
        ctx.beginPath();
        ctx.moveTo(cx, rowY);
        ctx.lineTo(cx, rowY + rowH);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.font = `${bold ? 800 : 600} 12px ${fontStack}`;
      ctx.fillStyle = textColor;
      ctx.fillText(String(cell ?? '-'), cx + colW / 2, rowY + rowH / 2, colW - 10);
    });
  };

  drawTableRow(opts.headers, bodyY, HEADER_H, '#0f172a', '#ffffff', '#0f172a', true);
  bodyY += HEADER_H;
  if (opts.rows.length === 0) {
    drawTableRow(
      ['—', ...Array(Math.max(0, colCount - 1)).fill('')],
      bodyY,
      ROW_H,
      '#ffffff',
      '#64748b',
      '#cbd5e1',
      false
    );
    bodyY += ROW_H;
  } else {
    opts.rows.forEach((r, idx) => {
      drawTableRow(r, bodyY, ROW_H, idx % 2 === 0 ? '#ffffff' : '#f8fafc', '#0f172a', '#cbd5e1', false);
      bodyY += ROW_H;
    });
  }
  if (opts.footerRow) {
    drawTableRow(opts.footerRow, bodyY, ROW_H, '#e2e8f0', '#0f172a', '#94a3b8', true);
  }

  ctx.beginPath();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.moveTo(PAD, footerDividerY);
  ctx.lineTo(WIDTH - PAD, footerDividerY);
  ctx.stroke();

  if (systemIconImg) {
    const iconSize = 28;
    const ix = (WIDTH - iconSize) / 2;
    const iy = footerDividerY + 12;
    ctx.save();
    traceRoundedRect(ctx, ix, iy, iconSize, iconSize, 7);
    ctx.clip();
    ctx.drawImage(systemIconImg, ix, iy, iconSize, iconSize);
    ctx.restore();
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png', 1));
  return shareOrDownloadPngBlob(blob, opts.fileName, opts.whatsappPhone, opts.openWhatsappAfterDownload);
}

export async function printElementA4(
  element: HTMLElement | null,
  options: { title: string; lang: AppLanguage; dir: 'rtl' | 'ltr' }
): Promise<void> {
  if (!element || typeof document === 'undefined') return;
  const host = document.createElement('div');
  host.className = 'print-only-sheet print-portal-root';
  host.setAttribute('dir', options.dir);
  host.style.padding = '12px';
  host.style.background = '#ffffff';
  const clone = element.cloneNode(true) as HTMLElement;
  host.appendChild(clone);
  document.body.classList.add('printing-portal-active');
  document.body.appendChild(host);
  const prevTitle = document.title;
  document.title = options.title;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.title = prevTitle;
    document.body.classList.remove('printing-portal-active');
    if (host.parentNode) host.parentNode.removeChild(host);
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  try {
    await new Promise((r) => setTimeout(r, 120));
    window.print();
  } finally {
    setTimeout(cleanup, 1200);
  }
}
