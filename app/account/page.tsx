"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useApolloClient } from "@apollo/client";
import { ME_QUERY } from "@/features/account/models/query/queries";
import { UPDATE_AVATAR_MUTATION } from "./models/mutation/mutations";
import { toast } from "sonner";
import Image from "next/image";
import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useAuthStore } from "@/features/auth/model/auth.store";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

export default function Account() {
  const { data: meData, loading, error, refetch } = useQuery(ME_QUERY);
  const [updateAvatar] = useMutation(UPDATE_AVATAR_MUTATION);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const router = useRouter();
  const apolloClient = useApolloClient();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);

  if (loading) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-muted-foreground">Загрузка профиля...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-red-500">Ошибка загрузки: {error.message}</p>
      </main>
    );
  }

  if (!meData?.me) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-gray-500">Нет данных о пользователе</p>
      </main>
    );
  }

  const { name, email, avatar, createdAt } = meData.me;

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await toBase64(file);
      await updateAvatar({ variables: { avatar: base64 } });
      toast.success("Аватар обновлён!");
      refetch();
    } catch (err) {
      console.error(err);
      toast.error("Ошибка при обновлении аватара");
    }
  };

  const toBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });

  const handleLogout = async () => {
    localStorage.removeItem("token");
    logout();
    await apolloClient.clearStore();
    router.push("/");
  };

  return (
    <main className="p-10 flex justify-center">
      <div>
        <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-8 w-full max-w-2xl">
          <div className="flex items-center gap-6 mb-8 relative">
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              className="relative cursor-pointer group"
              onClick={handleAvatarClick}
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              {avatar ? (
                <Image
                  src={avatar}
                  alt="Аватар пользователя"
                  width={96}
                  height={96}
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-300 dark:bg-zinc-700 flex items-center justify-center text-3xl font-semibold text-white">
                  {name?.charAt(0).toUpperCase()}
                </div>
              )}
              {isHovering && (
                <div className="absolute inset-0 bg-black bg-opacity-40 rounded-full flex items-center justify-center">
                  <Pencil className="text-white w-6 h-6" />
                </div>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-bold">{name}</h1>
              <p className="text-gray-500 dark:text-gray-400">{email}</p>
            </div>
          </div>

          <div className="space-y-4 text-gray-700 dark:text-gray-300">
            <div className="flex justify-between">
              <span className="font-semibold">Дата регистрации:</span>
              <span>{new Date(createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <Button
            onClick={() => setIsLogoutModalOpen(true)}
            variant='default'
            className="mt-8 ml-auto block text-sm px-4 py-2 rounded bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
          >
            Выйти из учётной записи
          </Button>
        </div>
        <Dialog open={isLogoutModalOpen} onOpenChange={setIsLogoutModalOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Подтверждение выхода</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p>Вы действительно хотите выйти из учётной записи?</p>
            </div>
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsLogoutModalOpen(false)}>
                Отмена
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleLogout}
              >
                Выйти
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
