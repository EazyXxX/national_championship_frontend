"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/features/theme";
import { AuthHydrator } from "@/shared/lib/auth";
import { getQueryClient } from "@/shared/lib/query";

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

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
