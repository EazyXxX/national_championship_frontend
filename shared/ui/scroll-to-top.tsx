"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Soft navigations can keep the previous scroll offset — reset to top on route change. */
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}
