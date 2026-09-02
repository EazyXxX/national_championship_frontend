"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/shared/lib/auth";
import { useMe } from "./useMe";

/** True when token is read and, if logged in, `/auth/me` has settled. */
export function useAuthReady() {
  const [mounted, setMounted] = useState(false);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isAuthorized = useAuthStore((s) => s.isAuthorized);
  const { loading: meLoading } = useMe();

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted && hasHydrated && (!isAuthorized || !meLoading);
}
