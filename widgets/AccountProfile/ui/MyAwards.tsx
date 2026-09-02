"use client";

import { useEffect, useState } from "react";
import { Eye, Download, Trophy } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/modal";
import { notify } from "@/shared/ui/notify";
import {
  AwardSheet,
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
    void loadMyAwards({ id: userId, name: userName })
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
  }, [userId, userName]);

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
      <h2 className="mb-4 text-base font-bold sm:text-xl">Мои награды</h2>
      {awards === undefined ? (
        <div className="flex justify-center py-4">
          <Loader size="md" label="Загрузка наград..." />
        </div>
      ) : awards.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">Пока нет грамот.</p>
      ) : (
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {awards.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug sm:text-base">
                    {doc.eventTitle}
                  </p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {doc.disciplineTitle}
                    {doc.categoryLabel ? ` • ${doc.categoryLabel}` : ""}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                    {doc.eventDate}
                    {doc.placeLabel ? ` • ${doc.placeLabel} место` : ""}
                  </p>
                </div>
              </div>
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
        contentClassName="!flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-none !flex-col gap-3 overflow-hidden p-4 sm:max-w-none sm:p-5"
        headerClassName="shrink-0 pr-8"
        footerClassName="shrink-0 flex-col gap-2 sm:flex-col"
        footer={
          preview ? (
            <>
              <Button
                type="button"
                className="w-full hover:bg-neutral-700 dark:hover:bg-neutral-300"
                disabled={downloadingId === preview.id}
                onClick={() => void savePdf(preview)}
              >
                <Download className="h-4 w-4" />
                {downloadingId === preview.id ? "Скачивание…" : "Скачать PDF"}
              </Button>
              <Button
                type="button"
                className="w-full bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-white/12 dark:text-white dark:hover:bg-white/20"
                onClick={() => setPreview(null)}
              >
                Закрыть
              </Button>
            </>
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
