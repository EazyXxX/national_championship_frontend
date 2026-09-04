"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ThemeToggle } from "@/features/theme";
import { AuthButton } from "@/features/auth";
import { useAuthStore } from "@/shared/lib/auth";
import { useAuthReady, usePermissionsStore } from "@/entities/user";
import MainNavigation from "@/widgets/Header/ui/MainNavigation";
import MobileMenu from "@/widgets/Header/ui/MobileMenu";
import {
  getHeaderNavItems,
  headerNavHasExtras,
  type HeaderNavItem,
} from "@/widgets/Header/lib/headerNavItems";
import Footer from "@/widgets/Footer";
import { AdminSidebarNav, AdminSidebarHeader } from "@/widgets/AdminSidebar";
import { PAGE_SHELL_CLASS } from "@/shared/config/layout";
import { Button } from "@/shared/ui/button";
import { Menu, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useDrawerDragDismiss } from "@/shared/hooks/useDrawerDragDismiss";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const eventId = params?.id as string;
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get("fullscreen") === "1";
  const { isAuthorized } = useAuthStore();
  const { isJudge, isAdmin, isSuperAdmin } = usePermissionsStore();
  const ready = useAuthReady();
  const [navOpen, setNavOpen] = useState(false);
  const drag = useDrawerDragDismiss({
    enabled: navOpen,
    onDismiss: () => setNavOpen(false),
  });

  const navItems: HeaderNavItem[] = ready
    ? getHeaderNavItems({
        isAuthorized,
        isJudge,
        isAdmin: isAdmin || isSuperAdmin,
      })
    : [];
  const collapseAuthorizedNav = headerNavHasExtras(navItems);

  if (isFullscreen) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">
        {children}
      </div>
    );
  }

  return (
    <>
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
          <MainNavigation items={navItems} />
          <AuthButton collapseAuthorizedNav={collapseAuthorizedNav} />
        </div>
      </header>

      <div
        className={`min-h-dvh bg-gray-50 dark:bg-zinc-900 ${PAGE_SHELL_CLASS}`}
      >
        <div className="grid gap-6 xl:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="hidden xl:block">
            <div className="sticky top-6">
              <AdminSidebarHeader />
              <div className="h-px bg-foreground/10" />
              <div className="p-2">
                <AdminSidebarNav />
              </div>
            </div>
          </aside>
          <main className="min-w-0">
            <div className="mb-4 xl:hidden">
              <Dialog open={navOpen} onOpenChange={setNavOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="sameOutline"
                    size="sm"
                    className="gap-1.5"
                    aria-label="Разделы панели"
                  >
                    <Menu className="size-4" />
                    <span>Разделы</span>
                  </Button>
                </DialogTrigger>
                <DialogPortal>
                  <DialogOverlay
                    className={cn(
                      "bg-black/50 dark:bg-black/70 data-[state=open]:duration-300 data-[state=closed]:duration-300",
                      drag.isClosing &&
                        "data-[state=closed]:!animate-none data-[state=closed]:!duration-0 data-[state=closed]:!fade-out-0",
                    )}
                    style={drag.overlayStyle}
                  />
                  <DialogPrimitive.Content
                    ref={drag.panelRef}
                    aria-describedby={undefined}
                    onPointerDown={drag.onPointerDown}
                    onOpenAutoFocus={(event) => event.preventDefault()}
                    onCloseAutoFocus={(event) => event.preventDefault()}
                    style={drag.sheetStyle}
                    className={cn(
                      "fixed inset-y-0 left-0 z-50 flex w-[min(18rem,86vw)] flex-col overflow-hidden outline-none touch-pan-y",
                      "rounded-r-2xl border-r border-white/15",
                      "bg-card text-foreground shadow-[12px_0_32px_rgba(0,0,0,0.28)]",
                      "pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]",
                      "data-[state=open]:animate-in data-[state=closed]:animate-out",
                      "data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
                      "data-[state=open]:duration-300 data-[state=closed]:duration-300",
                      drag.isDragging &&
                        "!animate-none !duration-0 !transition-none touch-none",
                      drag.isClosing &&
                        "pointer-events-none !animate-none data-[state=closed]:!animate-none data-[state=closed]:!duration-0 data-[state=closed]:!fade-out-0 data-[state=closed]:!slide-out-to-left-0",
                    )}
                  >
                    <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-3">
                      <DialogTitle className="text-sm font-semibold">
                        Разделы панели
                      </DialogTitle>
                      <DialogClose asChild>
                        <Button
                          variant="sameOutline"
                          size="icon"
                          className="size-8"
                          aria-label="Закрыть"
                        >
                          <X className="size-[1.1rem]" />
                        </Button>
                      </DialogClose>
                    </div>
                    <div className="h-px bg-foreground/10" />
                    <AdminSidebarHeader />
                    <div className="h-px bg-foreground/10" />
                    <div className="flex-1 overflow-y-auto p-2">
                      <AdminSidebarNav onNavigate={() => setNavOpen(false)} />
                    </div>
                  </DialogPrimitive.Content>
                </DialogPortal>
              </Dialog>
            </div>
            {children}
          </main>
        </div>
      </div>
      <Footer />
    </>
  );
}
