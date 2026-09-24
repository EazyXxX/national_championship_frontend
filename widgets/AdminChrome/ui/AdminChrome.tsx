"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ThemeToggle } from "@/features/theme";
import { AuthButton } from "@/features/auth";
import { useAuthStore } from "@/shared/lib/auth";
import { useAuthReady, usePermissionsStore } from "@/entities/user";
import { useAppFullscreenLayout } from "@/shared/hooks/useDocumentFullscreen";
import {
  MainNavigation,
  getHeaderNavItems,
  headerNavHasExtras,
  type HeaderNavItem,
} from "@/widgets/Header";
import Footer from "@/widgets/Footer";
import {
  AdminSidebarNav,
  AdminSidebarHeader,
  AdminMobileNav,
} from "@/widgets/AdminSidebar";
import {
  hideNavigationVeil,
  isNavigationVeilVisible,
  showNavigationVeil,
} from "@/shared/ui/navigation-veil";

/**
 * Скрывает шторку при смене раздела, если её никто не держит и не снимет:
 * экраны с данными снимают её сами (скелетон держит, готовность отпускает),
 * а статичные страницы (настройки, форма события) — нет. Вызов идемпотентен.
 */
function useVeilOnPathChange(): void {
  const pathname = usePathname();
  useEffect(() => {
    hideNavigationVeil();
  }, [pathname]);
}

/**
 * Показывает шторку на тап по любой внутренней ссылке админки (capture-фаза
 * срабатывает до перехода) — до кадров переразметки разделов.
 */
function useVeilOnLinkClick(): void {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (
        event.target as HTMLElement | null
      )?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      // Ссылка ведёт туда же, где мы уже находимся — перехода не будет.
      if (anchor.pathname === window.location.pathname) return;
      if (isNavigationVeilVisible()) return;
      // Переход «вперёд»: заморозить страницу на текущей позиции — кадры до
      // постановки шторки (уход обвязки) не должны сдвигать контент.
      showNavigationVeil({ lockScroll: true });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () =>
      document.removeEventListener("click", onClick, { capture: true });
  }, []);
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isFullscreen = useAppFullscreenLayout();
  const { isAuthorized } = useAuthStore();
  const { isJudge, isAdmin, isSuperAdmin } = usePermissionsStore();
  const ready = useAuthReady();

  const isPlatformAdmin = isAdmin || isSuperAdmin;
  // Judges without admin rights get flat pages, not the admin sidebar panel.
  const showAdminSidebar = ready && isPlatformAdmin;

  useVeilOnLinkClick();
  useVeilOnPathChange();

  const navItems: HeaderNavItem[] = ready
    ? getHeaderNavItems({
        isAuthorized,
        isJudge,
        isAdmin: isPlatformAdmin,
      })
    : [];
  const collapseAuthorizedNav = headerNavHasExtras(navItems);

  return (
    <div className="flex min-h-dvh flex-col bg-gray-50 dark:bg-zinc-900">
      <div className={isFullscreen ? "hidden" : ""}>
        <header className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:flex sm:h-32 sm:gap-3 sm:px-5 sm:py-0 sm:pt-0 lg:h-40">
          <div className="col-start-1 z-10 flex items-center justify-self-start sm:order-3 sm:col-auto sm:justify-self-auto">
            <ThemeToggle />
          </div>
          <div className="col-start-2 flex min-w-0 items-center gap-3 justify-self-center sm:order-1 sm:col-auto sm:mr-auto sm:gap-6 sm:justify-self-auto">
            <Link href="/" className="shrink-0">
              <Image
                width="140"
                height="140"
                alt="Федерация Панкратиона"
                src="/pankr_logo.png"
                className="h-auto w-20 transition-opacity duration-200 hover:opacity-88 sm:w-[6.25rem] lg:w-[8.75rem]"
                priority
              />
            </Link>
            <div
              className="hidden min-w-0 sm:block sm:pb-2"
              style={{ textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)" }}
            >
              <span className="hidden text-sm text-[var(--common-white-80)] italic md:block">
                Ростовская областная спортивная общественная организация
              </span>
              <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[var(--common-white)] md:text-2xl lg:max-w-[420px] lg:text-[32px]">
                Федерация Панкратиона
              </h1>
            </div>
          </div>
          <div className="col-start-3 z-10 flex shrink-0 items-center justify-end gap-1 justify-self-end sm:order-2 sm:col-auto sm:gap-2 sm:justify-self-auto">
            {isAdmin && (
              <Link
                href="/admin/events"
                className="hidden xl:inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--main-blue)] px-3 text-sm font-medium text-white hover:bg-[var(--secondary-blue)]"
              >
                Администрирование
              </Link>
            )}
            <MainNavigation items={navItems} />
            <AuthButton collapseAuthorizedNav={collapseAuthorizedNav} />
          </div>
        </header>
      </div>

      <div
        className={`flex-1 bg-gray-50 dark:bg-zinc-900 mx-auto w-full max-w-7xl px-3 py-5 sm:px-5 sm:py-8 lg:py-10`}
      >
        <div
          className={
            isFullscreen || !showAdminSidebar
              ? "grid gap-6"
              : "grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]"
          }
        >
          {showAdminSidebar ? (
            <aside className={isFullscreen ? "hidden" : "hidden lg:block"}>
              <div className="sticky top-6">
                <AdminSidebarHeader />
                <div className="h-px bg-foreground/10" />
                <div className="p-2">
                  <AdminSidebarNav />
                </div>
              </div>
            </aside>
          ) : null}
          <main className="min-w-0">
            {!isFullscreen && showAdminSidebar ? <AdminMobileNav /> : null}
            {children}
          </main>
        </div>
      </div>

      {!isFullscreen && <Footer />}
    </div>
  );
}
