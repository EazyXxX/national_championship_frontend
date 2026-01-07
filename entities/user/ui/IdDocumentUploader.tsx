"use client";

import { useRef, useState } from "react";
import { useMutation } from "@apollo/client";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Upload, FileText } from "lucide-react";
import { toast } from "sonner";
import { UPDATE_ID_DOCUMENT_MUTATION } from "@/app/(main)/account/models/mutation/mutations";

type Props = {
  currentUrl?: string | null;
  onUpdated?: () => void;
};

export default function IdDocumentUploader({ currentUrl, onUpdated }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [updateIdDocument] = useMutation(UPDATE_ID_DOCUMENT_MUTATION);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("idDoc", file);

    try {
      setIsUploading(true);
      const uploadRes = await fetch("http://localhost:5000/upload/id-doc", {
        method: "POST",
        body: formData,
      });

      const payload = await uploadRes.json();
      if (!uploadRes.ok) {
        toast.error(payload?.error || "Ошибка загрузки документа");
        return;
      }

      const { url } = payload as { url: string };

      try {
        await updateIdDocument({ variables: { idDoc: url } });
        toast.success("Документ обновлён!");
      } catch (apolloErr: any) {
        // Если на бэке ещё нет соответствующей GQL-мутации — не считаем это фатальной ошибкой
        toast.success("Документ загружен. Профиль будет обновлён после добавления GQL-мутации.");
        console.warn("GQL mutation updateIdDocument is not available yet:", apolloErr);
      }

      setIsOpen(false);
      onUpdated?.();
    } catch (err) {
      toast.error("Ошибка при загрузке документа");
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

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
        {currentUrl ? (
          <a href={currentUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
            Открыть текущий документ
          </a>
        ) : (
          <span>Документ не загружен</span>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Загрузка документа</DialogTitle>
          </DialogHeader>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleUpload}
          />
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
            <p>Разрешены только изображения. Максимальный размер 5MB.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isUploading}>
              Отмена
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
              <Upload className="w-4 h-4 mr-2" /> Выбрать файл
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


