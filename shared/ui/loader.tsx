import { Loader2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export interface LoaderProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Текст рядом с лоадером (например, "Загрузка...") */
  label?: string;
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

export function Loader({ className, size = "md", label }: LoaderProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center gap-2",
        label && "flex-row",
      )}
      role="status"
      aria-label={label ?? "Загрузка"}
    >
      <Loader2
        className={cn(
          "animate-spin text-muted-foreground",
          sizeClasses[size],
          className,
        )}
      />
      {label ? (
        <span className="text-sm text-muted-foreground">{label}</span>
      ) : null}
    </div>
  );
}
