#!/usr/bin/env node
/**
 * Синхронизация словаря паролей с бэкендом — каноничный источник
 * `nc_nest_backend/src/common/common-passwords.json`. Копия нужна для
 * подсказок в UI: окончательное решение всё равно принимает сервер.
 *
 * Бэкенд ищется в `../nc_nest_backend` или в `NC_BACKEND_DIR`.
 * С флагом `--check` скрипт только сверяет копию и падает при расхождении.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(frontRoot, "shared/config/common-passwords.json");

const backendDir =
  process.env.NC_BACKEND_DIR ?? join(frontRoot, "..", "nc_nest_backend");
const source = join(backendDir, "src/common/common-passwords.json");

const check = process.argv.includes("--check");

let canonical;
try {
  canonical = JSON.parse(readFileSync(source, "utf8"));
} catch (error) {
  console.error(
    `[sync-password-blacklist] Не удалось прочитать ${source}\n` +
      "Клонируйте nc_nest_backend рядом с фронтом или задайте NC_BACKEND_DIR.\n" +
      String(error),
  );
  process.exit(1);
}

if (!Array.isArray(canonical) || canonical.some((v) => typeof v !== "string")) {
  console.error(
    "[sync-password-blacklist] Канонический файл должен быть JSON-массивом строк.",
  );
  process.exit(1);
}

const sortedCanonical = [...canonical].sort();
let current = null;
try {
  current = JSON.parse(readFileSync(target, "utf8"));
} catch {
  // Копии ещё нет — будет создана ниже.
}

const same =
  Array.isArray(current) &&
  current.length === canonical.length &&
  [...current].sort().join("\n") === sortedCanonical.join("\n");

if (same) {
  console.log(
    `[sync-password-blacklist] Копия актуальна (${canonical.length} паролей).`,
  );
  process.exit(0);
}

if (check) {
  console.error(
    `[sync-password-blacklist] Копия в shared/config/common-passwords.json ` +
      `устарела. Запустите: npm run sync-password-blacklist`,
  );
  process.exit(1);
}

writeFileSync(target, `${JSON.stringify(canonical, null, 2)}\n`);
console.log(
  `[sync-password-blacklist] Скопировано ${canonical.length} паролей из ${source}.`,
);
