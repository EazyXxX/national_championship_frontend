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
import { formatDate, formatDateTimeRu } from "@/shared/lib/date/formatDate";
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
      <main className="flex justify-center items-center min-h-[50vh]">
        <Loader size="lg" label="Загрузка профиля..." />
      </main>
    );
  }
  if (error) return <main>Ошибка: {error.message}</main>;
  if (!me) {
    return (
      <main className="flex justify-center py-10 px-4">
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

  const { name, email, avatar, createdAt, idDoc } = me;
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
    <main className="p-10 flex justify-center">
      <div>
        <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-8 w-full max-w-3xl">
          {me.emailVerified === false && (
            <div className="mb-6">
              <VerifyEmailNotice email={email} />
            </div>
          )}
          {returnTo && me.emailVerified && (
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-zinc-800 dark:text-gray-300">
              {profileIncomplete && <p>Заполните данные профиля.</p>}
              <Link
                href={returnTo}
                className={`${profileIncomplete ? "mt-2 " : ""}inline-block text-blue-700 hover:underline dark:text-blue-300`}
              >
                Вернуться к событию
              </Link>
            </div>
          )}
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
                      src={normalizeMediaUrl(avatar) || avatar}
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
              <span>{formatDate(createdAt, { day: "2-digit", month: "2-digit", year: "numeric" })}</span>
            </div>
            <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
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
              <div>
                <Label htmlFor="gender" className="mb-2">Пол</Label>
                <Select
                  value={gender}
                  onValueChange={(value) => setGender(value as "MALE" | "FEMALE" | "")}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Выберите пол" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Мужской</SelectItem>
                    <SelectItem value="FEMALE">Женский</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="dateOfBirth" className="mb-2">Дата рождения</Label>
                <DatePicker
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
              <Button
                variant="sameOutline"
                onClick={handleSaveProfile}
                className="mt-2 disabled:cursor-not-allowed"
                disabled={!hasChanges}
              >
                Сохранить изменения
              </Button>
            </div>
          </div>
          <Button
            onClick={() => setIsLogoutModalOpen(true)}
            variant='destructive'
            className="mt-8 ml-auto block"
          >
            Выйти из учётной записи
          </Button>
        </div>
        {/* Мои регистрации */}
        <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-8 w-full max-w-3xl mt-8">
          <h2 className="text-xl font-bold mb-6">Мои регистрации:</h2>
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
                    <div className="flex items-center gap-3 min-w-0">
                      <Calendar className="w-5 h-5 text-blue-500 shrink-0" />
                      {(() => {
                        const { date, time } = formatDateTimeRu(reg.event.date ?? "");
                        return (
                          <span className="flex flex-col items-center justify-center bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-semibold px-2 py-1 rounded mr-2 min-h-[2.5em] text-center align-middle leading-tight">
                            <span>{date}</span>
                            <span>{time}</span>
                          </span>
                        );
                      })()}
                      <a
                        href={`/events/${reg.event.id}`}
                        className="break-words whitespace-pre-line text-lg font-semibold text-blue-700 dark:text-blue-300 group-hover:underline"
                        style={{ wordBreak: 'break-word', maxWidth: '100%' }}
                        title={reg.event.title}
                      >
                        {reg.event.title}
                      </a>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mt-1 sm:mt-0">
                      <MapPin className="w-4 h-4 text-green-500" />
                      <span className="truncate max-w-[180px]" title={reg.event.location}>{reg.event.location}</span>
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
