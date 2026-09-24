import type { WeightCategoryDto as WeightCategory } from "@/entities/participant";
import { disciplineLabel } from "../model/athlete";

/** Карточка найденной весовой категории. */
export function FoundCategoryCard({ category }: { category: WeightCategory }) {
  return (
    <div className="mt-2 rounded-lg border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-700/50 dark:bg-amber-900/20">
      <p className="mb-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
        Найдена весовая категория
      </p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">Категория</dt>
          <dd className="font-medium">
            {category.label} кг
            {category.isOpen && (
              <span className="ml-1 text-xs text-muted-foreground">
                (открытая)
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Возрастная группа</dt>
          <dd className="font-medium">{category.ageGroup.name}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Дисциплина</dt>
          <dd className="font-medium">
            {disciplineLabel(category.discipline.displayName)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Пол</dt>
          <dd className="font-medium">
            {category.gender === "MALE" ? "Мужской" : "Женский"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
