import { create } from "zustand";
import { useAuthStore } from "@/shared/lib/auth";

interface PermissionsState {
  isAuth: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isJudge: boolean;
}

export const usePermissionsStore = create<PermissionsState>(() => ({
  isAuth: useAuthStore.getState().isAuthorized,
  isAdmin: false,
  isSuperAdmin: false,
  isJudge: false,
}));

useAuthStore.subscribe((state) => {
  usePermissionsStore.setState({ isAuth: state.isAuthorized });
});
