"use client";

import { useEffect } from "react";
import { useMe } from "@/entities/user/model/useMe";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";

export const MePrefetcher = () => {
 const { me } = useMe();

 useEffect(() => {
  if (me) {
   usePermissionsStore.setState({
    isAdmin: Boolean(me.isAdmin),
    isSuperAdmin: Boolean(me.isSuperAdmin),
    isJudge: Boolean(me.isJudge),
   });
  } else {
   // Сбрасываем права, если пользователь не авторизован
   usePermissionsStore.setState({
    isAdmin: false,
    isSuperAdmin: false,
    isJudge: false,
   });
  }
 }, [me]);

 return null;
};

// Used for prefetching user permissions (isAdmin, isSuperAdmin, isJudge)
