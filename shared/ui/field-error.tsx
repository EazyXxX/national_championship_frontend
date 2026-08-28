import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

type FieldErrorProps = {
  id?: string;
  children?: ReactNode;
  className?: string;
};

export function FieldError({ id, children, className }: FieldErrorProps) {
  return (
    <p
      id={id}
      role="status"
      className={cn("min-h-4 text-xs leading-4 text-destructive", className)}
    >
      {children || "\u00a0"}
    </p>
  );
}
