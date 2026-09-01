"use client";

import { useRef } from "react";
import Image from "next/image";
import { Pencil, User, Trash2 } from "lucide-react";
import { notify } from "@/shared/ui/notify";
import { normalizeMediaUrl } from "@/shared/config/api";
import { removeAvatar, uploadAvatar } from "@/entities/user";

type ProfileAvatarProps = {
  name: string | null;
  email: string;
  avatar?: string | null;
  onUpdated: () => void | Promise<unknown>;
};

export function ProfileAvatar({
  name,
  email,
  avatar,
  onUpdated,
}: ProfileAvatarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await uploadAvatar(file);
      notify.success("Аватар обновлён!");
      await onUpdated();
    } catch (err) {
      notify.error("Ошибка при загрузке аватара");
      console.error(err);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      await removeAvatar();
      notify.success("Аватар удалён!");
      await onUpdated();
    } catch (err) {
      notify.error("Ошибка при удалении аватара");
      console.error(err);
    }
  };

  return (
    <div className="relative mb-6 flex items-center gap-4 sm:mb-8 sm:gap-6">
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="relative h-16 w-16 shrink-0 sm:h-24 sm:w-24">
        <button
          type="button"
          className="group relative h-full w-full cursor-pointer rounded-full"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Загрузить аватар"
        >
          {avatar ? (
            <Image
              src={normalizeMediaUrl(avatar) || avatar}
              alt="Аватар пользователя"
              fill
              className="rounded-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-300 dark:bg-zinc-700">
              <User className="h-8 w-8 text-white opacity-80 sm:h-12 sm:w-12" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Pencil className="h-5 w-5 text-white sm:h-6 sm:w-6" />
          </div>
        </button>
        {avatar && (
          <button
            type="button"
            className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-700"
            onClick={() => void handleDeleteAvatar()}
            aria-label="Удалить аватар"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="min-w-0">
        <h1 className="text-xl font-bold break-words sm:text-2xl">{name}</h1>
        <p className="break-all text-sm text-gray-500 dark:text-gray-400 sm:text-base">
          {email}
        </p>
      </div>
    </div>
  );
}
