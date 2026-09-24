import Link from "next/link";

import { cn } from "@/shared/lib/utils";

/**
 * Якоря разделов политики стабильны: `/legal#8` — раздел 8 (удаление
 * аккаунта и право на забвение), на него ведёт секция удаления в профиле.
 */
export const LEGAL_SECTION_8 = "/legal#8";

type PolicyLinkProps = {
  href?: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * Единая ссылка на политику обработки персональных данных: один вид
 * подчёркивания и hover во всех местах (футер, согласие при регистрации,
 * предупреждение об удалении аккаунта). Открывается в текущей вкладке —
 * на мобильном возврат по «назад» удобнее новой вкладки.
 */
export function PolicyLink({
  href = "/legal",
  children,
  className,
}: PolicyLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "text-foreground underline underline-offset-2 transition-colors hover:text-primary",
        className,
      )}
    >
      {children}
    </Link>
  );
}
