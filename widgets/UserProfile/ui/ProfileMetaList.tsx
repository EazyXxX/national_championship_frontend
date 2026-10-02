import { AlertCircle, CheckCircle } from "lucide-react";
import {
  buildProfileMetaItems,
  profileMetaStatusClass,
  type ProfileMetaItem,
  type ProfileMetaStatus,
  type ProfileMetaUser,
} from "../lib/buildProfileMetaItems";
import { cn } from "@/shared/lib/utils";

function MetaSeparator() {
  return (
    <span className="text-foreground/35 select-none" aria-hidden>
      {" · "}
    </span>
  );
}

function ProfileMetaStatusBadge({ status }: { status: ProfileMetaStatus }) {
  const Icon = status.kind === "success" ? CheckCircle : AlertCircle;

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 font-medium whitespace-nowrap",
        profileMetaStatusClass(status.kind),
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{status.label}</span>
    </span>
  );
}

function ProfileMetaRow({ item }: { item: ProfileMetaItem }) {
  const Icon = item.icon;

  return (
    <li className="flex items-start gap-3 py-3.5 sm:py-4">
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-foreground/70"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{item.label}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-foreground/80">
          {item.value ? <span className="break-all">{item.value}</span> : null}
          {item.value && item.status ? <MetaSeparator /> : null}
          {item.status ? <ProfileMetaStatusBadge status={item.status} /> : null}
        </p>
      </div>
    </li>
  );
}

type ProfileMetaListProps = {
  /**
   * Сведения о пользователе. `email`/`emailVerified` приходят только из
   * админской ручки — публичный профиль их не отдаёт (152-ФЗ).
   */
  user: ProfileMetaUser;
  /** Есть ли у участника загруженный документ (админская ручка, не публичный профиль). */
  hasIdDoc: boolean;
  items?: ProfileMetaItem[];
};

export function ProfileMetaList({
  user,
  hasIdDoc,
  items,
}: ProfileMetaListProps) {
  const rows = items ?? buildProfileMetaItems(user, hasIdDoc);

  if (rows.length === 0) return null;

  return (
    <ul
      className="grid grid-cols-1 divide-y divide-foreground/15 border-t border-foreground/15 sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 sm:[&>li]:border-b sm:[&>li]:border-foreground/15"
      aria-label="Сведения о участнике"
    >
      {rows.map((item) => (
        <ProfileMetaRow key={item.id} item={item} />
      ))}
    </ul>
  );
}
