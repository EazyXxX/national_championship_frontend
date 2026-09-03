"use client";

import { useEffect, useState } from "react";
import { Eye, Download, Trophy } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { Button } from "@/shared/ui/button";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { notify } from "@/shared/ui/notify";
import {
  AwardSheet,
  AwardSummary,
  type AwardDocumentModel,
} from "@/widgets/AwardsBoard";
import { downloadAwardPdf } from "@/widgets/AwardsBoard/lib/downloadAwardPdf";
import { loadMyAwards } from "../lib/loadMyAwards";

type MyAwardsProps = {
  userId: string;
  userName: string | null;
  email?: string | null;
};

function AwardPreviewFrame({ doc }: { doc: AwardDocumentModel }) {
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

export function MyAwards({ userId, userName, email }: MyAwardsProps) {
  const [awards, setAwards] = useState<AwardDocumentModel[] | undefined>(
    undefined,
  );
  const [preview, setPreview] = useState<AwardDocumentModel | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setAwards(undefined);
    void loadMyAwards()
      .then((list) => {
        if (cancelled) return;
        setAwards(list);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setAwards([]);
        notify.error("Не удалось загрузить награды");
      });
    return () => {
      cancelled = true;
    };
  }, [userId, userName, email]);

  const savePdf = async (doc: AwardDocumentModel) => {
    setDownloadingId(doc.id);
    try {
      await downloadAwardPdf([doc]);
    } catch {
      notify.error("Не удалось скачать грамоту");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold sm:text-xl">
        <Trophy
          className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden
        />
        Мои награды
      </h2>
      {awards === undefined ? (
        <div className="flex justify-center py-4">
          <Loader size="md" label="Загрузка наград..." />
        </div>
      ) : awards.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">Пока нет наград.</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {awards.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-col gap-3 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
            >
              <AwardSummary doc={doc} />
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 sm:h-9 sm:flex-none"
                  onClick={() => setPreview(doc)}
                >
                  <Eye className="h-4 w-4" />
                  Смотреть
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1 sm:h-9 sm:flex-none"
                  disabled={downloadingId === doc.id}
                  onClick={() => void savePdf(doc)}
                >
                  <Download className="h-4 w-4" />
                  {downloadingId === doc.id ? "Скачивание…" : "Скачать"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        pinEnd
        title={preview?.eventTitle ?? "Грамота"}
        contentClassName="!flex h-[min(94dvh,56rem)] max-h-[min(94dvh,56rem)] w-[min(calc(100%-1rem),52rem)] max-w-[52rem] !flex-col gap-3 overflow-hidden p-4 sm:max-w-[52rem] sm:p-5"
        headerClassName="shrink-0 pr-8"
        footer={
          preview ? (
            <ModalActions
              cancelLabel="Закрыть"
              confirmLabel="Скачать PDF"
              confirmPendingLabel="Скачивание…"
              pending={downloadingId === preview.id}
              onCancel={() => setPreview(null)}
              onConfirm={() => void savePdf(preview)}
            />
          ) : null
        }
      >
        {preview ? (
          <div className="relative min-h-0 flex-1">
            <div
              className="absolute inset-0 overflow-auto"
              style={{ containerType: "size" }}
            >
              <div className="flex h-full items-center justify-center">
                <AwardPreviewFrame doc={preview} />
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
