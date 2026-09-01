"use client";

import { useRef, useState, useEffect, useMemo, startTransition } from "react";
import { IdDocumentUploader, useMe, removeAvatar, updateProfile, uploadAvatar } from "@/entities/user";
import { notify } from "@/shared/ui/notify";
import Image from "next/image";
import Link from "next/link";
import { Pencil, User, Upload, Trash2, Calendar, MapPin } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { DatePicker } from "@/shared/ui/date-picker";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { AuthForm, ForgotPasswordDialog, resolveNextPath, useAuthStore, VerifyEmailNotice } from "@/features/auth";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { formatDateTimeRu } from "@/shared/lib/date/formatDate";
import { normalizeMediaUrl } from "@/shared/config/api";
import {
  getMyEventRegistrations,
  type EventRegistrationDto,
} from "@/entities/event";
import { mapGender, toApiGender } from "@/shared/lib/mapGender";

export default function Account() {
  const { me, loading, error, refetch } = useMe();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isAvatarPopoverOpen, setIsAvatarPopoverOpen] = useState(false);
  const router = useRouter();
  const returnTo = resolveNextPath(useSearchParams().get("next"));
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "">("");
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(undefined);
  const [registrations, setRegistrations] = useState<
    EventRegistrationDto[] | undefined
  >(undefined);

  const userOrganization = me?.organization;
  const userGender = me?.gender;
  const userDateOfBirth = me?.dateOfBirth;

  const originalOrganization = useMemo(
    () => userOrganization || "",
    [userOrganization],
  );
  const originalGender = useMemo(
    () => (userGender ? mapGender(userGender) : ""),
    [userGender],
  );
  const originalDateOfBirth = useMemo(() => {
    if (userDateOfBirth) {
      return new Date(userDateOfBirth);
    }
    return undefined;
  }, [userDateOfBirth]);

  useEffect(() => {
    if (userOrganization !== undefined) {
      setOrganization(userOrganization || "");
    }
    if (userGender !== undefined) {
      setGender(userGender ? mapGender(userGender) : "");
    }
    if (userDateOfBirth !== undefined && userDateOfBirth) {
      const date = new Date(userDateOfBirth);
      setDateOfBirth(date);
    } else if (userDateOfBirth === null) {
      setDateOfBirth(undefined);
    }
  }, [userOrganization, userGender, userDateOfBirth]);

  useEffect(() => {
    if (!me) {
      setRegistrations(undefined);
      return;
    }
    let cancelled = false;
    setRegistrations(undefined);
    void getMyEventRegistrations()
      .then((list) => {
        if (!cancelled) setRegistrations(list ?? []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setRegistrations([]);
        notify.error("Ошибка загрузки регистраций");
      });
    return () => {
      cancelled = true;
    };
  }, [me?.id]);

  const hasChanges = useMemo(() => {
    const orgChanged = organization !== originalOrganization;
    const genderChanged = gender !== originalGender;

    let dateChanged = false;
    if (dateOfBirth && originalDateOfBirth) {
      dateChanged = dateOfBirth.getTime() !== originalDateOfBirth.getTime();
    } else if (dateOfBirth !== originalDateOfBirth) {
      dateChanged = true;
    }

    return orgChanged || genderChanged || dateChanged;
  }, [
    organization,
    originalOrganization,
    gender,
    originalGender,
    dateOfBirth,
    originalDateOfBirth,
  ]);

  if (loading && !me) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-4">
        <Loader size="lg" label="Загрузка профиля..." />
      </main>
    );
  }
  if (error) return <main className="px-4 py-6">Ошибка: {error.message}</main>;
  if (!me) {
    return (
      <main className="flex justify-center px-4 py-6 sm:px-6 sm:py-10">
        <div className="w-full max-w-[550px]">
          <AuthForm
            onForgotPassword={(email) => {
              setForgotEmail(email);
              setIsForgotOpen(true);
            }}
          />
          <ForgotPasswordDialog
            open={isForgotOpen}
            email={forgotEmail}
            onOpenChange={setIsForgotOpen}
          />
        </div>
      </main>
    );
  }

  const { name, email, avatar, idDoc } = me;
  const profileIncomplete = !me.gender?.trim() || !me.dateOfBirth?.trim();

  const handleAvatarClick = () => {
    setIsAvatarPopoverOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await uploadAvatar(file);
      notify.success("Аватар обновлён!");
      await refetch();
      setIsAvatarPopoverOpen(false);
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
      await refetch();
      setIsAvatarPopoverOpen(false);
    } catch (err) {
      notify.error("Ошибка при удалении аватара");
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    logout();
    router.push("/");
  };

  const handleSaveProfile = async () => {
    try {
      await updateProfile({
        organization: organization || null,
        gender: gender ? toApiGender(gender) : null,
        dateOfBirth: dateOfBirth ? dateOfBirth.toISOString() : null,
      });
      notify.success("Профиль обновлён!");
      await refetch();
    } catch (err) {
      notify.error("Ошибка при обновлении профиля");
      console.error(err);
    }
  };

  return (
    <main className="flex justify-center px-4 py-6 sm:px-6 sm:py-8 lg:p-10">
      <div className="w-full max-w-3xl space-y-6 sm:space-y-8">
        {me.emailVerified === false && (
          <VerifyEmailNotice email={email} />
        )}
        {me.emailVerified && (profileIncomplete || returnTo) && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-zinc-800 dark:text-gray-300">
            {profileIncomplete && <p>Заполните данные профиля.</p>}
            {returnTo && (
              <Link
                href={returnTo}
                className={`${profileIncomplete ? "mt-2 " : ""}inline-block text-blue-700 hover:underline dark:text-blue-300`}
              >
                Вернуться к событию
              </Link>
            )}
          </div>
        )}
        <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
          <div className="relative mb-6 flex items-center gap-4 sm:mb-8 sm:gap-6">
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
                  className="relative h-16 w-16 shrink-0 cursor-pointer group sm:h-24 sm:w-24"
                  onClick={handleAvatarClick}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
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
                  {(isHovering || isAvatarPopoverOpen) && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                      <Pencil className="h-5 w-5 text-white sm:h-6 sm:w-6" />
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
                      className="justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={handleDeleteAvatar}
                    >
                      <Trash2 className="h-4 w-4" />
                      Удалить аватар
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            <div className="min-w-0">
              <h1 className="text-xl font-bold break-words sm:text-2xl">{name}</h1>
              <p className="break-all text-sm text-gray-500 dark:text-gray-400 sm:text-base">{email}</p>
            </div>
          </div>
          <div className="space-y-5 border-t border-gray-200 pt-6 text-gray-700 dark:border-gray-700 dark:text-gray-300">
            <div>
              <Label htmlFor="organization" className="mb-2">Организация</Label>
              <Input
                id="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Название организации/клуба"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="min-w-0">
                <Label htmlFor="gender" className="mb-2">Пол</Label>
                <Select
                  value={gender}
                  onValueChange={(value) => setGender(value as "MALE" | "FEMALE" | "")}
                >
                  <SelectTrigger id="gender" className="mt-1 w-full">
                    <SelectValue placeholder="Выберите пол" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Мужской</SelectItem>
                    <SelectItem value="FEMALE">Женский</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0">
                <Label htmlFor="dateOfBirth" className="mb-2">Дата рождения</Label>
                <DatePicker
                  id="dateOfBirth"
                  date={dateOfBirth}
                  onSelect={(date) => {
                    startTransition(() => {
                      setDateOfBirth(date)
                    })
                  }}
                  placeholder="Выберите дату рождения"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 pt-2">
              <Button
                onClick={handleSaveProfile}
                className="h-11 w-full !border-0 bg-zinc-900 text-white shadow-none outline-none ring-0 hover:bg-zinc-800 disabled:cursor-not-allowed dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 sm:h-9"
                disabled={!hasChanges}
              >
                Сохранить изменения
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsLogoutModalOpen(true)}
                className="h-auto self-center px-0 text-sm font-normal text-red-600 hover:bg-transparent hover:text-red-700 hover:underline dark:text-red-400 dark:hover:bg-transparent dark:hover:text-red-300"
              >
                Выйти из учётной записи
              </Button>
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
          <h2 className="mb-3 text-lg font-bold sm:text-xl">Мои регистрации:</h2>
          {registrations === undefined ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка регистраций..." />
            </div>
          ) : registrations.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">Вы пока не зарегистрированы ни на одно событие.</p>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {registrations.map((reg) => {
                if (!reg.event) return null;
                return (
                  <li
                    key={reg.id}
                    className="group py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-2 rounded-lg transition bg-transparent hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Calendar className="h-5 w-5 shrink-0 text-blue-500" />
                      {(() => {
                        const { date, time } = formatDateTimeRu(reg.event.date ?? "");
                        return (
                          <span className="mr-0 flex min-h-[2.5em] shrink-0 flex-col items-center justify-center rounded bg-blue-100 px-2 py-1 text-center text-xs font-semibold leading-tight text-blue-800 dark:bg-blue-900 dark:text-blue-200 sm:mr-2">
                            <span>{date}</span>
                            <span>{time}</span>
                          </span>
                        );
                      })()}
                      <a
                        href={`/events/${reg.event.id}`}
                        className="min-w-0 break-words text-base font-semibold text-blue-700 group-hover:underline dark:text-blue-300 sm:text-lg"
                        title={reg.event.title}
                      >
                        {reg.event.title}
                      </a>
                    </div>
                    <div className="flex min-w-0 items-center gap-2 text-sm text-gray-500 dark:text-gray-400 sm:mt-0">
                      <MapPin className="h-4 w-4 shrink-0 text-green-500" />
                      <span className="truncate" title={reg.event.location}>{reg.event.location}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <IdDocumentUploader
          currentUrl={idDoc}
          disabled={me.emailVerified === false}
          onUpdated={() => {
            void refetch();
          }}
        />
        <ConfirmModal
          open={isLogoutModalOpen}
          onOpenChange={setIsLogoutModalOpen}
          title="Подтверждение выхода"
          description="Вы действительно хотите выйти из учётной записи?"
          confirmLabel="Выйти"
          variant="destructive"
          onConfirm={handleLogout}
        />
      </div>
    </main>
  );
}
