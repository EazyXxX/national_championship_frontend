"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useApolloClient } from "@apollo/client";
import { ME_QUERY } from "@/features/account/models/query/queries";
import { UPDATE_AVATAR_MUTATION, DELETE_USER_AVATAR_MUTATION } from "./models/mutation/mutations";
import { toast } from "sonner";
import Image from "next/image";
import { Pencil, User, Upload, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useAuthStore } from "@/features/auth/model/auth.store";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

export default function Account() {
  const { data: meData, loading, error, refetch } = useQuery(ME_QUERY);
  const [updateAvatar] = useMutation(UPDATE_AVATAR_MUTATION);
  const [deleteUserAvatar] = useMutation(DELETE_USER_AVATAR_MUTATION);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isAvatarPopoverOpen, setIsAvatarPopoverOpen] = useState(false);
  const router = useRouter();
  const apolloClient = useApolloClient();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);

  if (loading) return <main>Загрузка профиля...</main>;
  if (error) return <main>Ошибка: {error.message}</main>;
  if (!meData?.me) return <main>Нет данных о пользователе</main>;

  const { name, email, avatar, createdAt } = meData.me;

  const handleAvatarClick = () => {
    setIsAvatarPopoverOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // 1. Загрузка файла на сервер
      const formData = new FormData();
      formData.append("avatar", file);

      const uploadRes = await fetch("http://localhost:5000/upload/avatar", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("Ошибка загрузки файла");
      const { url } = await uploadRes.json();

      // 2. Привязка аватара к пользователю через GraphQL
      await updateAvatar({ variables: { avatar: url } });
      toast.success("Аватар обновлён!");
      refetch();
      setIsAvatarPopoverOpen(false);
    } catch (err) {
      toast.error("Ошибка при загрузке аватара");
      console.error(err);
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      await deleteUserAvatar();
      toast.success("Аватар удалён!");
      refetch();
      setIsAvatarPopoverOpen(false);
    } catch (err) {
      toast.error("Ошибка при удалении аватара");
      console.error(err);
    }
  };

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
            <Popover open={isAvatarPopoverOpen} onOpenChange={setIsAvatarPopoverOpen}>
              <PopoverTrigger asChild>
                <div
                  className="relative cursor-pointer group w-24 h-24"
                  onClick={handleAvatarClick}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
                >
                  {avatar ? (
                    <Image
                      src={avatar}
                      alt="Аватар пользователя"
                      fill
                      className="rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gray-300 dark:bg-zinc-700 flex items-center justify-center">
                      <User className="w-12 h-12 text-white opacity-80" />
                    </div>
                  )}
                  {(isHovering || isAvatarPopoverOpen) && (
                    <div className="absolute inset-0 bg-black bg-opacity-40 rounded-full flex items-center justify-center">
                      <Pencil className="text-white w-6 h-6" />
                    </div>
                  )}
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-48 p-2">
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    className="justify-start gap-2"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" />
                    Загрузить аватар
                  </Button>
                  {avatar && (
                    <Button
                      variant="ghost"
                      className="justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={handleDeleteAvatar}
                    >
                      <Trash2 className="h-4 w-4" />
                      Удалить аватар
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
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
