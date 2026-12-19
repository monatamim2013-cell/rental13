import type { AppLanguage } from '../types/rental';
import { getLangDir } from './uiI18n';

export interface PrintA4Options {
  title?: string;
  lang?: AppLanguage;
  dir?: 'rtl' | 'ltr';
  landscape?: boolean;
}

/**
 * Prints ONLY the target printable container via an isolated hidden iframe.
 * Works reliably inside embedded iframes and supports both direct hardware printers
 * and "Save as PDF" from the native print dialog without using window.open.
 */
export async function printElementA4(
  container: HTMLElement | null,
  options: PrintA4Options = {}
): Promise<void> {
  if (!container) {
    window.print();
    return;
  }

  const lang = options.lang || 'ar';
  const dir = options.dir || getLangDir(lang);
  const title = options.title || document.title || 'rTm Print';
  const pageSize = options.landscape ? 'A4 landscape' : 'A4 portrait';

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = options.landscape ? '297mm' : '210mm';
  iframe.style.height = options.landscape ? '210mm' : '297mm';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    const win = iframe.contentWindow;
    if (!doc || !win) {
      cleanup();
      window.print();
      return;
    }

    const headStyles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((el) => el.outerHTML)
      .join('\n');

    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const kurdishFontCss =
      lang === 'ku'
        ? `html, body, * { font-family: 'Segoe UI', Tahoma, 'IBM Plex Sans Arabic', sans-serif !important; }`
        : '';

    doc.open();
    doc.write(`<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <base href="${window.location.origin}/" />
  <title>${safeTitle}</title>
  ${headStyles}
  <style>
    @page {
      size: ${pageSize};
      margin: 7mm;
    }
    html, body {
      background: #ffffff !important;
      color: #0f172a !important;
      margin: 0 !important;
      padding: 0 !important;
      min-height: 0 !important;
      height: auto !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    ${kurdishFontCss}
    .no-print {
      display: none !important;
    }
    .card-custom,
    .hotel-subtle-box {
      background: #ffffff !important;
      color: #0f172a !important;
      box-shadow: none !important;
      border-color: #cbd5e1 !important;
    }
    thead {
      display: table-header-group;
    }
    tr {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .print-report-avoid-break {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .a4-print-sheet {
      width: 100% !important;
      max-width: none !important;
      min-height: 280mm;
      height: auto !important;
      max-height: none !important;
      overflow: visible !important;
      box-shadow: none !important;
      border: none !important;
      border-radius: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      break-after: page !important;
      page-break-after: always !important;
    }
    .a4-print-sheet:last-child {
      break-after: auto !important;
      page-break-after: auto !important;
    }
  </style>
</head>
<body>
  ${container.innerHTML}
</body>
</html>`);
    doc.close();

    // Wait for fonts & images inside the print frame to finish loading
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      const timeout = window.setTimeout(done, 750);

      const waitImagesAndFonts = async () => {
        try {
          if (doc.fonts && doc.fonts.ready) {
            await Promise.race([
              doc.fonts.ready,
              new Promise((r) => setTimeout(r, 350)),
            ]);
          }
          const imgs = Array.from(doc.querySelectorAll('img'));
          await Promise.all(
            imgs.map(
              (img) =>
                new Promise<void>((resImg) => {
                  if (img.complete) {
                    resImg();
                    return;
                  }
                  img.addEventListener('load', () => resImg(), { once: true });
                  img.addEventListener('error', () => resImg(), { once: true });
                })
            )
          );
        } catch {
          // ignore asset decoding wait errors
        } finally {
          window.clearTimeout(timeout);
          window.setTimeout(done, 80);
        }
      };

      void waitImagesAndFonts();
    });

    win.addEventListener(
      'afterprint',
      () => {
        window.setTimeout(cleanup, 300);
      },
      { once: true }
    );

    win.focus();
    win.print();

    // Fallback cleanup if browser does not fire afterprint on hidden iframe
    window.setTimeout(cleanup, 60_000);
  } catch {
    cleanup();
    window.print();
  }
}
