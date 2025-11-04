"use client";

import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useParams } from "next/navigation";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const eventId = params.id;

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
          <nav className="flex gap-4">
            <Link 
              href={`/events/${eventId}`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Возврат к событию
            </Link>
            <Link 
              href={`/admin/${eventId}`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Событие
            </Link>
            <Link 
              href={`/admin/${eventId}/participants`}
              className="text-white hover:text-[var(--common-white-80)] transition-colors duration-200 font-medium"
            >
              Участники
            </Link>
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
            © 2025 Ростовская областная спортивная общественная организация
            &quot;Федерация Панкратиона&quot;. Все права защищены
          </p>
        </div>
      </footer>
    </>
  );
}
