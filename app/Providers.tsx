"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/features/theme";
import { AuthHydrator, getToken } from "@/shared/lib/auth";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import { loadMeSnapshot } from "@/entities/user";

let meSeeded = false;

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  // Синхронная подпитка кэша `/auth/me` из localStorage (только на клиенте и
  // только при наличии токена). `useMe` на первом рендере всё ещё ждёт mount,
  // а после него вернёт данные сразу из кэша — без ожидания сети. Шапка и
  // зависящий от профиля UI перестают «поп-иняться» после ответа сервера.
  if (!meSeeded && typeof window !== "undefined" && getToken()) {
    meSeeded = true;
    const snapshot = loadMeSnapshot();
    if (snapshot) {
      queryClient.setQueryData(queryKeys.auth.me, snapshot);
    }
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthHydrator />
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
