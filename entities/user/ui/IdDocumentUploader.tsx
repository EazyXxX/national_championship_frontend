"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/shared/ui/button";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { CheckCircle, Download, FileText, Lock, X } from "lucide-react";
import { notify } from "@/shared/ui/notify";
import { fetchIdDocBlob, uploadIdDoc } from "../api/profile";
import { MEDIA_CONTROL_CLASS } from "@/shared/ui/media-frame";

type Props = {
  currentUrl?: string | null;
  /** Владелец документа: его id нужен для авторизованной ручки выдачи файла. */
  userId?: string;
  onUpdated?: () => void;
  disabled?: boolean;
};

export default function IdDocumentUploader({
  currentUrl,
  userId,
  onUpdated,
  disabled = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      await uploadIdDoc(file);
      notify.success("Документ обновлён!");
      setIsOpen(false);
      onUpdated?.();
    } catch (err) {
      notify.error("Ошибка при загрузке документа");
      console.error(err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const hasDoc = Boolean(currentUrl);

  return (
    <div className="w-full rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2.5">
            {hasDoc ? (
              <CheckCircle className="mt-1 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <FileText className="mt-1 h-5 w-5 shrink-0" />
            )}
            <h3 className="min-w-0 text-pretty text-base font-bold leading-snug sm:text-xl">
              Документ, удостоверяющий личность
            </h3>
          </div>
          {disabled && (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Загрузка станет доступна после подтверждения почты.
            </p>
          )}
          {(hasDoc || !disabled) && (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {hasDoc ? (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="text-left text-blue-600 hover:underline dark:text-blue-400"
                >
                  Открыть загруженный документ
                </button>
              ) : (
                "Документ не загружен"
              )}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          disabled={disabled}
          onClick={() => setIsOpen(true)}
          className="h-11 w-full shrink-0 sm:mt-0.5 sm:h-9 sm:w-auto"
        >
          {disabled && <Lock className="h-4 w-4" />}
          Загрузить/Обновить
        </Button>
      </div>

      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={fileInputRef}
        onChange={handleUpload}
      />
      <Modal
        open={isOpen}
        onOpenChange={setIsOpen}
        title="Загрузка документа"
        description="Разрешены только изображения. Максимальный размер 5MB."
        contentClassName="sm:max-w-[420px]"
        footer={
          <ModalActions
            confirmLabel="Выбрать файл"
            pending={isUploading}
            onCancel={() => setIsOpen(false)}
            onConfirm={() => fileInputRef.current?.click()}
          />
        }
      />
      {previewOpen && currentUrl && userId ? (
        <IdDocumentLightbox
          userId={userId}
          docUrl={currentUrl}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </div>
  );
}

function fileNameFromUrl(docUrl: string, blobType?: string): string {
  try {
    const path = docUrl.startsWith("/")
      ? docUrl
      : new URL(docUrl, window.location.origin).pathname;
    const name = path.split("/").pop()?.split("?")[0];
    if (name && /\.[a-z0-9]+$/i.test(name)) return name;
  } catch {
    // ignore
  }
  if (blobType === "application/pdf") return "document.pdf";
  return "document.jpg";
}

/**
 * Просмотр документа через авторизованную ручку API: файл тянется с
 * Bearer-токеном и показывается из blob-URL. Прямая ссылка /uploads/iddocs
 * на бэкенде закрыта — каждая выдача фиксируется в журнале обращений.
 */
function IdDocumentLightbox({
  userId,
  docUrl,
  onClose,
}: {
  userId: string;
  docUrl: string;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    setLoadError(false);
    setBlobUrl(null);
    fetchIdDocBlob(userId)
      .then((blob) => {
        if (cancelled) return;
        revoked = URL.createObjectURL(blob);
        setBlobUrl(revoked);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [userId]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleDownload = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!blobUrl) return;
    setDownloading(true);
    try {
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileNameFromUrl(docUrl);
      link.click();
    } catch {
      notify.error("Не удалось скачать документ");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Загруженный документ"
    >
      <div className="flex h-dvh flex-col">
        <div className="flex shrink-0 justify-end gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:absolute sm:top-[max(1rem,env(safe-area-inset-top))] sm:right-[max(1rem,env(safe-area-inset-right))] sm:z-[100] sm:px-0 sm:pt-0">
          <button
            type="button"
            disabled={downloading}
            onClick={(event) => void handleDownload(event)}
            className={`hidden cursor-pointer p-3 sm:flex ${MEDIA_CONTROL_CLASS}`}
            aria-label="Скачать"
          >
            <Download className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
            className={`cursor-pointer p-3 ${MEDIA_CONTROL_CLASS}`}
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div
          className="flex min-h-0 flex-1 items-center justify-center px-3 py-3 sm:px-10 sm:py-16"
          onClick={onClose}
        >
          {blobUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={blobUrl}
              alt="Документ, удостоверяющий личность"
              className="max-h-full max-w-full object-contain"
              onClick={(event) => event.stopPropagation()}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-sm text-white/80">
              {loadError ? (
                <>
                  <span>Не удалось загрузить документ</span>
                  <Button variant="outline" onClick={onClose}>
                    Закрыть
                  </Button>
                </>
              ) : (
                <span>Загрузка документа…</span>
              )}
            </div>
          )}
        </div>
        <div
          className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:hidden"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              disabled={downloading}
              onClick={(event) => void handleDownload(event)}
              className="h-11 !border-0 bg-[var(--main-red)] text-white shadow-none hover:bg-[var(--secondary-red)]"
            >
              <Download className="h-4 w-4" />
              {downloading ? "Скачивание…" : "Скачать"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={(event) => {
                event.stopPropagation();
                onClose();
              }}
              className="h-11 !border-0 bg-transparent text-white shadow-none hover:bg-transparent hover:text-white/80"
            >
              Отмена
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
