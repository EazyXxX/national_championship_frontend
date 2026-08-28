"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";

export interface ModalProps {
  title: string;
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  description?: ReactNode;
  contentClassName?: string;
  headerClassName?: string;
  footer?: ReactNode;
  footerClassName?: string;
  trigger?: ReactNode;
  defaultOpen?: boolean;
}

export type ModalActionsProps = {
  cancelLabel?: string;
  confirmLabel: string;
  confirmPendingLabel?: string;
  pending?: boolean;
  disabled?: boolean;
  variant?: "default" | "destructive";
  onCancel: () => void;
  onConfirm?: () => void;
  confirmType?: "button" | "submit";
  confirmForm?: string;
};

export function ModalActions({
  cancelLabel = "Отмена",
  confirmLabel,
  confirmPendingLabel,
  pending = false,
  disabled = false,
  variant = "default",
  onCancel,
  onConfirm,
  confirmType = "button",
  confirmForm,
}: ModalActionsProps) {
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="!border-0 shadow-none outline-none ring-0 text-muted-foreground hover:bg-white/10 hover:text-foreground"
        onClick={onCancel}
        disabled={pending}
      >
        {cancelLabel}
      </Button>
      <Button
        type={confirmType}
        form={confirmForm}
        variant={variant === "destructive" ? "destructive" : "default"}
        className="!border-0 shadow-none outline-none ring-0"
        onClick={confirmType === "submit" ? undefined : onConfirm}
        disabled={disabled || pending}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? (confirmPendingLabel ?? confirmLabel) : confirmLabel}
      </Button>
    </>
  );
}

export const Modal = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  contentClassName,
  headerClassName,
  footer,
  footerClassName,
  trigger,
  defaultOpen,
}: ModalProps) => {
  const hasBody = children != null && children !== false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className={cn("max-h-[90vh] overflow-hidden", contentClassName)}>
        <DialogHeader
          className={cn(
            "shrink-0 pr-10 text-left",
            hasBody && "border-b border-border pb-4",
            headerClassName,
          )}
        >
          <DialogTitle className="text-xl tracking-tight">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {hasBody && (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pr-4 [scrollbar-width:thin] [scrollbar-color:rgba(0,0,0,0.35)_transparent] dark:[scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/35 dark:[&::-webkit-scrollbar-thumb]:bg-white/35 [&::-webkit-scrollbar-track]:bg-transparent">
            {children}
          </div>
        )}
        {footer && (
          <DialogFooter
            className={cn(
              "shrink-0",
              hasBody ? "border-t border-border pt-4" : "pt-1",
              footerClassName,
            )}
          >
            {footer}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};
