"use client";

import { Fragment, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useParams, useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  LayoutGrid,
  LogOut,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { useAuthStore } from "@/shared/lib/auth";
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

  if (!isAdmin) return [];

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

  return [
    { name: "Этапы", href: `/admin/${eventId}`, match: "exact", icon: Calendar },
    {
      name: "Статистика",
      href: `/admin/${eventId}/stats`,
      match: "prefix",
      icon: BarChart3,
    },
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
  return (
    <div className="px-3 pb-3 pt-1">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        Админ-панель
      </p>
    </div>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthorized, logout } = useAuthStore();
  const items = useAdminNav();

  // Триггер Radix (react-dropdown-menu 2.1.6) открывает меню уже на pointerdown.
  // Из-за этого на тач-устройствах меню открывалось, когда пользователь начинал
  // скроллить страницу пальцем над sticky-шапкой (pointerdown приходит раньше,
  // чем браузер понимает, что жест — это скролл). Поэтому для touch/pen мы
  // блокируем открытие по pointerdown и открываем меню только по короткому «тапу»:
  // в onPointerUp при сдвиге меньше 10px. Скролл-жест получает pointercancel
  // (или сдвиг за порог) — меню не открывается, страница скроллится как раньше.
  const [menuOpen, setMenuOpen] = useState(false);
  const tapRef = useRef<{ x: number; y: number; menuWasOpen: boolean } | null>(null);

  const current = items.find((item) => isNavItemActive(pathname, item)) ?? items[0];

  if (items.length === 0 || !current) return null;

  const CurrentIcon = current.icon;

  return (
    <div className="sticky top-0 z-20 -mx-3 mb-4 border-b border-border/60 bg-gray-50/95 px-3 py-3 backdrop-blur supports-[backdrop-filter]:bg-gray-50/80 dark:bg-zinc-900/95 dark:supports-[backdrop-filter]:bg-zinc-900/80 sm:-mx-5 sm:px-5 lg:hidden">
      <p className="mb-1 text-xs text-muted-foreground">Раздел соревнования</p>
      <div className="flex items-center gap-2">
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            asChild
            onPointerDown={(event) => {
              if (event.pointerType === "mouse") return;
              event.preventDefault();
              tapRef.current = { x: event.clientX, y: event.clientY, menuWasOpen: menuOpen };
            }}
            onPointerUp={(event) => {
              if (event.pointerType === "mouse") return;
              const tap = tapRef.current;
              tapRef.current = null;
              if (!tap) return;
              if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) >= 10) return;
              setMenuOpen(!tap.menuWasOpen);
            }}
            onPointerCancel={() => {
              tapRef.current = null;
            }}
          >
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 justify-between gap-2"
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
            {items.map((item, index) => {
              const Icon = item.icon;
              const isActive = isNavItemActive(pathname, item);
              return (
                <Fragment key={item.href}>
                  {index > 0 ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuItem
                    onSelect={() => {
                      if (isActive) return;
                      router.push(item.href);
                    }}
                    className="gap-2"
                  >
                    <Icon className="h-4 w-4" />
                    <span className="flex-1">{item.name}</span>
                    {isActive ? <Check className="h-4 w-4" /> : null}
                  </DropdownMenuItem>
                </Fragment>
              );
            })}
            {isAuthorized && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
                  onSelect={() => {
                    logout();
                    router.push("/");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Выйти</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
