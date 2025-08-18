"use client";

import { useMe } from "@/shared/hooks/useMe";

export const MePrefetcher = () => {
 useMe();
 return null;
};

// Used for prefetching user permissions once (isAdmin)
