import Link from "next/link";
import { Info, Mail, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type NoticeBannerVariant = "required" | "recommended";

const variantStyles: Record<
  NoticeBannerVariant,
  {
    box: string;
    icon: LucideIcon;
    iconClassName: string;
    linkClassName: string;
    primaryButtonClassName: string;
  }
> = {
  required: {
    box: "rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3.5 text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-50",
    icon: Mail,
    iconClassName: "text-amber-800 dark:text-amber-200",
    linkClassName:
      "text-sm font-medium text-amber-900 underline decoration-amber-500/60 underline-offset-4 hover:decoration-amber-500 dark:text-amber-200",
    primaryButtonClassName:
      "h-9 w-full border-0 bg-amber-900 text-white shadow-none hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950 dark:hover:bg-amber-100 sm:w-[15.5rem]",
  },
  recommended: {
    box: "rounded-xl border border-blue-300/80 bg-blue-50 px-4 py-3.5 text-blue-950 dark:border-blue-700/70 dark:bg-blue-950/40 dark:text-blue-50",
    icon: Info,
    iconClassName: "text-blue-700 dark:text-blue-200",
    linkClassName:
      "text-sm font-medium text-blue-800 underline decoration-blue-500/60 underline-offset-4 hover:decoration-blue-500 dark:text-blue-200",
    primaryButtonClassName:
      "h-9 w-full border-0 bg-blue-900 text-white shadow-none hover:bg-blue-800 dark:bg-blue-200 dark:text-blue-950 dark:hover:bg-blue-100 sm:w-[15.5rem]",
  },
};

type NoticeBannerProps = {
  variant: NoticeBannerVariant;
  message: string;
  className?: string;
  id?: string;
  href?: string;
  linkLabel?: string;
  action?: React.ReactNode | null;
};

export function NoticeBanner({
  variant,
  message,
  className,
  id,
  href = "/account",
  linkLabel = "Перейти в личный кабинет",
  action,
}: NoticeBannerProps) {
  const styles = variantStyles[variant];
  const Icon = styles.icon;

  return (
    <div id={id} className={cn(styles.box, className)}>
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon
            className={cn("mt-0.5 h-4 w-4 shrink-0", styles.iconClassName)}
            aria-hidden
          />
          <p className="text-sm leading-5">{message}</p>
        </div>
        {action === undefined ? (
          <Link href={href} className={styles.linkClassName}>
            {linkLabel}
          </Link>
        ) : (
          action
        )}
      </div>
    </div>
  );
}

export function noticeBannerLinkClassName(
  variant: NoticeBannerVariant,
): string {
  return variantStyles[variant].linkClassName;
}

export function noticeBannerPrimaryButtonClassName(
  variant: NoticeBannerVariant,
): string {
  return variantStyles[variant].primaryButtonClassName;
}
