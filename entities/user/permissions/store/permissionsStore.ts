import { create } from "zustand";
import { Permission } from "../model/types";

interface PermissionsState {
 permissions: Permission[];
 setPermissions: (permissions: Permission[]) => void;
 hasPermission: (permissionId: string) => boolean;
}

export const usePermissionsStore = create<PermissionsState>((set, get) => ({
  permissions: [],
  setPermissions: (permissions) => set({ permissions }),
  hasPermission: (permissionId) => get().permissions.some((p) => p.id === permissionId
  )
}))
