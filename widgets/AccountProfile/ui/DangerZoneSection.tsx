"use client";

import { Button } from "@/shared/ui/button";
import { LEGAL_SECTION_8, PolicyLink } from "@/shared/ui/policy-link";

type DangerZoneSectionProps = {
  onDeleteAccountClick: () => void;
};

/**
 * Блок удаления аккаунта внизу страницы настроек: короткое предупреждение
 * о последствиях до открытия диалога. Состав текста согласован с разделом 8
 * политики обработки персональных данных.
 */
export function DangerZoneSection({
  onDeleteAccountClick,
}: DangerZoneSectionProps) {
  return (
    <section
      aria-labelledby="danger-zone-title"
      className="border-t border-border pt-8"
    >
      <h2
        id="danger-zone-title"
        className="text-base font-semibold text-foreground sm:text-lg"
      >
        Удаление аккаунта
      </h2>
      <p className="mt-2 w-full text-sm leading-relaxed text-muted-foreground">
        Аккаунт и загруженные документы будут{" "}
        <span className="font-medium text-foreground">
          удалены безвозвратно
        </span>
        . Протоколы и результаты соревнований сохранятся в соответствии с{" "}
        <PolicyLink href={LEGAL_SECTION_8}>
          Политикой обработки персональных данных
        </PolicyLink>
        .
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onDeleteAccountClick}
        className="mt-4 h-9 border-[var(--main-red)]/50 px-4 text-[var(--main-red)] shadow-none hover:bg-[var(--main-red)] hover:text-white"
      >
        Удалить аккаунт
      </Button>
    </section>
  );
}
