import { AlertCircle, CheckCircle } from "lucide-react";
import {
  buildProfileMetaItems,
  profileMetaStatusClass,
  type ProfileMetaItem,
  type ProfileMetaStatus,
} from "../lib/buildProfileMetaItems";
import type { PublicUserProfile } from "@/entities/user";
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
      <MetaSeparator />
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{status.label}</span>
    </span>
  );
}

function ProfileMetaRow({ item }: { item: ProfileMetaItem }) {
  const Icon = item.icon;

  return (
    <li className="flex items-start gap-2.5 text-sm text-foreground/80">
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 leading-relaxed">
        <span className="font-medium text-foreground">{item.label}</span>
        {item.value ? (
          <>
            <MetaSeparator />
            <span className="break-all">{item.value}</span>
          </>
        ) : null}
        {item.status ? <ProfileMetaStatusBadge status={item.status} /> : null}
      </p>
    </li>
  );
}

type ProfileMetaListProps = {
  user: PublicUserProfile;
  items?: ProfileMetaItem[];
};

export function ProfileMetaList({ user, items }: ProfileMetaListProps) {
  const rows = items ?? buildProfileMetaItems(user);

  if (rows.length === 0) return null;

  return (
    <ul
      className="grid gap-3 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-3"
      aria-label="Сведения о участнике"
    >
      {rows.map((item) => (
        <ProfileMetaRow key={item.id} item={item} />
      ))}
    </ul>
  );
}
