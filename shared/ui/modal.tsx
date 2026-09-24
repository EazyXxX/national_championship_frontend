"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { thinScroll } from "@/shared/ui/thin-scroll";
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
  /** Classes for the scrollable/body region between header and footer. */
  bodyClassName?: string;
  /** Classes for the inner wrapper around children. */
  bodyInnerClassName?: string;
  /**
   * Bottom-sheet layout below this breakpoint.
   * `sm` — phones only (default); `lg` — phones + tablets.
   */
  sheetUntil?: "sm" | "lg";
  /** Show header/footer separators when the modal has a body. Default true. */
  divided?: boolean;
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

export const MODAL_SHEET_HEIGHT_CLASS =
  "max-sm:!max-h-[92svh] max-sm:!max-h-[92dvh]";

export const MODAL_SHEET_UNTIL_LG_HEIGHT_CLASS =
  "max-lg:!h-[94dvh] max-lg:!max-h-[94dvh]";

/** Phone bottom-sheet layout (default). */
const SHEET_UNTIL_SM_CLASS =
  "max-sm:!inset-x-0 max-sm:!top-auto max-sm:!bottom-0 max-sm:!left-0 max-sm:!w-full max-sm:!max-w-none max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:border-x-0 max-sm:border-b-0 max-sm:p-4 max-sm:pt-2 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:data-[state=open]:animate-in max-sm:data-[state=open]:fade-in-0 max-sm:data-[state=open]:slide-in-from-bottom-full max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=open]:duration-300 max-sm:data-[state=open]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-sm:data-[state=closed]:duration-300 max-sm:data-[state=closed]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=closed]:zoom-out-100";

/**
 * Phone + tablet sheet: overrides DialogContent `sm:` centering until `lg`.
 */
const SHEET_UNTIL_LG_CLASS =
  "max-lg:!inset-x-0 max-lg:!top-auto max-lg:!right-0 max-lg:!bottom-0 max-lg:!left-0 max-lg:!w-full max-lg:!max-w-none max-lg:!translate-x-0 max-lg:!translate-y-0 max-lg:rounded-b-none max-lg:rounded-t-2xl max-lg:border-x-0 max-lg:border-b-0 max-lg:!p-4 max-lg:!pt-2 max-lg:!pb-[max(1rem,env(safe-area-inset-bottom))] max-lg:!gap-3 max-lg:data-[state=open]:animate-in max-lg:data-[state=open]:fade-in-0 max-lg:data-[state=open]:slide-in-from-bottom-full max-lg:data-[state=open]:zoom-in-100 max-lg:data-[state=open]:duration-300 max-lg:data-[state=open]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-lg:data-[state=closed]:duration-300 max-lg:data-[state=closed]:[animation-timing-function:cubic-bezier(0.32,0.72,0,1)] max-lg:data-[state=closed]:slide-out-to-bottom max-lg:data-[state=closed]:zoom-out-100";

const BODY_SCROLL_CLASS = thinScroll("overflow-y-auto");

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
  bodyClassName,
  bodyInnerClassName,
  sheetUntil = "sm",
  divided = true,
  sheetHeightClassName,
  onOpenAutoFocus,
}: ModalProps) => {
  const hasBody = children != null && children !== false;
  const sheetUntilLg = sheetUntil === "lg";
  const resolvedSheetHeight =
    sheetHeightClassName ??
    (sheetUntilLg
      ? MODAL_SHEET_UNTIL_LG_HEIGHT_CLASS
      : MODAL_SHEET_HEIGHT_CLASS);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      {open !== false && (
        <DialogContent
          onOpenAutoFocus={onOpenAutoFocus}
          className={cn(
            "overflow-hidden",
            sheetUntilLg ? SHEET_UNTIL_LG_CLASS : SHEET_UNTIL_SM_CLASS,
            resolvedSheetHeight,
            sheetUntilLg
              ? "lg:max-h-[min(90dvh,90vh)] lg:p-6"
              : "sm:max-h-[min(90dvh,90vh)] sm:p-6",
            contentClassName,
          )}
        >
          <SheetGrab
            aria-hidden
            className={cn(
              "mx-auto mb-2 flex h-6 w-full shrink-0 items-center justify-center",
              sheetUntilLg ? "lg:hidden" : "sm:hidden",
            )}
          >
            <div className="h-1 w-10 rounded-full bg-muted-foreground/35" />
          </SheetGrab>
          <DialogHeader
            className={cn(
              "shrink-0 pr-10 text-left",
              sheetUntilLg && "max-lg:!text-left",
              hasBody && divided && "border-b border-border pb-4",
              headerClassName,
            )}
          >
            <DialogTitle className="text-xl tracking-tight">
              {title}
            </DialogTitle>
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </DialogHeader>
          {hasBody && (
            <div
              data-sheet-scroll={!pinEnd ? "" : undefined}
              className={cn(
                pinEnd
                  ? "flex min-h-0 flex-1 flex-col overflow-hidden"
                  : cn("min-h-0 flex-1", BODY_SCROLL_CLASS),
                bodyClassName,
              )}
            >
              <div
                className={cn(
                  "w-full min-w-0",
                  pinEnd
                    ? "flex h-full min-h-0 flex-col overflow-hidden"
                    : "px-5",
                  bodyInnerClassName,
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
                hasBody
                  ? divided
                    ? "border-t border-border pt-4"
                    : "pt-2"
                  : "pt-1",
                sheetUntilLg &&
                  "max-lg:flex-col-reverse max-lg:gap-2 max-lg:[&_button]:!h-11 max-lg:[&_button]:!w-full",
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
