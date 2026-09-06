import type { BracketParticipant } from "@/entities/bracket";

export function parsePersonName(fullName: string | null | undefined): {
  lastName: string;
  firstName: string;
  middleName: string;
} {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return {
    lastName: parts[0] ?? "",
    firstName: parts[1] ?? "",
    middleName: parts.slice(2).join(" "),
  };
}

export function participantBelongsToUser(
  participant: Pick<
    BracketParticipant,
    "id" | "firstName" | "lastName" | "middleName"
  >,
  user: { name?: string | null },
  ownedParticipantIds?: Set<string>,
): boolean {
  if (ownedParticipantIds?.has(participant.id)) return true;
  const parsed = parsePersonName(user.name);
  if (!parsed.lastName || !parsed.firstName) return false;
  if (
    participant.lastName.trim().toLowerCase() !== parsed.lastName.toLowerCase()
  ) {
    return false;
  }
  if (
    participant.firstName.trim().toLowerCase() !==
    parsed.firstName.toLowerCase()
  ) {
    return false;
  }
  if (parsed.middleName && participant.middleName) {
    return (
      participant.middleName.trim().toLowerCase() ===
      parsed.middleName.toLowerCase()
    );
  }
  return true;
}
