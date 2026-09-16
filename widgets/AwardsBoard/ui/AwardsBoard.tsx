'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { canAccessEventAdmin, useMe } from '@/entities/user';
import { useEvent } from '@/entities/event';
import {
  athleteDisplayName,
  formatPlaceLabel,
  useBracketsByEvent,
  rankingFromFights,
  type BracketDto,
  type RankedAthlete,
} from '@/entities/bracket';
import { formatDate } from '@/shared/lib/date/formatDate';
import { cn } from '@/shared/lib/utils';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { AdminBoardSkeleton } from '@/shared/ui/admin-board-skeleton';
import { BoardError } from '@/shared/ui/board-error';
import { BackToStagesLink } from '@/features/back-to-stages';
import { StatsLink } from '@/features/stats-link';
import { Button } from '@/shared/ui/button';
import { Modal, MODAL_CANCEL_CLASS, MODAL_CONFIRM_CLASS } from '@/shared/ui/modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/ui/tooltip';
import { Download, Eye, Printer, Trophy } from 'lucide-react';
import { notify } from '@/shared/ui/notify';
import {
  awardCategoryLabel,
  documentsForRanking,
  type AwardDocumentModel,
} from '../lib/awardDocuments';
import {
  downloadAwardPdf,
  printAwardDocuments,
} from '../lib/downloadAwardPdf';
import { AwardSheet } from './AwardSheet';

type CategoryRanking = {
  bracket: BracketDto;
  label: string;
  ranking: RankedAthlete[];
  documents: AwardDocumentModel[];
};

type DisciplineSection = {
  key: string;
  title: string;
  categories: CategoryRanking[];
};

function placeTone(place: number): string {
  if (place === 1) return 'font-bold text-amber-500 dark:text-amber-400';
  if (place === 2) return 'font-bold text-zinc-500 dark:text-[#c9d1dc]';
  if (place === 3) return 'font-semibold text-orange-700 dark:text-orange-400';
  return 'font-medium text-muted-foreground';
}

function tiedCounts(ranking: RankedAthlete[]): Map<number, number> {
  const tied = new Map<number, number>();
  for (const row of ranking) {
    tied.set(row.place, (tied.get(row.place) ?? 0) + 1);
  }
  return tied;
}

function AwardPreviewFrame({ doc }: { doc: AwardDocumentModel }) {
  return (
    <div
      className="shrink-0 overflow-hidden rounded-sm shadow-md"
      style={{
        width: 'min(100cqw, calc(100cqh * 297 / 210))',
        height: 'min(100cqh, calc(100cqw * 210 / 297))',
      }}
    >
      <AwardSheet doc={doc} />
    </div>
  );
}

