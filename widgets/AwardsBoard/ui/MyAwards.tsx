"use client";

import { useMemo, useState } from "react";
import { Download, Eye, Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  getBracketsByEvent,
  rankingFromFights,
  type RankedAthlete,
} from "@/entities/bracket";
import {
  getMyEventRegistrations,
  type EventRegistrationDto,
} from "@/entities/event";
import { getMyParticipants } from "@/entities/participant";
import type { UserProfile } from "@/entities/user";
import { formatDate } from "@/shared/lib/date/formatDate";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { Button } from "@/shared/ui/button";
import { Loader } from "@/shared/ui/loader";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import {
  awardCategoryLabel,
  documentsForRanking,
  type AwardDocumentModel,
} from "../lib/awardDocuments";
import { downloadAwardPdf } from "../lib/downloadAwardPdf";
import { participantBelongsToUser } from "../lib/matchAthlete";
import { AwardPreviewModal } from "./AwardPreviewModal";

type MyAwardRow = {
  id: string;
  eventTitle: string;
  eventDate: string;
  categoryLabel: string;
  placeLabel: string;
  place: number;
  doc: AwardDocumentModel;
};

function tiedCounts(ranking: RankedAthlete[]): Map<number, number> {
  const tied = new Map<number, number>();
  for (const row of ranking) {
    tied.set(row.place, (tied.get(row.place) ?? 0) + 1);
  }
  return tied;
}

function placeTone(place: number): string {
  if (place === 1) return "text-amber-600 dark:text-amber-400 font-bold";
  if (place === 2) return "text-slate-500 dark:text-slate-300 font-semibold";
  if (place === 3) return "text-orange-700 dark:text-orange-400 font-semibold";
  return "text-gray-900 dark:text-gray-100";
}

async function loadMyAwards(me: UserProfile): Promise<MyAwardRow[]> {
  const [registrations, owned] = await Promise.all([
    getMyEventRegistrations(),
    getMyParticipants().catch(() => []),
  ]);
  const ownedIds = new Set(owned.map((p) => p.id));
  const events = (registrations ?? [])
    .map((reg: EventRegistrationDto) => reg.event)
    .filter((event): event is NonNullable<EventRegistrationDto["event"]> =>
      Boolean(event?.id),
    );

  const uniqueEvents = [
    ...new Map(events.map((event) => [event.id, event])).values(),
  ];

  const groups = await Promise.all(
    uniqueEvents.map(async (event) => {
      try {
        const brackets = await getBracketsByEvent(event.id);
        const eventInfo = {
          title: event.title,
          date: event.date ? formatDate(event.date) : "",
          location: event.location ?? "",
        };
        const rows: MyAwardRow[] = [];
        for (const bracket of brackets) {
          const ranking = rankingFromFights(bracket.fights ?? []);
          if (!ranking) continue;
          const mine = ranking.filter((row) =>
            participantBelongsToUser(row.participant, me, ownedIds),
          );
          if (mine.length === 0) continue;
          const label = awardCategoryLabel(bracket.weightCategory);
          const disciplineTitle =
            bracket.weightCategory.discipline?.displayName ||
            bracket.weightCategory.discipline?.name ||
            "Направление";
          const docs = documentsForRanking(mine, tiedCounts(ranking), {
            event: eventInfo,
            categoryLabel: label,
            disciplineTitle,
          });
          for (const doc of docs) {
            rows.push({
              id: `${event.id}-${doc.id}`,
              eventTitle: event.title,
              eventDate: eventInfo.date,
              categoryLabel: label,
              placeLabel: doc.placeLabel,
              place: doc.place,
              doc,
            });
          }
        }
        return rows;
      } catch {
        return [];
      }
    }),
  );

  return groups.flat().sort((a, b) => {
    const byEvent = a.eventTitle.localeCompare(b.eventTitle, "ru");
    if (byEvent !== 0) return byEvent;
    return a.place - b.place;
  });
}

export function MyAwards({ me }: { me: UserProfile }) {
  const { data, loading } = useAsyncResource(
    () => loadMyAwards(me),
    [me.id, me.name],
  );
  const awards = data ?? [];
  const [preview, setPreview] = useState<AwardDocumentModel | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const byEvent = new Map<string, MyAwardRow[]>();
    for (const row of awards) {
      const list = byEvent.get(row.eventTitle) ?? [];
      list.push(row);
      byEvent.set(row.eventTitle, list);
    }
    return Array.from(byEvent.entries());
  }, [awards]);

  const downloadOne = async (row: MyAwardRow) => {
    setDownloadingId(row.id);
    try {
      await downloadAwardPdf([row.doc]);
    } catch {
      toast.error("Не удалось скачать PDF. Попробуйте ещё раз.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-8 w-full max-w-3xl mt-8">
      <h2 className="text-xl font-bold mb-6">Мои грамоты</h2>
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader size="md" label="Загрузка грамот..." />
        </div>
      ) : awards.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">
          Грамоты появятся здесь, когда в вашей категории сыграют финал.
        </p>
      ) : (
        <div className="space-y-6">
          {grouped.map(([eventTitle, rows]) => (
            <section key={eventTitle}>
              <h3 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">
                {eventTitle}
                {rows[0]?.eventDate ? ` · ${rows[0].eventDate}` : ""}
              </h3>
              <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                {rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium text-gray-900 dark:text-white">
                        <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
                        <span className={placeTone(row.place)}>
                          {row.placeLabel} место
                        </span>
                      </p>
                      <p className="mt-1 truncate text-sm text-gray-500 dark:text-gray-400">
                        {row.categoryLabel}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setPreview(row.doc)}
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">Посмотреть грамоту</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Посмотреть грамоту</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={downloadingId === row.id}
                            onClick={() => void downloadOne(row)}
                          >
                            <Download className="h-4 w-4" />
                            <span className="sr-only">Скачать PDF</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Скачать PDF</TooltipContent>
                      </Tooltip>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <AwardPreviewModal
        open={Boolean(preview)}
        title={preview?.athleteName ?? "Грамота"}
        docs={preview ? [preview] : []}
        onClose={() => setPreview(null)}
        showPrint={false}
      />
    </div>
  );
}
