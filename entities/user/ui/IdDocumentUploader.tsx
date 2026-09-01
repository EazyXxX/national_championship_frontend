"use client";

import { useRef, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { FileText, Lock } from "lucide-react";
import { notify } from "@/shared/ui/notify";
import { uploadIdDoc } from "../api/profile";
import { normalizeMediaUrl } from "@/shared/config/api";

type Props = {
  currentUrl?: string | null;
  onUpdated?: () => void;
  disabled?: boolean;
};

export default function IdDocumentUploader({
  currentUrl,
  onUpdated,
  disabled = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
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

  const resolvedUrl = currentUrl
    ? normalizeMediaUrl(currentUrl) || currentUrl
    : null;

  return (
    <div className="w-full rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2.5">
            <FileText className="mt-1 h-5 w-5 shrink-0" />
            <h3 className="min-w-0 text-pretty text-base font-bold leading-snug sm:text-xl">
              Документ, удостоверяющий личность
            </h3>
          </div>
          {disabled && (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Загрузка станет доступна после подтверждения почты.
            </p>
          )}
          {(resolvedUrl || !disabled) && (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {resolvedUrl ? (
                <a href={resolvedUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline dark:text-blue-400">
                  Открыть загруженный документ
                </a>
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
    </div>
  );
}
