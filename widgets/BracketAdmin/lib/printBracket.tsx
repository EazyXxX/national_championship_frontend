'use client';

import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BracketVisualization } from '@/entities/bracket';
import type { BracketDto } from '@/entities/bracket';

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

async function waitForBracketReady(root: ParentNode): Promise<void> {
  for (let i = 0; i < 60; i++) {
    if (root.querySelector('[data-fight-id]')) {
      await nextPaint();
      return;
    }
    await nextPaint();
  }
  throw new Error('bracket-not-ready');
}

/**
 * Scale content to fit one landscape page.
 * Important: wrap in a shell so layout size matches the scaled visual —
 * bare `transform: scale()` keeps the original box and spills onto page 2.
 */
function fitToPage(page: HTMLElement, body: HTMLElement) {
  const doc = body.ownerDocument!;
  const title = page.querySelector<HTMLElement>('.bracket-print-title');
  const titleH = title ? title.getBoundingClientRect().height + 10 : 0;
  const availW = page.clientWidth;
  const availH = Math.max(page.clientHeight - titleH, 80);

  body.style.transform = '';
  body.style.width = '';
  body.style.height = '';

  const contentW = Math.max(body.scrollWidth, 1);
  const contentH = Math.max(body.scrollHeight, 1);
  const scale = Math.min(1, availW / contentW, availH / contentH);

  let shell = body.parentElement;
  if (!shell?.classList.contains('bracket-print-shell')) {
    shell = doc.createElement('div');
    shell.className = 'bracket-print-shell';
    body.parentElement!.insertBefore(shell, body);
    shell.appendChild(body);
  }

  body.style.transform = `scale(${scale})`;
  body.style.transformOrigin = 'top left';
  shell.style.width = `${Math.ceil(contentW * scale)}px`;
  shell.style.height = `${Math.ceil(contentH * scale)}px`;
  shell.style.overflow = 'hidden';
}

export type PrintBracketOptions = {
  title: string;
  meta?: string;
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
};

/** Opens system print dialog with a light landscape layout of one bracket. */
export async function printBracket(opts: PrintBracketOptions): Promise<void> {
  if (typeof window === 'undefined') return;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  // Match printable area (~A4 landscape minus margins) for accurate fit math.
  iframe.style.cssText =
    'position:fixed;left:0;top:0;width:277mm;height:190mm;border:0;opacity:0;pointer-events:none;';
  document.body.appendChild(iframe);

  const frameWindow = iframe.contentWindow;
  const frameDocument = iframe.contentDocument;
  if (!frameWindow || !frameDocument) {
    iframe.remove();
    throw new Error('print-frame');
  }

  frameDocument.open();
  frameDocument.write(
    '<!DOCTYPE html><html><head></head><body></body></html>',
  );
  frameDocument.close();

  const base = frameDocument.createElement('base');
  base.href = document.baseURI;
  frameDocument.head.appendChild(base);

  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    frameDocument.head.appendChild(node.cloneNode(true));
  });

  const printCss = frameDocument.createElement('style');
  printCss.textContent = `
    @page { size: A4 landscape; margin: 10mm; }
    html, body {
      margin: 0;
      height: auto !important;
      overflow: hidden !important;
      background: #fff !important;
      color: #18181b;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .bracket-print-page {
      box-sizing: border-box;
      width: 277mm;
      max-height: 190mm;
      padding: 0;
      overflow: hidden;
      background: #fff;
      color: #18181b;
      page-break-after: avoid;
      break-after: avoid;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .bracket-print-title h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.25;
      color: #18181b;
    }
    .bracket-print-title p {
      margin: 4px 0 0;
      font-size: 11px;
      color: #52525b;
    }
    .bracket-print-shell {
      margin-top: 8px;
      overflow: hidden;
    }
    .bracket-print-body [role="button"] {
      cursor: default !important;
    }
  `;
  frameDocument.head.appendChild(printCss);
  frameDocument.documentElement.className = '';
  frameDocument.body.className = '';
  frameDocument.body.style.background = '#fff';

  const mount = frameDocument.createElement('div');
  frameDocument.body.appendChild(mount);

  let root: Root | null = createRoot(mount);

  try {
    root.render(
      createElement(
        'div',
        { className: 'bracket-print-page' },
        createElement(
          'div',
          { className: 'bracket-print-title' },
          createElement('h1', null, opts.title),
          opts.meta ? createElement('p', null, opts.meta) : null,
        ),
        createElement(
          'div',
          { className: 'bracket-print-body' },
          createElement(BracketVisualization, {
            bracket: opts.bracket,
            compact: true,
          }),
        ),
      ),
    );

    await waitForBracketReady(frameDocument.body);
    await nextPaint();

    const page =
      frameDocument.querySelector<HTMLElement>('.bracket-print-page');
    const body =
      frameDocument.querySelector<HTMLElement>('.bracket-print-body');
    if (page && body) fitToPage(page, body);

    await nextPaint();

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        frameWindow.removeEventListener('afterprint', finish);
        resolve();
      };
      frameWindow.addEventListener('afterprint', finish);
      try {
        frameWindow.focus();
        frameWindow.print();
      } catch {
        finish();
      }
    });
  } finally {
    root?.unmount();
    root = null;
    iframe.remove();
  }
}
