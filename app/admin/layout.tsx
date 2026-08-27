"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useParams, useSearchParams } from "next/navigation";
import { Button } from "@/shared/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { useMe } from "@/entities/user/model/useMe";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { getEvent } from "@/entities/event/api/events";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const eventId = params?.id as string;
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get("fullscreen") === "1";
  const { data: meData } = useMe();
  const { data: event } = useAsyncResource(
    () => getEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const user = meData?.me;
  const isAdmin = user?.isAdmin || user?.isSuperAdmin;
  const isCreator = event?.createdBy?.id === user?.id || event?.userId === user?.id;
  const showManagementLink = isAdmin || isCreator;

  if (isFullscreen) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">
        {children}
      </div>
    );
  }

  return (
    <>
      <header className="h-20 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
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
          <div className="pb-1">
            <span className="text-xs text-[var(--common-white-80)] italic">
              Административная панель
            </span>
            <h1 className="text-lg font-bold text-[var(--common-white)]" style={{
              textShadow: "1px 1px 2px rgba(0, 0, 0, 0.3)",
            }}>
              Федерация Панкратиона
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <nav className="flex gap-4 items-center">
            <TooltipProvider>
              <Tooltip delayDuration={500}>
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="rounded-full bg-white/20 hover:bg-white/30 text-white border-0"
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
            <Link
              href={`/admin/${eventId}`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Событие
            </Link>
            <Link
              href={`/admin/${eventId}/weighing`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Взвешивание
            </Link>
            <Link
              href={`/admin/${eventId}/mats`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Ковры
            </Link>
            <Link
              href={`/admin/${eventId}/awards`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Награждение
            </Link>
            {showManagementLink && (
              <Link
                href={`/admin/${eventId}/management`}
                className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
              >
                Управление
              </Link>
            )}
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">{children}</div>
      <footer className="bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] px-5 py-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <p className="text-white text-sm font-normal">
            Административная панель - Федерация Панкратиона
          </p>
          <p className="text-xs text-[var(--common-white-80)]">
            © {new Date().getFullYear().toString()} Ростовская областная спортивная общественная организация
            &quot;Федерация Панкратиона&quot;. Все права защищены
          </p>
        </div>
      </footer>
    </>
  );
}
