import { FileText, Mail, type LucideIcon } from "lucide-react";

export type ProfileMetaStatus = {
  label: string;
  kind: "success" | "warning";
};

export type ProfileMetaItem = {
  id: string;
  icon: LucideIcon;
  label: string;
  value?: string;
  status?: ProfileMetaStatus;
};

/**
 * Поля карточки участника, по которым строится список метаданных.
 *
 * `email` и `emailVerified` приходят только из админской ручки
 * (`GET /users/:id`) — публичный профиль их не отдаёт (152-ФЗ), поэтому оба
 * необязательны и строка «Email» рисуется только при известном адресе.
 */
export type ProfileMetaUser = {
  email?: string;
  emailVerified?: boolean;
};

export function buildProfileMetaItems(
  user: ProfileMetaUser,
  /** Есть ли у участника загруженный документ (админская ручка). */
  hasIdDoc: boolean,
): ProfileMetaItem[] {
  const items: ProfileMetaItem[] = [];

  if (user.email) {
    items.push({
      id: "email",
      icon: Mail,
      label: "Email",
      value: user.email,
      status:
        typeof user.emailVerified === "boolean"
          ? {
              kind: user.emailVerified ? "success" : "warning",
              label: user.emailVerified ? "подтверждён" : "не подтверждён",
            }
          : undefined,
    });
  }

  items.push({
    id: "id-doc",
    icon: FileText,
    label: "Документ",
    status: {
      kind: hasIdDoc ? "success" : "warning",
      label: hasIdDoc ? "загружен" : "не загружен",
    },
  });

  // Справки и другие документы — добавлять сюда или отдельной секцией ниже.

  return items;
}

export function profileMetaStatusClass(
  kind: ProfileMetaStatus["kind"],
): string {
  return kind === "success"
    ? "text-emerald-700 dark:text-emerald-400"
    : "text-amber-700 dark:text-amber-400";
}
