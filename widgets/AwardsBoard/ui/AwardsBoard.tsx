'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useMe } from '@/entities/user';
import { useEvent } from '@/entities/event';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import {
  athleteDisplayName,
  formatPlaceLabel,
  getBracketsByEvent,
  rankingFromFights,
  type BracketDto,
  type RankedAthlete,
} from '@/entities/bracket';
import { formatDate } from '@/shared/lib/date/formatDate';
import { Loader } from '@/shared/ui/loader';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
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

function categoryLabel(bracket: BracketDto): string {
  const wc = bracket.weightCategory;
  const gender = wc.gender === 'FEMALE' ? 'Женщины' : 'Мужчины';
  return [wc.ageGroup?.name, gender, wc.label ? `${wc.label} кг` : null]
    .filter(Boolean)
    .join(' • ');
}

function placeTone(place: number): string {
  if (place === 1) return 'text-amber-600 dark:text-amber-400 font-bold';
  if (place === 2) return 'text-slate-500 dark:text-slate-300 font-semibold';
  if (place === 3) return 'text-orange-700 dark:text-orange-400 font-semibold';
  return 'text-gray-900 dark:text-gray-100';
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
  const { data, loading, error } = useAsyncResource(
    () => getBracketsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const [preview, setPreview] = useState<{
    title: string;
    docs: AwardDocumentModel[];
    filename?: string;
  } | null>(null);
  const [printing, setPrinting] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const isAuth = Boolean(me);
  const isAdmin = Boolean(me?.isAdmin ?? me?.isSuperAdmin);

  useEffect(() => {
    if (!meLoading && (!isAuth || !isAdmin)) {
      router.push('/');
    }
  }, [meLoading, isAuth, isAdmin, router]);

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
      const label = categoryLabel(bracket);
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
        err instanceof Error && err.message === 'award-not-ready'
          ? 'Грамота ещё не готова к печати. Попробуйте ещё раз.'
          : 'Не удалось открыть печать. Попробуйте ещё раз.',
      );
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
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!isAuth || !isAdmin) {
    return null;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
          Ошибка при загрузке данных: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Награждение
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Места появляются, когда в категории сыгран финал. Грамоту можно
          посмотреть и напечатать в строке участника или открыть все сразу.
        </p>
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
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                            <Trophy className="h-5 w-5" />
                          </div>
                          <CardTitle className="text-lg">{category.label}</CardTitle>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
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
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-24">Место</TableHead>
                            <TableHead>Участник</TableHead>
                            <TableHead>Организация</TableHead>
                            <TableHead className="w-36 text-right">Грамота</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {category.ranking.map((row) => {
                            const certificate = category.documents.find(
                              (d) => d.id === `${row.participant.id}-certificate`,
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
                                            !certificate || printing === rowKey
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
        title={preview?.title ?? 'Грамота'}
        contentClassName="!flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-none !flex-col gap-3 overflow-hidden p-4 sm:max-w-none sm:p-5"
        headerClassName="shrink-0 pr-8"
        footerClassName="shrink-0 flex-col gap-2 sm:flex-col"
        footer={
          <>
            <div className="grid w-full grid-cols-2 gap-2">
              <Button
                type="button"
                className="w-full bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
                disabled={!preview?.docs.length || printing === 'preview'}
                onClick={() => {
                  if (preview) void printDocs('preview', preview.docs);
                }}
              >
                <Printer className="h-4 w-4" />
                {printing === 'preview' ? 'Печать…' : 'Печатать'}
              </Button>
              <Button
                type="button"
                className="w-full hover:bg-neutral-700 dark:hover:bg-neutral-300"
                disabled={!preview?.docs.length || downloading}
                onClick={() => void savePreviewPdf()}
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Скачивание…' : 'Скачать PDF'}
              </Button>
            </div>
            <Button
              type="button"
              className="w-full bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-white/12 dark:text-white dark:hover:bg-white/20"
              onClick={() => setPreview(null)}
            >
              Закрыть
            </Button>
          </>
        }
      >
        {preview && (
          <div className="relative min-h-0 flex-1">
            <div
              className="absolute inset-0 overflow-auto"
              style={{ containerType: 'size' }}
            >
              <div
                className={
                  preview.docs.length === 1
                    ? 'flex h-full items-center justify-center'
                    : 'flex flex-col items-center gap-4'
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
