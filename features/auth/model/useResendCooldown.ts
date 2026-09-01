"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const RESEND_COOLDOWN_MS = 60_000;
const STORAGE_PREFIX = "nc:verify-resend:account:";

function storageKey(email: string): string {
  return `${STORAGE_PREFIX}${email.trim().toLowerCase()}`;
}

function readDeadline(email: string): number | null {
  if (typeof window === "undefined" || !email.trim()) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(email));
    const deadline = raw ? Number(raw) : NaN;
    if (!Number.isFinite(deadline) || deadline <= Date.now()) {
      sessionStorage.removeItem(storageKey(email));
      return null;
    }
    return deadline;
  } catch {
    return null;
  }
}

function writeDeadline(email: string, deadline: number): void {
  if (typeof window === "undefined" || !email.trim()) return;
  try {
    sessionStorage.setItem(storageKey(email), String(deadline));
  } catch {
    // Private mode or quota — keep the in-memory tick only.
  }
}

function secondsRemaining(deadline: number | null): number {
  if (!deadline) return 0;
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function formatResendWait(seconds: number): string {
  const n10 = seconds % 10;
  const n100 = seconds % 100;
  if (n10 === 1 && n100 !== 11) return `Повторно через ${seconds} секунду`;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) {
    return `Повторно через ${seconds} секунды`;
  }
  return `Повторно через ${seconds} секунд`;
}

export function useResendCooldown(
  email: string,
  options?: { persist?: boolean },
) {
  const persist = options?.persist ?? false;
  const memoryDeadline = useRef<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const sync = useCallback(
    (target = email) => {
      const stored = persist ? readDeadline(target) : null;
      const deadline = stored ?? memoryDeadline.current;
      const left = secondsRemaining(
        deadline && deadline > Date.now() ? deadline : null,
      );
      if (left === 0) memoryDeadline.current = null;
      setSecondsLeft(left);
      return left;
    },
    [email, persist],
  );

  useEffect(() => {
    sync();
    const id = window.setInterval(sync, 250);
    return () => window.clearInterval(id);
  }, [sync]);

  const start = useCallback(
    (overrideEmail?: string) => {
      const target = (overrideEmail ?? email).trim();
      if (!target) return;
      const deadline = Date.now() + RESEND_COOLDOWN_MS;
      memoryDeadline.current = deadline;
      if (persist) writeDeadline(target, deadline);
      sync(target);
    },
    [email, persist, sync],
  );

  return {
    secondsLeft,
    cooling: secondsLeft > 0,
    start,
  };
}
