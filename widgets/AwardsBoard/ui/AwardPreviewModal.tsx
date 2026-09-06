"use client";

import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/modal";
import {
  downloadAwardPdf,
  printAwardDocuments,
} from "../lib/downloadAwardPdf";
import type { AwardDocumentModel } from "../lib/awardDocuments";
import { AwardSheet } from "./AwardSheet";

export function AwardPreviewFrame({ doc }: { doc: AwardDocumentModel }) {
  return (
    <div
      className="shrink-0 overflow-hidden rounded-sm shadow-md"
      style={{
        width: "min(100cqw, calc(100cqh * 297 / 210))",
        height: "min(100cqh, calc(100cqw * 210 / 297))",
      }}
    >
      <AwardSheet doc={doc} />
    </div>
  );
}

type AwardPreviewModalProps = {
  open: boolean;
  title: string;
  docs: AwardDocumentModel[];
  filename?: string;
  onClose: () => void;
  showPrint?: boolean;
};

export function AwardPreviewModal({
  open,
  title,
  docs,
  filename,
  onClose,
  showPrint = true,
}: AwardPreviewModalProps) {
  const [printing, setPrinting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const printDocs = async () => {
    if (docs.length === 0) return;
    setPrinting(true);
    try {
      await printAwardDocuments(docs);
    } catch (err) {
      toast.error(
        err instanceof Error && err.message === "popup-blocked"
          ? "Разрешите всплывающие окна, чтобы печатать грамоты."
          : "Не удалось открыть печать. Попробуйте ещё раз.",
      );
    } finally {
      setPrinting(false);
    }
  };

  const savePdf = async () => {
    if (docs.length === 0) return;
    setDownloading(true);
    try {
      await downloadAwardPdf(docs, filename);
    } catch {
      toast.error("Не удалось скачать PDF. Попробуйте ещё раз.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      contentClassName="!flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-none !flex-col gap-3 overflow-hidden p-4 sm:max-w-none sm:p-5"
      headerClassName="shrink-0 pr-8"
      footerClassName="shrink-0 flex-col gap-2"
      footer={
        <>
          {showPrint ? (
            <div className="grid w-full grid-cols-2 gap-2">
              <Button
                type="button"
                className="w-full bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
                disabled={!docs.length || printing}
                onClick={() => void printDocs()}
              >
                <Printer className="h-4 w-4" />
                {printing ? "Печать…" : "Печатать"}
              </Button>
              <Button
                type="button"
                className="w-full hover:bg-neutral-700 dark:hover:bg-neutral-300"
                disabled={!docs.length || downloading}
                onClick={() => void savePdf()}
              >
                <Download className="h-4 w-4" />
                {downloading ? "Скачивание…" : "Скачать PDF"}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              className="w-full hover:bg-neutral-700 dark:hover:bg-neutral-300"
              disabled={!docs.length || downloading}
              onClick={() => void savePdf()}
            >
              <Download className="h-4 w-4" />
              {downloading ? "Скачивание…" : "Скачать PDF"}
            </Button>
          )}
          <Button
            type="button"
            className="w-full bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-white/12 dark:text-white dark:hover:bg-white/20"
            onClick={onClose}
          >
            Закрыть
          </Button>
        </>
      }
    >
      {docs.length > 0 && (
        <div className="relative min-h-0 flex-1">
          <div
            className="absolute inset-0 overflow-auto"
            style={{ containerType: "size" }}
          >
            <div
              className={
                docs.length === 1
                  ? "flex h-full items-center justify-center"
                  : "flex flex-col items-center gap-4"
              }
            >
              {docs.map((doc) => (
                <AwardPreviewFrame key={doc.id} doc={doc} />
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
