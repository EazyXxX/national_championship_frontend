import { FileText, Mail, type LucideIcon } from "lucide-react";
import type { PublicUserProfile } from "@/entities/user";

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

export function buildProfileMetaItems(
  user: PublicUserProfile,
  /** Признак приходит отдельной ручкой: публичный профиль ссылку на документ не отдаёт. */
  hasIdDoc: boolean,
): ProfileMetaItem[] {
  const emailVerified = "emailVerified" in user && user.emailVerified;

  const items: ProfileMetaItem[] = [
    {
      id: "email",
      icon: Mail,
      label: "Email",
      value: user.email,
      status:
        "emailVerified" in user
          ? {
              kind: emailVerified ? "success" : "warning",
              label: emailVerified ? "подтверждён" : "не подтверждён",
            }
          : undefined,
    },
    {
      id: "id-doc",
      icon: FileText,
      label: "Документ",
      status: {
        kind: hasIdDoc ? "success" : "warning",
        label: hasIdDoc ? "загружен" : "не загружен",
      },
    },
  ];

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
