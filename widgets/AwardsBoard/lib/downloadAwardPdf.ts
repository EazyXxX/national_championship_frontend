"use client";

import { createElement, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { jsPDF } from "jspdf";
import { awardFileName, type AwardDocumentModel } from "./awardDocuments";
import { paintAwardSheet } from "./paintAwardSheet";
import { AwardSheet } from "../ui/AwardSheet";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll("img"));
  return Promise.all(
    images.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }),
    ),
  ).then(() => undefined);
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

async function waitForAwardReady(root: ParentNode): Promise<void> {
  for (let i = 0; i < 60; i++) {
    if (root.querySelector("h1")) {
      await waitForImages(root as HTMLElement);
      await nextPaint();
      return;
    }
    await nextPaint();
  }
  throw new Error("award-not-ready");
}

export async function downloadAwardPdf(
  docs: AwardDocumentModel[],
  filename?: string,
): Promise<void> {
  if (docs.length === 0 || typeof window === "undefined") return;
  const pages: Blob[] = [];
  for (const doc of docs) {
    pages.push((await paintAwardSheet(doc)).blob);
  }
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });
  for (let index = 0; index < pages.length; index++) {
    if (index > 0) pdf.addPage("a4", "landscape");
    pdf.addImage(await blobToDataUrl(pages[index]), "JPEG", 0, 0, 297, 210);
  }
  pdf.save(filename ?? awardFileName(docs));
}

export async function printAwardDocuments(
  docs: AwardDocumentModel[],
): Promise<void> {
  if (docs.length === 0 || typeof window === "undefined") return;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:297mm;height:210mm;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(iframe);

  const frameWindow = iframe.contentWindow;
  const frameDocument = iframe.contentDocument;
  if (!frameWindow || !frameDocument) {
    iframe.remove();
    throw new Error("print-frame");
  }

  frameDocument.open();
  frameDocument.write(
    "<!DOCTYPE html><html><head></head><body></body></html>",
  );
  frameDocument.close();

  const base = frameDocument.createElement("base");
  base.href = document.baseURI;
  frameDocument.head.appendChild(base);

  document.querySelectorAll("link[rel='stylesheet'], style").forEach((node) => {
    frameDocument.head.appendChild(node.cloneNode(true));
  });

  const printCss = frameDocument.createElement("style");
  printCss.textContent = `
    @page { size: A4 landscape; margin: 0; }
    html, body {
      margin: 0;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .award-print-page {
      width: 297mm;
      height: 210mm;
      overflow: hidden;
      background: #fff;
      page-break-after: always;
      break-after: page;
    }
    .award-print-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  `;
  frameDocument.head.appendChild(printCss);
  frameDocument.documentElement.className = "";
  frameDocument.body.style.background = "#fff";

  const mount = frameDocument.createElement("div");
  frameDocument.body.appendChild(mount);
  const root = createRoot(mount);

  try {
    root.render(
      createElement(
        Fragment,
        null,
        docs.map((doc) =>
          createElement(
            "div",
            { key: doc.id, className: "award-print-page" },
            createElement(AwardSheet, { doc }),
          ),
        ),
      ),
    );

    await waitForAwardReady(frameDocument.body);
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        frameWindow.removeEventListener("afterprint", finish);
        resolve();
      };
      frameWindow.addEventListener("afterprint", finish);
      try {
        frameWindow.focus();
        frameWindow.print();
      } catch {
        finish();
      }
    });
  } finally {
    root.unmount();
    iframe.remove();
  }
}
