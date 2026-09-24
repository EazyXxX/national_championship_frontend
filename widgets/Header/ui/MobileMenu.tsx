"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuthStore } from "@/shared/lib/auth";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useDrawerDragDismiss } from "@/shared/hooks/useDrawerDragDismiss";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import type { HeaderNavItem } from "../lib/headerNavItems";

type MobileMenuProps = {
  routes: HeaderNavItem[];
  extraSections?: { label: string; routes: HeaderNavItem[] }[];
  label?: string;
};

function NavLink({
  route,
  pathname,
  showDivider,
}: {
  route: HeaderNavItem;
  pathname: string;
  showDivider: boolean;
}) {
  const Icon = route.icon;
  const isActive =
    route.match === "exact"
      ? pathname === route.href
      : pathname === route.href || pathname.startsWith(`${route.href}/`);

  return (
    <>
      {showDivider ? <div className="h-px bg-white/15" /> : null}
      <DialogClose asChild>
        <Link
          href={route.href}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex min-h-14 items-center gap-3 px-5 text-base font-medium transition-colors",
            "hover:bg-white/10 active:bg-white/16",
            isActive && "bg-white/12",
          )}
        >
          {Icon ? <Icon className="size-5 shrink-0 opacity-90" /> : null}
          {route.name}
        </Link>
      </DialogClose>
    </>
  );
}

const MobileMenu = ({
  routes,
  extraSections = [],
  label = "Меню",
}: MobileMenuProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthorized, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const drag = useDrawerDragDismiss({
    enabled: open,
    onDismiss: () => setOpen(false),
  });

  useEffect(
    () => () => {
      if (!document.querySelector('[data-slot="dialog-overlay"]')) {
        document.body.style.removeProperty("pointer-events");
      }
    },
    [],
  );

  const sections = extraSections.filter((section) => section.routes.length > 0);
  if (routes.length === 0 && sections.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="sameOutline"
          size="icon"
          className="size-8 sm:size-9"
          aria-label={label}
        >
          <Menu className="size-[1.2rem] text-white" />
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
            "fixed inset-y-0 right-0 z-50 flex w-[min(20rem,86vw)] flex-col overflow-hidden outline-none touch-pan-y",
            "rounded-l-2xl border-l border-white/15",
            "bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)]",
            "text-[var(--common-white)] shadow-[-12px_0_32px_rgba(0,0,0,0.28)]",
            "pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
            "data-[state=open]:duration-300 data-[state=closed]:duration-300",
            drag.isDragging &&
              "!animate-none !duration-0 !transition-none touch-none",
            drag.isClosing &&
              "pointer-events-none !animate-none data-[state=closed]:!animate-none data-[state=closed]:!duration-0 data-[state=closed]:!fade-out-0 data-[state=closed]:!slide-out-to-right-0",
          )}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
            <DialogTitle className="text-lg font-bold tracking-tight">
              {label}
            </DialogTitle>
            <DialogClose asChild>
              <Button
                variant="sameOutline"
                size="icon"
                className="size-8 sm:size-9"
                aria-label="Закрыть"
              >
                <X className="size-[1.2rem] text-white" />
              </Button>
            </DialogClose>
          </div>
          <div className="h-px bg-white/15" />
          <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {sections.map((section) => (
              <div key={section.label} className="pb-2">
                <p className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white/60">
                  {section.label}
                </p>
                {section.routes.map((route, index) => (
                  <NavLink
                    key={route.href}
                    route={route}
                    pathname={pathname}
                    showDivider={index > 0}
                  />
                ))}
              </div>
            ))}
            {sections.length > 0 && routes.length > 0 ? (
              <div className="h-px bg-white/15" />
            ) : null}
            {routes.map((route, index) => (
              <NavLink
                key={route.href}
                route={route}
                pathname={pathname}
                showDivider={index > 0}
              />
            ))}
          </nav>
          {isAuthorized ? (
            <DialogClose asChild>
              <Button
                variant="outline"
                className="mx-4 mb-4 mt-2 h-10 w-auto gap-2 border-white/50 bg-white/10 text-white hover:bg-white/20 shrink-0"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
              >
                <LogOut className="h-4 w-4" />
                Выйти
              </Button>
            </DialogClose>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
};

export default MobileMenu;
