"use client";

import { useEffect, useState } from "react";

type VisualViewportInset = {
  maxHeight: number | undefined;
  bottom: number;
};

/** Keep a bottom sheet inside the visible viewport when the mobile keyboard opens. */
export function useVisualViewportInset(enabled: boolean): VisualViewportInset {
  const [inset, setInset] = useState<VisualViewportInset>({
    maxHeight: undefined,
    bottom: 0,
  });

  useEffect(() => {
    if (!enabled) {
      setInset({ maxHeight: undefined, bottom: 0 });
      return;
    }

    const update = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setInset({ maxHeight: undefined, bottom: 0 });
        return;
      }
      const bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      // Browser chrome often leaves a 40–80px gap; a real keyboard is much taller.
      const keyboardOpen = bottom > 120;
      setInset(
        keyboardOpen
          ? { maxHeight: vv.height, bottom }
          : { maxHeight: undefined, bottom: 0 },
      );
    };

    update();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled]);

  return inset;
}
