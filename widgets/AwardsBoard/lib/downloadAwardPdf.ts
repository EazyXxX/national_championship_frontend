"use client";

import type { jsPDF } from "jspdf";
import { awardFileName, type AwardDocumentModel } from "./awardDocuments";
import { paintAwardSheet } from "./paintAwardSheet";

// jsPDF (~360 КБ минифицированного кода) нужен только в момент скачивания или
// печати грамот. Держим его в отдельном чанке через динамический импорт:
// публичный профиль и админка наград грузятся без него, вместо этого он
// скачивается по клику (lazy chunk из static/chunks).

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Собирает грамоты в один PDF (каждая — отдельная A4-landscape страница).
 * Общая часть downloadAwardPdf/printAwardDocuments: печать переиспользует
 * ровно то же самое рисование (paintAwardSheet, canvas), что и скачивание —
 * это единственный путь рендеринга грамоты, который не зависит от CSS
 * печатной медиа и одинаково ведёт себя на любом устройстве.
 */
async function buildAwardPdf(docs: AwardDocumentModel[]): Promise<jsPDF> {
  const pages: Blob[] = [];
  for (const doc of docs) {
    pages.push((await paintAwardSheet(doc)).blob);
  }
  const { jsPDF: JsPDF } = await import("jspdf");
  const pdf = new JsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });
  for (let index = 0; index < pages.length; index++) {
    if (index > 0) pdf.addPage("a4", "landscape");
    pdf.addImage(await blobToDataUrl(pages[index]), "JPEG", 0, 0, 297, 210);
  }
  return pdf;
}

export async function downloadAwardPdf(
  docs: AwardDocumentModel[],
  filename?: string,
): Promise<void> {
  if (docs.length === 0 || typeof window === "undefined") return;
  const pdf = await buildAwardPdf(docs);
  pdf.save(filename ?? awardFileName(docs));
}

/**
 * Открывает грамоты как PDF в новой вкладке — печать оттуда идёт через
 * встроенный PDF-просмотрщик браузера/ОС (кнопка печати/шаринга у него своя).
 *
 * Раньше печать рендерила грамоты в текущем документе и полагалась на
 * CSS-печатную медиа (`@page`, `page-break-after`) — на практике это
 * ненадёжно: часть браузеров (особенно мобильных) игнорирует размер/поля
 * страницы, форсирует свои отступы под собственные заголовки/колонтитулы —
 * из-за этого одна грамота «расползалась» на 2 страницы, а на телефоне
 * ничего не показывало. PDF рендерится один раз через тот же canvas
 * (paintAwardSheet), что и скачивание — там нет ни CSS, ни печатной медиа,
 * поэтому результат идентичен на любом устройстве.
 */
export async function printAwardDocuments(
  docs: AwardDocumentModel[],
): Promise<void> {
  if (docs.length === 0 || typeof window === "undefined") return;

  const pdf = await buildAwardPdf(docs);
  const blob = pdf.output("blob") as Blob;
  const url = URL.createObjectURL(blob);

  const win = window.open(url, "_blank");
  if (!win) {
    URL.revokeObjectURL(url);
    throw new Error("popup-blocked");
  }
  // Просмотрщик PDF грузится асинхронно — печать пробуем запустить сами
  // (сработает не везде, но не мешает: у просмотрщика есть своя кнопка).
  win.addEventListener("load", () => {
    try {
      win.print();
    } catch {
      // Игнорируем — печать доступна из кнопки самого PDF-просмотрщика.
    }
  });
  // URL нужен, пока вкладка не подгрузит PDF — не отзываем сразу.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
