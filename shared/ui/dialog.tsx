"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";

import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useSheetDragDismiss } from "@/shared/hooks/useSheetDragDismiss";
import { useSheetKeyboardInset } from "@/shared/hooks/useSheetKeyboardInset";
import { cn } from "@/shared/lib/utils";

const SheetGrabContext = React.createContext<
  ReturnType<typeof useSheetDragDismiss>["grabProps"] | null
>(null);

function SheetGrab({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const grabProps = React.useContext(SheetGrabContext);
  return (
    <div
      data-sheet-grab
      className={cn(grabProps && "max-sm:touch-none", className)}
      {...grabProps}
      {...props}
    >
      {children}
    </div>
  );
}

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  style,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const drag = useSheetDragDismiss({
    enabled: isMobile,
    onDismiss: () => closeRef.current?.click(),
  });
  useSheetKeyboardInset(isMobile);

  React.useEffect(
    () => () => {
      if (!document.querySelector('[data-slot="dialog-overlay"]')) {
        document.body.style.removeProperty("pointer-events");
      }
    },
    [],
  );

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        {...props}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (isMobile) {
            (event.target as HTMLElement).focus({ preventScroll: true });
          }
          onOpenAutoFocus?.(event);
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onCloseAutoFocus?.(event);
        }}
        style={{
          ...style,
          ...drag.sheetStyle,
        }}
        className={cn(
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed z-50 flex h-auto min-h-0 w-full flex-col gap-4 rounded-lg border p-6 shadow-lg duration-200",
          "max-sm:inset-x-0 max-sm:top-auto max-sm:right-0 max-sm:bottom-0 max-sm:left-0 max-sm:max-h-[92svh] max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:transition-none",
          "max-sm:[&[data-keyboard-open]_[data-sheet-footer]]:hidden",
          "max-sm:[&[data-keyboard-open-yandex]_[data-sheet-footer]]:invisible max-sm:[&[data-keyboard-open-yandex]_[data-sheet-footer]]:pointer-events-none",
          "sm:top-[50%] sm:left-[50%] sm:max-w-[calc(100%-2rem)] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95",
          drag.isDragging && "max-sm:!duration-0 max-sm:!transition-none",
          drag.isClosing && "max-sm:pointer-events-none",
          className,
        )}
      >
        <SheetGrabContext.Provider value={isMobile ? drag.grabProps : null}>
          {children}
        </SheetGrabContext.Provider>
        <DialogPrimitive.Close
          ref={closeRef}
          className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 cursor-pointer rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
        >
          <XIcon />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  const grabProps = React.useContext(SheetGrabContext);
  return (
    <div
      data-slot="dialog-header"
      data-sheet-grab={grabProps ? "" : undefined}
      className={cn(
        "flex flex-col gap-2 text-center sm:text-left",
        grabProps &&
          "max-sm:cursor-grab max-sm:touch-none max-sm:active:cursor-grabbing",
        className,
      )}
      {...grabProps}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  SheetGrab,
};
