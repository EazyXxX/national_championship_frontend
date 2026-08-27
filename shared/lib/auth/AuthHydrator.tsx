"use client";

import { useEffect } from "react";
import { useAuthStore } from "./auth.store";

/** Reads localStorage token after mount so SSR HTML matches the first client paint. */
export function AuthHydrator() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return null;
}
