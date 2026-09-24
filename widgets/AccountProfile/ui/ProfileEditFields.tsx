"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import { updateProfile } from "@/entities/user";
import { notify } from "@/shared/ui/notify";
import { DatePicker } from "@/shared/ui/date-picker";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { mapGender, toApiGender } from "@/shared/lib/mapGender";

type GenderValue = "MALE" | "FEMALE" | "";

type ProfileEditFieldsProps = {
  organization?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  onSaved: () => void | Promise<unknown>;
  onLogoutClick: () => void;
};

export function ProfileEditFields({
  organization: userOrganization,
  gender: userGender,
  dateOfBirth: userDateOfBirth,
  onSaved,
  onLogoutClick,
}: ProfileEditFieldsProps) {
  const [organization, setOrganization] = useState("");
  const [gender, setGender] = useState<GenderValue>("");
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(undefined);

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

  const handleSaveProfile = async () => {
    try {
      await updateProfile({
        organization: organization || null,
        gender: gender ? toApiGender(gender) : null,
        dateOfBirth: dateOfBirth ? dateOfBirth.toISOString() : null,
      });
      notify.success("Профиль обновлён!");
      await onSaved();
    } catch (err) {
      notify.error("Ошибка при обновлении профиля");
      console.error(err);
    }
  };

  return (
    <div className="space-y-5 border-t border-gray-200 pt-6 text-gray-700 dark:border-gray-700 dark:text-gray-300">
      <div>
        <Label htmlFor="organization" className="mb-2">
          Организация
        </Label>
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
          <Label htmlFor="gender" className="mb-2">
            Пол
          </Label>
          <Select
            value={gender}
            onValueChange={(value) => setGender(value as GenderValue)}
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
          <Label htmlFor="dateOfBirth" className="mb-2">
            Дата рождения
          </Label>
          <DatePicker
            id="dateOfBirth"
            date={dateOfBirth}
            onSelect={(date) => {
              startTransition(() => {
                setDateOfBirth(date);
              });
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
          onClick={onLogoutClick}
          className="h-auto shrink-0 px-0 text-sm font-normal text-red-600 hover:bg-transparent hover:text-red-700 hover:underline dark:text-red-400 dark:hover:bg-transparent dark:hover:text-red-300"
        >
          Выйти из учётной записи
        </Button>
      </div>
    </div>
  );
}
