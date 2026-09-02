import { create } from "zustand";
import { useAuthStore } from "@/shared/lib/auth";

interface PermissionsState {
  isAuth: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isJudge: boolean;
  isRegistrar: boolean;
}

export const usePermissionsStore = create<PermissionsState>(() => ({
  isAuth: false,
  isAdmin: false,
  isSuperAdmin: false,
  isJudge: false,
  isRegistrar: false,
}));

useAuthStore.subscribe((state) => {
  usePermissionsStore.setState({ isAuth: state.isAuthorized });
});
