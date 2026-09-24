import type { CompetitionRegistrationDto as CompetitionRegistration } from "@/entities/participant";
import type { EventRegistrationWithUser as EventRegistration } from "@/entities/event";
import { disciplineLabel } from "./athlete";
import { isSamePersonAsCompetitionReg } from "@/entities/participant";

/** Фильтрует уже взвешенных спортсменов по поисковому запросу. */
export function filterWeighedRegistrations(
  registrations: CompetitionRegistration[],
  query: string,
): CompetitionRegistration[] {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return registrations;

  return registrations.filter((registration) => {
    const p = registration.participant;
    const fullName =
      `${p.lastName} ${p.firstName} ${p.middleName || ""}`.toLowerCase();
    const weight = p.weight.toString();
    const organization = (p.organization || "").toLowerCase();
    const category = registration.weightCategory;

    return (
      fullName.includes(normalized) ||
      weight.includes(normalized) ||
      organization.includes(normalized) ||
      category.label.toLowerCase().includes(normalized) ||
      category.ageGroup.name.toLowerCase().includes(normalized) ||
      disciplineLabel(category.discipline.displayName).includes(normalized) ||
      p.firstName.toLowerCase().includes(normalized) ||
      p.lastName.toLowerCase().includes(normalized) ||
      (p.middleName || "").toLowerCase().includes(normalized)
    );
  });
}

/**
 * Фильтрует зарегистрированных на событие, но ещё не взвешенных
 * спортсменов по поисковому запросу (имя или email).
 */
export function filterPendingRegistrations(
  eventRegistrations: EventRegistration[],
  weighedRegistrations: CompetitionRegistration[] | undefined,
  query: string,
): EventRegistration[] {
  let filtered = eventRegistrations;

  if (weighedRegistrations) {
    filtered = filtered.filter(
      (eventReg) =>
        !weighedRegistrations.some((compReg) =>
          isSamePersonAsCompetitionReg(eventReg, compReg),
        ),
    );
  }

  const normalized = query.toLowerCase().trim();
  if (!normalized) return filtered;

  return filtered.filter((registration) => {
    const name = (registration.user.name || "").toLowerCase();
    const email = (registration.user.email || "").toLowerCase();
    return name.includes(normalized) || email.includes(normalized);
  });
}
