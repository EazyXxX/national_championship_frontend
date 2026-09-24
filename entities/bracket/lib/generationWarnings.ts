"use client";
import { notify } from "@/shared/ui/notify";
import type { BracketGenerationResult, SkippedCategory } from "../model/types";

/** Категория, которую бэкенд пропустил при генерации сеток. */
export type BracketGenerationWarning = {
  weightCategoryId: string;
  label: string;
  reason: string;
  participantsCount: number;
};

/**
 * Категории, оставшиеся без сетки. Причина приходит с бэкенда по-русски,
 * поэтому её не переводим — только отбираем данные для предупреждения.
 */
export function bracketGenerationWarnings(
  summary: BracketGenerationResult | null | undefined,
): BracketGenerationWarning[] {
  return (summary?.skipped ?? []).map((skipped: SkippedCategory) => ({
    weightCategoryId: skipped.weightCategoryId,
    label: skipped.label,
    reason: skipped.reason,
    participantsCount: skipped.participantsCount,
  }));
}

/** Правильная форма слова «участник» для числа: 1 участник, 2 участника. */
function participantsWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "участник";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "участника";
  }
  return "участников";
}

/**
 * Один тост на весь список: в description — «категория — сколько участников:
 * причина». Молчать нельзя, иначе организатор не поймёт, почему категория
 * исчезла из сеток.
 */
export function notifyBracketGenerationWarnings(
  warnings: BracketGenerationWarning[],
): void {
  if (warnings.length === 0) return;
  const headline =
    warnings.length === 1
      ? "Одна категория осталась без сетки"
      : warnings.length + " категории остались без сетки";
  const description = warnings
    .map(
      (warning) =>
        warning.label +
        " — " +
        warning.participantsCount +
        " " +
        participantsWord(warning.participantsCount) +
        ": " +
        warning.reason,
    )
    .join("; ");
  notify.warning(headline, { description, duration: 8000 });
}
