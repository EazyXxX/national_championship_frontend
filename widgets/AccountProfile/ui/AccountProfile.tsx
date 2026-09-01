"use client";

import { useRef, useState, useEffect, useMemo, startTransition } from "react";
import { IdDocumentUploader, useMe, removeAvatar, updateProfile, uploadAvatar } from "@/entities/user";
import { notify } from "@/shared/ui/notify";
import Image from "next/image";
import Link from "next/link";
import { Pencil, User, Trash2, MapPin, Info } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { DatePicker } from "@/shared/ui/date-picker";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { AuthForm, ForgotPasswordDialog, resolveNextPath, useAuthStore, VerifyEmailNotice } from "@/features/auth";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { formatDateTimeRu } from "@/shared/lib/date/formatDate";
import { normalizeMediaUrl } from "@/shared/config/api";
import {
  formatEventTitle,
  getMyEventRegistrations,
  type EventRegistrationDto,
} from "@/entities/event";
import { mapGender, toApiGender } from "@/shared/lib/mapGender";

export default function Account() {
  const { me, loading, error, refetch } = useMe();
  const fileInputRef = useRef<HTMLInputElement>(null);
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
      <main className="flex min-h-[50vh] items-center justify-center">
        <Loader size="lg" label="Загрузка профиля..." />
      </main>
    );
  }
  if (error) return <main>Ошибка: {error.message}</main>;
  if (!me) {
    return (
      <main className="flex justify-center">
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await uploadAvatar(file);
      notify.success("Аватар обновлён!");
      await refetch();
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
    <main>
      <div className="w-full space-y-6 sm:space-y-8">
        {me.emailVerified === false && (
          <VerifyEmailNotice email={email} />
        )}
        {me.emailVerified && (profileIncomplete || returnTo) && (
          <div className="rounded-xl border border-blue-300/80 bg-blue-50 px-4 py-3 text-sm text-blue-950 dark:border-blue-700/70 dark:bg-blue-950/40 dark:text-blue-50">
            <div className="flex min-w-0 items-start gap-2.5">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-200"
                aria-hidden
              />
              <div className="min-w-0">
                {profileIncomplete && <p>Заполните данные профиля.</p>}
                {returnTo && (
                  <Link
                    href={returnTo}
                    className={`${profileIncomplete ? "mt-2 " : ""}inline-block text-blue-800 underline-offset-2 hover:underline dark:text-blue-200`}
                  >
                    Вернуться к событию
                  </Link>
                )}
              </div>
            </div>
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
            <div className="flex w-full flex-col items-center gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <Button
                onClick={handleSaveProfile}
                className="h-11 w-full max-w-md !border-0 bg-zinc-900 text-white shadow-none outline-none ring-0 hover:bg-zinc-800 disabled:cursor-not-allowed dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 sm:h-9 sm:w-auto sm:max-w-none sm:px-6"
                disabled={!hasChanges}
              >
                Сохранить изменения
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsLogoutModalOpen(true)}
                className="h-auto shrink-0 px-0 text-sm font-normal text-red-600 hover:bg-transparent hover:text-red-700 hover:underline dark:text-red-400 dark:hover:bg-transparent dark:hover:text-red-300"
              >
                Выйти из учётной записи
              </Button>
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
          <h2 className="mb-4 text-base font-bold sm:text-xl">Мои регистрации</h2>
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
                const { date, time } = formatDateTimeRu(reg.event.date ?? "");
                return (
                  <li key={reg.id}>
                    <Link
                      href={`/events/${reg.event.id}`}
                      className="group flex min-h-11 touch-manipulation flex-col gap-2.5 rounded-lg py-3.5 [-webkit-tap-highlight-color:transparent] transition-colors hover:bg-blue-50/70 active:bg-blue-100/80 dark:hover:bg-blue-950/40 dark:active:bg-blue-950/60 md:flex-row md:items-start md:gap-3 md:px-2"
                    >
                      <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-md bg-blue-100 px-3 py-1.5 dark:bg-blue-900 md:h-12 md:w-[4.75rem] md:flex-col md:justify-center md:gap-0 md:px-1.5 md:py-0">
                        <span className="text-sm font-semibold leading-tight text-blue-800 dark:text-blue-200 md:text-xs">
                          {date}
                        </span>
                        {time ? (
                          <span className="text-sm font-medium leading-tight text-blue-800 dark:text-blue-200 md:mt-0.5 md:text-[11px] md:font-semibold">
                            <span className="md:hidden">в {time}</span>
                            <span className="hidden md:inline">{time}</span>
                          </span>
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug text-blue-700 [overflow-wrap:anywhere] group-hover:underline group-active:underline dark:text-blue-300 sm:text-base">
                          {formatEventTitle(reg.event.title)}
                        </span>
                        {reg.event.location ? (
                          <span className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-gray-500 dark:text-gray-400">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500" aria-hidden />
                            <span className="min-w-0 [overflow-wrap:anywhere]">
                              {reg.event.location}
                            </span>
                          </span>
                        ) : null}
                      </span>
                    </Link>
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
