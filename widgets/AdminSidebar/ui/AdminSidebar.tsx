"use client";

import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import {
  Award,
  Calendar,
  LayoutGrid,
  Scale,
  Settings,
  Swords,
  Trophy,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useMe } from "@/entities/user";
import { useEvent } from "@/entities/event";

type AdminNavItem = {
  name: string;
  href: string;
  match: "exact" | "prefix";
  icon: typeof Award;
};

function useAdminNav(): AdminNavItem[] {
  const params = useParams();
  const eventId = (params?.id as string) ?? "";
  const { me } = useMe();
  const { data: event } = useEvent(eventId);
  if (!eventId) return [];

  const isAdmin = me?.isAdmin || me?.isSuperAdmin;
  const isCreator =
    event?.createdBy?.id === me?.id || event?.userId === me?.id;
  const showManagementLink = isAdmin || isCreator;

  const items: AdminNavItem[] = [
    { name: "Этапы", href: `/admin/${eventId}`, match: "exact", icon: Calendar },
    {
      name: "Турнирные сетки",
      href: `/admin/${eventId}/brackets`,
      match: "prefix",
      icon: Swords,
    },
    {
      name: "Взвешивание",
      href: `/admin/${eventId}/weighing`,
      match: "prefix",
      icon: Scale,
    },
    {
      name: "Ковры",
      href: `/admin/${eventId}/mats`,
      match: "prefix",
      icon: LayoutGrid,
    },
    {
      name: "Бои",
      href: `/admin/${eventId}/fights`,
      match: "prefix",
      icon: Award,
    },
    {
      name: "Награждение",
      href: `/admin/${eventId}/awards`,
      match: "prefix",
      icon: Trophy,
    },
  ];
  if (showManagementLink) {
    items.push({
      name: "Управление",
      href: `/admin/${eventId}/management`,
      match: "prefix",
      icon: Settings,
    });
  }
  return items;
}

export function AdminSidebarNav({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = useAdminNav();
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Разделы панели"
      className={cn("flex flex-col gap-0.5", className)}
    >
      {items.map((item) => {
        const isActive =
          item.match === "exact"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => onNavigate?.()}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "text-foreground/80 hover:bg-foreground/[0.06] hover:text-foreground",
              isActive &&
                "bg-[var(--main-red)]/10 text-[var(--main-red)] hover:bg-[var(--main-red)]/15 hover:text-[var(--main-red)] dark:text-[var(--main-red)]",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSidebarHeader() {
  return (
    <div className="px-3 pb-3 pt-1">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        Админ-панель
      </p>
    </div>
  );
}
