import type { LucideIcon } from "lucide-react";
import { Gavel, Settings, User, Users } from "lucide-react";

export type HeaderNavItem = {
  name: string;
  href: string;
  icon?: LucideIcon;
  extra?: boolean;
  match?: "exact" | "prefix";
};

export function getHeaderNavItems({
  isAuthorized,
  isJudge,
  isAdmin,
}: {
  isAuthorized: boolean;
  isJudge: boolean;
  isAdmin?: boolean;
}): HeaderNavItem[] {
  if (!isAuthorized) return [];

  const items: HeaderNavItem[] = [];

  if (isAdmin) {
    items.push(
      {
        name: "Администрирование",
        href: "/admin/events",
        icon: Settings,
        extra: true,
        match: "prefix",
      },
      {
        name: "Управление пользователями",
        href: "/admin/users",
        icon: Users,
        extra: true,
        match: "prefix",
      },
    );
  }

  if (isJudge) {
    items.push({
      name: "Мои соревнования",
      href: "/admin",
      icon: Gavel,
      extra: true,
      match: "exact",
    });
  }

  items.push({
    name: "Личный кабинет",
    href: "/account",
    icon: User,
  });

  return items;
}

export function headerNavHasExtras(items: HeaderNavItem[]): boolean {
  return items.some((item) => item.extra);
}
