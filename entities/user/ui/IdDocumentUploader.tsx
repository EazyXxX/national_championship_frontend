"use client";

import { useRef, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/modal";
import { Upload, FileText } from "lucide-react";
import { toast } from "sonner";
import { uploadIdDoc } from "@/entities/user/api/profile";
import { normalizeMediaUrl } from "@/shared/config/api";

type Props = {
  currentUrl?: string | null;
  onUpdated?: () => void;
};

export default function IdDocumentUploader({ currentUrl, onUpdated }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      await uploadIdDoc(file);
      toast.success("Документ обновлён!");
      setIsOpen(false);
      onUpdated?.();
    } catch (err) {
      toast.error("Ошибка при загрузке документа");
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
    <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-6 w-full max-w-3xl mt-8">
      <div className="flex flex-col items-right justify-between gap-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          <h3 className="text-lg font-semibold">Документ, удостоверяющий личность</h3>
        </div>
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          Загрузить/Обновить
        </Button>
      </div>

      <div className="mt-4 text-sm text-gray-600 dark:text-gray-300">
        {resolvedUrl ? (
          <a href={resolvedUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
            Открыть текущий документ
          </a>
        ) : (
          <span>Документ не загружен</span>
        )}
      </div>

      <Modal
        open={isOpen}
        onOpenChange={setIsOpen}
        title="Загрузка документа"
        description="Разрешены только изображения. Максимальный размер 5MB."
        contentClassName="sm:max-w-[420px]"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isUploading}>
              Отмена
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
              <Upload className="w-4 h-4 mr-2" /> Выбрать файл
            </Button>
          </>
        }
      >
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={fileInputRef}
          onChange={handleUpload}
        />
      </Modal>
    </div>
  );
}
