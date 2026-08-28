"use client";

import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const isHandheld = useMediaQuery("(max-width: 1024px)");

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position={isHandheld ? "top-center" : "bottom-right"}
      offset={24}
      mobileOffset={{
        top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)",
        right: 12,
        left: 12,
      }}
      swipeDirections={isHandheld ? ["top"] : ["right"]}
      icons={{
        success: <CircleCheck className="size-5 text-emerald-500" />,
        info: <Info className="size-5 text-sky-500" />,
        warning: <TriangleAlert className="size-5 text-amber-500" />,
        error: <CircleAlert className="size-5 text-red-500" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
