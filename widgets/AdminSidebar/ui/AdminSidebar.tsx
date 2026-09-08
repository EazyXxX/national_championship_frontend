"use client";

import Link from "next/link";
import { usePathname, useParams, useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  ChevronDown,
  LayoutGrid,
  Scale,
  Settings,
  Swords,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { isPlatformAdmin, useMe } from "@/entities/user";
import TournamentBracketIcon from "@/shared/ui/tournament-bracket-icon";

export type AdminNavItem = {
  name: string;
  href: string;
  match: "exact" | "prefix";
  icon: LucideIcon;
};

export function useAdminNav(): AdminNavItem[] {
  const params = useParams();
  const eventId = (params?.id as string) ?? "";
  const { me } = useMe();
  if (!eventId) return [];

  const isAdmin = isPlatformAdmin(me);
  const isJudge = Boolean(me?.isJudge);

  if (!isAdmin && !isJudge) return [];

  const matsItem: AdminNavItem = {
    name: "Ковры",
    href: `/admin/${eventId}/mats`,
    match: "prefix",
    icon: LayoutGrid,
  };
  const fightsItem: AdminNavItem = {
    name: "Бои",
    href: `/admin/${eventId}/fights`,
    match: "prefix",
    icon: Swords,
  };

  // Judges (non-admin) only get operational judging sections.
  if (!isAdmin) {
    return [fightsItem, matsItem];
  }

  return [
    { name: "Этапы", href: `/admin/${eventId}`, match: "exact", icon: Calendar },
    {
      name: "Турнирные сетки",
      href: `/admin/${eventId}/brackets`,
      match: "prefix",
      icon: TournamentBracketIcon,
    },
    {
      name: "Взвешивание",
      href: `/admin/${eventId}/weighing`,
      match: "prefix",
      icon: Scale,
    },
    matsItem,
    fightsItem,
    {
      name: "Участники",
      href: `/admin/${eventId}/participants`,
      match: "prefix",
      icon: Users,
    },
    {
      name: "Награждение",
      href: `/admin/${eventId}/awards`,
      match: "prefix",
      icon: Trophy,
    },
    {
      name: "Управление",
      href: `/admin/${eventId}/management`,
      match: "prefix",
      icon: Settings,
    },
  ];
}

function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  return item.match === "exact"
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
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
        const isActive = isNavItemActive(pathname, item);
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
  const { me } = useMe();
  const label = isPlatformAdmin(me) ? "Админ-панель" : "Панель судьи";

  return (
    <div className="px-3 pb-3 pt-1">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
    </div>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const items = useAdminNav();
  const current = items.find((item) => isNavItemActive(pathname, item)) ?? items[0];

  if (items.length === 0 || !current) return null;

  const CurrentIcon = current.icon;

  return (
    <div className="mb-4 lg:hidden">
      <p className="mb-1 text-xs text-muted-foreground">Раздел соревнования</p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full justify-between gap-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <CurrentIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">{current.name}</span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-[var(--radix-dropdown-menu-trigger-width)]"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = isNavItemActive(pathname, item);
            return (
              <DropdownMenuItem
                key={item.href}
                onSelect={() => router.push(item.href)}
                className="gap-2"
              >
                <Icon className="h-4 w-4" />
                <span className="flex-1">{item.name}</span>
                {isActive ? <Check className="h-4 w-4" /> : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
