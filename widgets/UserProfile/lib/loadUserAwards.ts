import {
  athleteDisplayName,
  getBracketsByEvent,
  rankingFromFights,
  type BracketParticipant,
} from "@/entities/bracket";
import { getEvents } from "@/entities/event";
import { formatDate } from "@/shared/lib/date/formatDate";
import {
  awardCategoryLabel,
  documentsForRanking,
  type AwardDocumentModel,
} from "@/widgets/AwardsBoard/lib/awardDocuments";

function normalizeName(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function participantMatchesUser(
  participant: BracketParticipant,
  user: { id: string; name: string | null },
): boolean {
  if (participant.id === user.id) return true;
  const userName = normalizeName(user.name ?? "");
  if (!userName) return false;
  const full = normalizeName(athleteDisplayName(participant));
  if (full === userName) return true;
  const lastFirst = normalizeName(
    `${participant.lastName} ${participant.firstName}`,
  );
  const firstLast = normalizeName(
    `${participant.firstName} ${participant.lastName}`,
  );
  return userName === lastFirst || userName === firstLast;
}

function tiedCounts(ranking: { place: number }[]): Map<number, number> {
  const tied = new Map<number, number>();
  for (const row of ranking) {
    tied.set(row.place, (tied.get(row.place) ?? 0) + 1);
  }
  return tied;
}

export async function loadUserAwards(user: {
  id: string;
  name: string | null;
}): Promise<AwardDocumentModel[]> {
  try {
    const events = await getEvents();
    if (!events || events.length === 0) return [];

    const groups = await Promise.allSettled(
      events.map(async (event) => {
        try {
          const brackets = await getBracketsByEvent(event.id);
          if (!brackets || brackets.length === 0) return [];

          const eventInfo = {
            title: event.title,
            date: event.date ? formatDate(event.date) : "",
            location: event.location ?? "",
          };

          const docs: AwardDocumentModel[] = [];
          for (const bracket of brackets) {
            const ranking = rankingFromFights(bracket.fights ?? []);
            if (!ranking) continue;
            const mine = ranking.filter((row) =>
              participantMatchesUser(row.participant, user),
            );
            if (mine.length === 0) continue;
            const wc = bracket.weightCategory;
            const documents = documentsForRanking(mine, tiedCounts(ranking), {
              event: eventInfo,
              categoryLabel: awardCategoryLabel(wc),
              disciplineTitle:
                wc.discipline?.displayName ||
                wc.discipline?.name ||
                "Направление",
            }).map((doc) => ({
              ...doc,
              id: `${event.id}-${doc.id}`,
            }));
            docs.push(...documents);
          }
          return docs;
        } catch (error) {
          console.debug(`Failed to load awards for event ${event.id}:`, error);
          return [];
        }
      }),
    );

    return groups
      .flatMap((group) => (group.status === "fulfilled" ? group.value : []))
      .sort((a, b) => a.eventTitle.localeCompare(b.eventTitle, "ru"));
  } catch (error) {
    console.error("Failed to load user awards:", error);
    return [];
  }
}
