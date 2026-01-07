"use client";

import type { ReactNode } from "react";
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
 children: ReactNode;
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
 return (
  <Dialog open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
   {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
   <DialogContent className={contentClassName}>
    <DialogHeader className={headerClassName}>
     <DialogTitle>{title}</DialogTitle>
     {description && <DialogDescription>{description}</DialogDescription>}
    </DialogHeader>
    {children}
    {footer && <DialogFooter className={footerClassName}>{footer}</DialogFooter>}
   </DialogContent>
  </Dialog>
 );
};
