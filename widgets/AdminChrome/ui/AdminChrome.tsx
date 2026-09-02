"use client";

import Link from "next/link";
import Image from "next/image";
import { Award, Calendar, ChevronLeft, LayoutGrid, Scale, Settings } from "lucide-react";
import { ThemeToggle } from "@/features/theme";
import { useParams, useSearchParams } from "next/navigation";
import { Button } from "@/shared/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { useMe } from "@/entities/user";
import { useEvent } from "@/entities/event";
import {
  ORG_LEGAL_FORM,
  ORG_RIGHTS_RESERVED,
  ORG_SHORT_NAME,
} from "@/shared/config/org";
import { PAGE_SHELL_CLASS } from "@/shared/config/layout";
import MobileMenu from "@/widgets/Header/ui/MobileMenu";
import type { HeaderNavItem } from "@/widgets/Header/lib/headerNavItems";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const eventId = params?.id as string;
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get("fullscreen") === "1";
  const { me } = useMe();
  const { data: event } = useEvent(eventId);

  const user = me;
  const isAdmin = user?.isAdmin || user?.isSuperAdmin;
  const isCreator = event?.createdBy?.id === user?.id || event?.userId === user?.id;
  const showManagementLink = isAdmin || isCreator;

  const navItems: HeaderNavItem[] = eventId
    ? [
        { name: "Событие", href: `/admin/${eventId}`, match: "exact", icon: Calendar },
        { name: "Взвешивание", href: `/admin/${eventId}/weighing`, icon: Scale },
        { name: "Ковры", href: `/admin/${eventId}/mats`, icon: LayoutGrid },
        { name: "Награждение", href: `/admin/${eventId}/awards`, icon: Award },
        ...(showManagementLink
          ? [{ name: "Управление", href: `/admin/${eventId}/management`, icon: Settings }]
          : []),
      ]
    : [];

  if (isFullscreen) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">
        {children}
      </div>
    );
  }

  return (
    <>
      <header className="relative flex h-20 items-center justify-between gap-3 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link href="/" className="shrink-0">
            <Image
              width="60"
              height="60"
              alt="logo"
              src="/pankr_logo.png"
              className="max-w-[50px] lg:max-w-[60px] transition-opacity duration-200 hover:opacity-88"
              priority
            />
          </Link>
          <div className="min-w-0 pb-1">
            <span className="hidden text-xs text-[var(--common-white-80)] italic sm:block">
              Административная панель
            </span>
            <h1
              className="truncate text-lg font-bold text-[var(--common-white)]"
              style={{
                textShadow: "1px 1px 2px rgba(0, 0, 0, 0.3)",
              }}
            >
              {ORG_SHORT_NAME}
            </h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-6">
          <TooltipProvider>
            <Tooltip delayDuration={500}>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="ghost"
                  size="icon"
                  className="rounded-full border-0 bg-white/20 text-white hover:bg-white/30"
                >
                  <Link href={`/events/${eventId}`}>
                    <ChevronLeft className="h-5 w-5" />
                    <span className="sr-only">Возврат к странице события</span>
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent light side="bottom">
                <p>Возврат к странице события</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <nav className="hidden items-center gap-4 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-medium text-white transition-colors duration-200 hover:text-[var(--common-white-80)]"
              >
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="lg:hidden">
            <MobileMenu routes={navItems} label="Разделы панели" />
          </div>
          <ThemeToggle />
        </div>
      </header>
      <div className={`min-h-dvh bg-gray-50 dark:bg-zinc-900 ${PAGE_SHELL_CLASS}`}>{children}</div>
      <footer className="bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <div className="mx-auto max-w-lg text-xs leading-relaxed text-[var(--common-white-80)]">
          <p>
            © {new Date().getFullYear()} {ORG_LEGAL_FORM}
          </p>
          <p>«{ORG_SHORT_NAME}».</p>
          <p>{ORG_RIGHTS_RESERVED}</p>
        </div>
      </footer>
    </>
  );
}
