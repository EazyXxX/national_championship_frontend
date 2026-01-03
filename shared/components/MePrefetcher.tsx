"use client";

import { useEffect } from "react";
import { useMe } from "@/shared/hooks/useMe";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";

export const MePrefetcher = () => {
 const { data: meData } = useMe();

 useEffect(() => {
  if (meData?.me) {
   const user = meData.me;
   usePermissionsStore.setState({
    isAdmin: Boolean(user.isAdmin),
    isSuperAdmin: Boolean(user.isSuperAdmin),
    isJudge: Boolean(user.isJudge),
   });
  } else {
   // Сбрасываем права, если пользователь не авторизован
   usePermissionsStore.setState({
    isAdmin: false,
    isSuperAdmin: false,
    isJudge: false,
   });
  }
 }, [meData?.me]);

 return null;
};

// Used for prefetching user permissions (isAdmin, isSuperAdmin, isJudge)
