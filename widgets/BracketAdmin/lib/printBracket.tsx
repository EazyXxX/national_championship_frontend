'use client';

import { createElement } from 'react';
import { BracketVisualization } from '@/entities/bracket';
import type { BracketDto } from '@/entities/bracket';
import {
  printDocument,
  PRINT_LIGHT_THEME_VARS,
} from '@/shared/lib/print/printDocument';

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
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
  // Печать — тот же размер карточек, что и на экране (1:1), крупнее не
  // увеличиваем: без потолка небольшая сетка (мало раундов/боёв)
  // растягивалась заметно крупнее привычного экранного размера. Большая
  // сетка, как и раньше, ужимается под один лист.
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
  await printDocument({
    content: createElement(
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
        }),
      ),
    ),
    readySelector: '[data-fight-id]',
    onReady: async (container) => {
      const page = container.querySelector<HTMLElement>('.bracket-print-page');
      const body = container.querySelector<HTMLElement>('.bracket-print-body');
      if (page && body) fitToPage(page, body);
      await nextPaint();
    },
    css: `
      #app-print-root {
        background: #fff;
        color: #18181b;
        ${PRINT_LIGHT_THEME_VARS}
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
      @media print {
        @page {
          size: A4 landscape;
          margin: 10mm;
        }
        /* Подстраховка: ничего, кроме @page margin, не должно сдвигать
           содержимое от левого верхнего угла страницы. */
        html, body {
          margin: 0 !important;
          padding: 0 !important;
        }
        #app-print-root {
          margin: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `,
  });
}