export default function AwardsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);
  const { data, loading, error, refetch } = useBracketsByEvent(eventId, {
    enabled: Boolean(eventId),
  });
  // На телефонах открытие PDF почти всегда идёт как скачивание файла
  // (мобильные браузеры/WebView часто не умеют показывать PDF во встроенном
  // просмотрщике) — кнопка «Печатать» там сбивает с толку, честнее сразу
  // предлагать «Скачать».
  const isPhone = useMediaQuery('(max-width: 767px)');

  const [preview, setPreview] = useState<{
    title: string;
    docs: AwardDocumentModel[];
    filename?: string;
  } | null>(null);
  const [printing, setPrinting] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const isAuth = Boolean(me);
  const canAccess = canAccessEventAdmin(me, event);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push('/');
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  const eventInfo = useMemo(
    () => ({
      title: event?.title ?? 'Соревнование',
      date: event?.date ? formatDate(event.date) : '',
      location: event?.location ?? '',
    }),
    [event],
  );

  const sections = useMemo((): DisciplineSection[] => {
    const brackets: BracketDto[] = data ?? [];
    const byDiscipline = new Map<string, CategoryRanking[]>();

    for (const bracket of brackets) {
      const ranking = rankingFromFights(bracket.fights ?? []);
      if (!ranking) continue;
      const wc = bracket.weightCategory;
      const title = wc.discipline?.displayName || wc.discipline?.name || 'Направление';
      const key = wc.discipline?.id || title;
      const label = awardCategoryLabel(bracket.weightCategory);
      const documents = documentsForRanking(ranking, tiedCounts(ranking), {
        event: eventInfo,
        categoryLabel: label,
        disciplineTitle: title,
      });
      const list = byDiscipline.get(key) ?? [];
      list.push({ bracket, label, ranking, documents });
      byDiscipline.set(key, list);
    }

    return Array.from(byDiscipline.entries())
      .map(([key, categories]) => {
        const title =
          categories[0]?.bracket.weightCategory.discipline?.displayName ||
          categories[0]?.bracket.weightCategory.discipline?.name ||
          'Направление';
        const sorted = [...categories].sort((a, b) =>
          a.label.localeCompare(b.label, 'ru'),
        );
        return { key, title, categories: sorted };
      })
      .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }, [data, eventInfo]);

  const printDocs = async (key: string, docs: AwardDocumentModel[]) => {
    if (docs.length === 0) return;
    setPrinting(key);
    try {
      await printAwardDocuments(docs);
    } catch (err) {
      notify.error(
        err instanceof Error && err.message === 'popup-blocked'
          ? 'Разрешите всплывающие окна, чтобы печатать грамоты.'
          : 'Не удалось открыть печать. Попробуйте ещё раз.',
      );
    } finally {
      setPrinting(null);
    }
  };

  const downloadDocs = async (
    key: string,
    docs: AwardDocumentModel[],
    filename?: string,
  ) => {
    if (docs.length === 0) return;
    setPrinting(key);
    try {
      await downloadAwardPdf(docs, filename);
    } catch {
      notify.error('Не удалось скачать грамоту. Попробуйте ещё раз.');
    } finally {
      setPrinting(null);
    }
  };

  const savePreviewPdf = async () => {
    if (!preview || preview.docs.length === 0) return;
    setDownloading(true);
    try {
      await downloadAwardPdf(preview.docs, preview.filename);
    } catch {
      notify.error('Не удалось скачать PDF. Попробуйте ещё раз.');
    } finally {
      setDownloading(false);
    }
  };

  if (meLoading || loading || eventLoading) {
    return <AdminBoardSkeleton />;
  }

  if (!isAuth || !canAccess) {
    return null;
  }

  if (error) {
    return (
      <BoardError
        error={error}
        fallback="Не удалось загрузить данные награждения."
        onRetry={refetch}
      />
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Награждение</h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          Места появляются, когда в категории сыгран финал. Грамоту можно
          посмотреть и напечатать в строке участника или открыть все сразу.
        </p>
        <StatsLink eventId={eventId} />
      </div>

      {sections.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              Когда в категории сыграют финал, здесь появится таблица мест.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.key} className="space-y-4">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                {section.title}
              </h2>
              {section.categories.map((category) => {
                const tied = tiedCounts(category.ranking);
                return (
                  <Card key={category.bracket.id}>
                    <CardHeader className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                            <Trophy className="h-5 w-5" />
                          </div>
                          <CardTitle className="text-lg text-pretty">
                            {category.label}
                          </CardTitle>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto"
                          disabled={category.documents.length === 0}
                          onClick={() =>
                            setPreview({
                              title: category.label,
                              docs: category.documents,
                              filename: `Грамоты — ${category.label}.pdf`,
                            })
                          }
                        >
                          <Eye className="h-4 w-4" />
                          Просмотреть все
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-4 pt-0">
                      {/* Карточки — только на телефоне: с планшета таблица
                          помещается (4 колонки), и она информативнее. */}
                      <ul className="space-y-2 md:hidden">
                        {category.ranking.map((row) => {
                          const certificate = category.documents.find(
                            (d) => d.id === `${row.participant.id}-certificate`,
                          );
                          const rowKey = `${category.bracket.id}-${row.participant.id}`;
                          return (
                            <li
                              key={row.participant.id}
                              className="flex items-center gap-3 rounded-lg border px-3 py-2.5"
                            >
                              {/* Место — отдельный бейдж слева, на своей подложке:
                                  инлайн с именем («1 место Смирнов А.») на узкой
                                  карточке читался как сплошная строка. */}
                              <span
                                className={cn(
                                  "inline-flex h-7 w-11 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-center",
                                  placeTone(row.place),
                                )}
                                title={formatPlaceLabel(
                                  row.place,
                                  tied.get(row.place) ?? 1,
                                )}
                              >
                                {formatPlaceLabel(
                                  row.place,
                                  tied.get(row.place) ?? 1,
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-foreground whitespace-normal break-words">
                                  {athleteDisplayName(row.participant)}
                                </p>
                                {row.participant.organization ? (
                                  <p className="mt-0.5 text-xs text-muted-foreground whitespace-normal break-words">
                                    {row.participant.organization}
                                  </p>
                                ) : null}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  disabled={!certificate}
                                  aria-label="Посмотреть грамоту"
                                  onClick={() => {
                                    if (!certificate) return;
                                    setPreview({
                                      title: athleteDisplayName(
                                        row.participant,
                                      ),
                                      docs: [certificate],
                                    });
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  disabled={
                                    !certificate || printing === rowKey
                                  }
                                  aria-label={
                                    isPhone
                                      ? 'Скачать грамоту'
                                      : 'Печатать грамоту'
                                  }
                                  onClick={() => {
                                    if (!certificate) return;
                                    if (isPhone) {
                                      void downloadDocs(rowKey, [certificate]);
                                    } else {
                                      void printDocs(rowKey, [certificate]);
                                    }
                                  }}
                                >
                                  {isPhone ? (
                                    <Download className="h-4 w-4" />
                                  ) : (
                                    <Printer className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="hidden md:block">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-24">Место</TableHead>
                              <TableHead>Участник</TableHead>
                              <TableHead>Организация</TableHead>
                              <TableHead className="w-36 text-right">
                                Грамота
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {category.ranking.map((row) => {
                              const certificate = category.documents.find(
                                (d) =>
                                  d.id ===
                                  `${row.participant.id}-certificate`,
                              );
                              const rowKey = `${category.bracket.id}-${row.participant.id}`;
                              return (
                                <TableRow key={row.participant.id}>
                                  <TableCell className={placeTone(row.place)}>
                                    {formatPlaceLabel(
                                      row.place,
                                      tied.get(row.place) ?? 1,
                                    )}
                                  </TableCell>
                                  <TableCell className="font-medium text-gray-900 dark:text-white">
                                    {athleteDisplayName(row.participant)}
                                  </TableCell>
                                  <TableCell className="text-gray-600 dark:text-gray-400">
                                    {row.participant.organization || '—'}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="inline-flex items-center justify-end gap-1">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            className="h-8 w-8"
                                            disabled={!certificate}
                                            onClick={() => {
                                              if (!certificate) return;
                                              setPreview({
                                                title: athleteDisplayName(
                                                  row.participant,
                                                ),
                                                docs: [certificate],
                                              });
                                            }}
                                          >
                                            <Eye className="h-4 w-4" />
                                            <span className="sr-only">
                                              Посмотреть грамоту
                                            </span>
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          Посмотреть грамоту
                                        </TooltipContent>
                                      </Tooltip>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            className="h-8 w-8"
                                            disabled={
                                              !certificate ||
                                              printing === rowKey
                                            }
                                            onClick={() => {
                                              if (certificate) {
                                                void printDocs(rowKey, [
                                                  certificate,
                                                ]);
                                              }
                                            }}
                                          >
                                            <Printer className="h-4 w-4" />
                                            <span className="sr-only">
                                              Печатать грамоту
                                            </span>
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          Печатать грамоту
                                        </TooltipContent>
                                      </Tooltip>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </section>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        pinEnd
        title={preview?.title ?? 'Грамота'}
        contentClassName="!flex h-[min(94dvh,56rem)] max-h-[min(94dvh,56rem)] w-[min(calc(100%-1rem),52rem)] max-w-[52rem] !flex-col gap-2 overflow-hidden p-3 sm:p-4"
        headerClassName="shrink-0 pr-8"
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              className={MODAL_CANCEL_CLASS}
              onClick={() => setPreview(null)}
            >
              Закрыть
            </Button>
            {/* На телефоне PDF почти всегда открывается как скачивание —
                кнопка «Печатать» там ничего не печатает сама по себе и
                только сбивает с толку, оставляем один явный «Скачать». */}
            {!isPhone ? (
              <Button
                type="button"
                className={MODAL_CONFIRM_CLASS}
                disabled={!preview?.docs.length || printing === 'preview'}
                onClick={() => {
                  if (preview) void printDocs('preview', preview.docs);
                }}
              >
                <Printer className="h-4 w-4" />
                {printing === 'preview' ? 'Печать…' : 'Печатать'}
              </Button>
            ) : null}
            <Button
              type="button"
              className={MODAL_CONFIRM_CLASS}
              disabled={!preview?.docs.length || downloading}
              onClick={() => void savePreviewPdf()}
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Скачивание…' : 'Скачать PDF'}
            </Button>
          </>
        }
      >
        {preview && (
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <div
              className="absolute inset-0 overflow-auto"
              style={{ containerType: 'size' }}
            >
              <div
                className={
                  preview.docs.length === 1
                    ? 'flex h-full min-h-0 w-full items-center justify-center p-1'
                    : 'flex w-full flex-col items-center gap-4 p-1'
                }
              >
                {preview.docs.map((doc) => (
                  <AwardPreviewFrame key={doc.id} doc={doc} />
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
