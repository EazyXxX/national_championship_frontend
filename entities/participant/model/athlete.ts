import type { EventRegistrationWithUser as EventRegistration } from "@/entities/event";
import type { CompetitionRegistrationDto } from "./types";

export type { EventRegistration };

/** Сопоставляет регистрацию на событие с уже взвешенным спортсменом. */
export function isSamePersonAsCompetitionReg(
  eventReg: EventRegistration,
  compReg: CompetitionRegistrationDto,
): boolean {
  const user = eventReg.user;
  if (!user) return false;

  const userEmail = user.email?.toLowerCase();
  const userName = user.name || "";
  const nameParts = userName.trim().split(/\s+/);
  const userLastName = nameParts[0] || "";
  const userFirstName = nameParts[1] || "";
  const userDateOfBirth = user.dateOfBirth;
  const participant = compReg.participant;

  if (
    userEmail &&
    participant.email &&
    participant.email.toLowerCase() === userEmail
  ) {
    return true;
  }

  if (userDateOfBirth) {
    const userDob = new Date(userDateOfBirth).toISOString().split("T")[0];
    const participantDob = new Date(participant.dateOfBirth)
      .toISOString()
      .split("T")[0];

    if (
      participant.lastName.toLowerCase() === userLastName.toLowerCase() &&
      participant.firstName.toLowerCase() === userFirstName.toLowerCase() &&
      participantDob === userDob
    ) {
      return true;
    }
  }

  return false;
}
