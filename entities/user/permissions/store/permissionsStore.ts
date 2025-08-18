import { create } from "zustand";
import { useAuthStore } from "@/features/auth/model/auth.store";

interface PermissionsState {
  isAuth: boolean;
  isAdmin: boolean;
}

export const usePermissionsStore = create<PermissionsState>(() => ({
  isAuth: useAuthStore.getState().isAuthorized,
  isAdmin: false,
}));

useAuthStore.subscribe((state) => {
  usePermissionsStore.setState({ isAuth: state.isAuthorized });
});
