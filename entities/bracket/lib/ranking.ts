import type { BracketFight, BracketParticipant } from "../model/types";

export type RankedAthlete = {
  place: number;
  participant: BracketParticipant;
};

function fightLoser(fight: BracketFight): BracketParticipant | null {
  if (!fight.winner) return null;
  if (fight.participant1?.id === fight.winner.id) return fight.participant2;
  if (fight.participant2?.id === fight.winner.id) return fight.participant1;
  return null;
}

/**
 * Места по завершённому финалу одиночной сетки.
 * 1 и 2 — финал, оба полуфинала — 3, четвертьфинал — 5 и дальше 2^k+1.
 * Пока финал не сыгран, мест нет.
 */
export function rankingFromFights(
  fights: BracketFight[],
): RankedAthlete[] | null {
  const final = fights.find((fight) => fight.isFinal);
  if (!final || final.status !== "COMPLETED" || !final.winner) return null;

  const byId = new Map<string, RankedAthlete>();
  const setPlace = (participant: BracketParticipant | null, place: number) => {
    if (!participant) return;
    const current = byId.get(participant.id);
    if (!current || place < current.place) {
      byId.set(participant.id, { place, participant });
    }
  };

  setPlace(final.winner, 1);
  setPlace(fightLoser(final), 2);

  for (const fight of fights) {
    if (fight.id === final.id) continue;
    if (fight.status !== "COMPLETED" || !fight.winner) continue;
    const depth = final.round - fight.round;
    if (depth < 1) continue;
    setPlace(fightLoser(fight), 2 ** depth + 1);
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.place !== b.place) return a.place - b.place;
    const last = a.participant.lastName.localeCompare(
      b.participant.lastName,
      "ru",
    );
    if (last !== 0) return last;
    return a.participant.firstName.localeCompare(b.participant.firstName, "ru");
  });
}

export function formatPlaceLabel(place: number, tiedCount: number): string {
  if (place === 3 || tiedCount <= 1) return String(place);
  return `${place}–${place + tiedCount - 1}`;
}

export function athleteDisplayName(participant: BracketParticipant): string {
  const parts = [participant.lastName, participant.firstName];
  if (participant.middleName) parts.push(participant.middleName);
  return parts.join(" ");
}
