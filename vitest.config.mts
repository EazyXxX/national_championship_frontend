import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/**
 * Юнит-тесты чистой логики (shared/lib) и клиентских компонентов
 * (shared/ui, через jsdom + Testing Library). Next-специфика (RSC,
 * app-роуты) здесь не тестируется — для неё нужны интеграционные моки.
 */
export default defineConfig({
  // Транспиляция JSX для компонентных тестов: tsconfig стоит jsx: "preserve"
  // (для next build), vitest же нужен настоящий runtime — плагин React.
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true, // auto-cleanup Testing Library после каждого теста
    setupFiles: ["./vitest.setup.ts"],
    include: ["{shared,features,entities,widgets}/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
