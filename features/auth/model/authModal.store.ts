"use client";

import { create } from "zustand";

const DEFAULT_TITLE = "Авторизация";

type AuthModalStore = {
  isOpen: boolean;
  title: string;
  next: string | null;
  onSignIn: (() => void) | null;
  open: (opts?: {
    title?: string;
    next?: string;
    onSignIn?: () => void;
  }) => void;
  close: () => void;
};

export const useAuthModalStore = create<AuthModalStore>((set) => ({
  isOpen: false,
  title: DEFAULT_TITLE,
  next: null,
  onSignIn: null,
  open: (opts) =>
    set({
      isOpen: true,
      title: opts?.title ?? DEFAULT_TITLE,
      next: opts?.next ?? null,
      onSignIn: opts?.onSignIn ?? null,
    }),
  close: () =>
    set({
      isOpen: false,
      title: DEFAULT_TITLE,
      next: null,
      onSignIn: null,
    }),
}));
