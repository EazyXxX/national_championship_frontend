import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export const MEDIA_CONTROL_CLASS =
  "rounded-full bg-black/70 text-white transition-colors hover:bg-black/85";

export const MEDIA_DOT_ACTIVE_CLASS = "rounded-full bg-white";

export const MEDIA_DOT_IDLE_CLASS =
  "rounded-full bg-white/40 hover:bg-white/70";

export const MEDIA_DOT_THEME_ACTIVE_CLASS = "rounded-full bg-primary";

export const MEDIA_DOT_THEME_IDLE_CLASS =
  "rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/50";

export function MediaFrame({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className={cn("relative overflow-hidden", className)} style={style}>
      {children}
    </div>
  );
}
