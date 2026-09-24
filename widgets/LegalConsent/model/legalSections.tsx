import type { LegalSection } from "@/shared/config/legal";
import { PERSONAL_DATA_POLICY } from "@/shared/config/legal";

export {
  CONSENT_HINT_TEXT,
  CONSENT_LINK_TEXT,
  CONSENT_PLAIN_TEXT,
  PERSONAL_DATA_CONSENT_TEXT,
  PERSONAL_DATA_POLICY,
  PERSONAL_DATA_POLICY_VERSION,
  formatPolicyVersion,
  type LegalSection,
} from "@/shared/config/legal";

/**
 * Устойчивый идентификатор раздела политики для якорных ссылок (`/legal#8`):
 * номер до первой точки в заголовке («8. Удаление аккаунта…» → `"8"`).
 */
export function getLegalSectionId(title: string): string {
  return title.split(".")[0].trim();
}

/** Блок политики, который можно переиспользовать в любом контейнере. */
export function LegalOutline({
  title,
  items,
}: Pick<LegalSection, "title" | "items">) {
  return (
    <section
      id={getLegalSectionId(title)}
      className="legal-section scroll-mt-4"
    >
      <h3 className="text-base font-semibold text-foreground max-sm:text-sm">
        {title}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground max-sm:text-sm">
        {PERSONAL_DATA_POLICY.length > 0 &&
          items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}
