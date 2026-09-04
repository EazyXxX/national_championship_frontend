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
  SheetGrab,
} from "@/shared/ui/dialog";

export interface ModalProps {
  title: ReactNode;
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
  /** Keep children from scrolling so an inner footer can stay pinned. */
  pinEnd?: boolean;
  /** Tailwind classes overriding the mobile sheet's max height. */
  sheetHeightClassName?: string;
  onOpenAutoFocus?: (event: Event) => void;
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

export const MODAL_CANCEL_CLASS =
  "h-11 w-full !border-0 bg-transparent text-muted-foreground shadow-none outline-none ring-0 hover:bg-transparent hover:text-foreground sm:h-9 sm:w-auto";

export const MODAL_CONFIRM_CLASS =
  "h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9 sm:w-auto";

export const MODAL_SHEET_HEIGHT_CLASS =
  "max-sm:!max-h-[92svh] max-sm:!max-h-[92dvh]";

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
        className={MODAL_CANCEL_CLASS}
        onClick={onCancel}
        disabled={pending}
      >
        {cancelLabel}
      </Button>
      <Button
        type={confirmType}
        form={confirmForm}
        variant={variant === "destructive" ? "destructive" : "default"}
        className={MODAL_CONFIRM_CLASS}
        onClick={confirmType === "submit" ? undefined : onConfirm}
        disabled={disabled || pending}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending ? (confirmPendingLabel ?? confirmLabel) : confirmLabel}
      </Button>
    </>
  );
}

const SHEET_MOBILE_CLASS =
  "max-sm:!inset-x-0 max-sm:!top-auto max-sm:!bottom-0 max-sm:!left-0 max-sm:!w-full max-sm:!max-w-none max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:border-x-0 max-sm:border-b-0 max-sm:p-4 max-sm:pt-2 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:data-[state=open]:animate-in max-sm:data-[state=open]:fade-in-0 max-sm:data-[state=open]:slide-in-from-bottom-full max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=open]:duration-300 max-sm:data-[state=open]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-sm:data-[state=closed]:duration-300 max-sm:data-[state=closed]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=closed]:zoom-out-100";

const BODY_SCROLL_CLASS =
  "overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(0,0,0,0.35)_transparent] dark:[scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/35 dark:[&::-webkit-scrollbar-thumb]:bg-white/35 [&::-webkit-scrollbar-track]:bg-transparent";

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
  pinEnd = false,
  sheetHeightClassName = MODAL_SHEET_HEIGHT_CLASS,
  onOpenAutoFocus,
}: ModalProps) => {
  const hasBody = children != null && children !== false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      {open !== false && (
        <DialogContent
          onOpenAutoFocus={onOpenAutoFocus}
          className={cn(
            "overflow-hidden",
            SHEET_MOBILE_CLASS,
            sheetHeightClassName,
            "sm:max-h-[min(90dvh,90vh)] sm:p-6",
            contentClassName,
          )}
        >
          <SheetGrab
            aria-hidden
            className="mx-auto mb-2 flex h-6 w-full shrink-0 items-center justify-center sm:hidden"
          >
            <div className="h-1 w-10 rounded-full bg-muted-foreground/35" />
          </SheetGrab>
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
            <div
              data-sheet-scroll={!pinEnd ? "" : undefined}
              className={cn(
                pinEnd
                  ? "flex min-h-0 flex-1 flex-col overflow-hidden"
                  : cn("min-h-0 flex-1", BODY_SCROLL_CLASS),
              )}
            >
              <div
                className={cn(
                  "w-full min-w-0",
                  pinEnd ? "flex h-full min-h-0 flex-col" : "pr-5",
                )}
              >
                {children}
              </div>
            </div>
          )}
          {footer && (
            <DialogFooter
              data-sheet-footer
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
      )}
    </Dialog>
  );
};
