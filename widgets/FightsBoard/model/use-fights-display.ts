"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_FIGHTS_DISPLAY_PREFS,
  FIGHTS_DISPLAY_STORAGE_KEY,
  parseFightsDisplayPrefs,
  type FightsColumnId,
  type FightsDisplayPrefs,
  type FightsGroupBy,
} from "./display-prefs";

function cloneDefaults(): FightsDisplayPrefs {
  return {
    groupBy: DEFAULT_FIGHTS_DISPLAY_PREFS.groupBy,
    columns: { ...DEFAULT_FIGHTS_DISPLAY_PREFS.columns },
  };
}

export function useFightsDisplay() {
  const [prefs, setPrefs] = useState<FightsDisplayPrefs>(cloneDefaults);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(FIGHTS_DISPLAY_STORAGE_KEY);
      setPrefs(parseFightsDisplayPrefs(stored));
    } catch {
      setPrefs(cloneDefaults());
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(FIGHTS_DISPLAY_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota / private mode
    }
  }, [prefs, hydrated]);

  const setGroupBy = useCallback((groupBy: FightsGroupBy) => {
    setPrefs((prev) => ({ ...prev, groupBy }));
  }, []);

  const setColumnVisible = useCallback(
    (id: FightsColumnId, visible: boolean) => {
      setPrefs((prev) => ({
        ...prev,
        columns: { ...prev.columns, [id]: visible },
      }));
    },
    [],
  );

  const reset = useCallback(() => {
    setPrefs(cloneDefaults());
  }, []);

  return { prefs, setGroupBy, setColumnVisible, reset };
}
