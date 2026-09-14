"use client";

import { useEffect } from "react";
import {
  useMe,
  usePermissionsStore,
  saveMeSnapshot,
  clearMeSnapshot,
} from "@/entities/user";

export const MePrefetcher = () => {
  const { me, loading } = useMe();

  useEffect(() => {
    if (loading) return;

    if (me) {
      usePermissionsStore.setState({
        isAdmin: Boolean(me.isAdmin),
        isSuperAdmin: Boolean(me.isSuperAdmin),
        isJudge: Boolean(me.isJudge),
      });
      saveMeSnapshot(me);
      return;
    }

    usePermissionsStore.setState({
      isAdmin: false,
      isSuperAdmin: false,
      isJudge: false,
    });
    clearMeSnapshot();
  }, [me, loading]);

  return null;
};
