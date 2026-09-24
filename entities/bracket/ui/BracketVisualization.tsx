"use client";

import React, { useMemo } from "react";
import { Trophy } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { getFightStatusLabel } from "../lib/fightStatus";
import { MobileBracket } from "./MobileBracket";
import type {
  BracketFight,
  BracketDto,
  BracketParticipant,
} from "../model/types";

interface BracketVisualizationProps {
  bracket: Pick<BracketDto, "id" | "bracketSize" | "fights">;
  onFightClick?: (fightId: string) => void;
  /** Highlight fights matching athlete search (case-insensitive). */
  highlightQuery?: string;
  /** Highlight fights on this mat; dim the rest when set. */
  highlightMatId?: string | null;
  /** Mobile mode: vertical list of rounds optimized for mobile devices */
  mobile?: boolean;
  /** Vertical tree layout (rounds top-to-bottom) for portrait screens. */
  vertical?: boolean;
  /** Показывать заголовки колонок-этапов внутри дерева. */
  showRoundHeaders?: boolean;
  /** Зеркальная вёрстка дерева: финал слева, первый раунд справа. */
  mirrored?: boolean;
  /** Минимальная высота дерева — см. CompactBracket. */
  minTreeHeight?: number;
}

const ROUND_LABELS_FROM_FINAL = ["Финал", "1/2", "1/4", "1/8", "1/16"] as const;

/** Название этапа (раунда) по его номеру: «Финал», «1/2», «1/4» и т.д. */
export function roundStageLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  return ROUND_LABELS_FROM_FINAL[fromEnd] ?? `Раунд ${round}`;
}

const roundLabel = roundStageLabel;

function nameOf(p: BracketParticipant | null): string {
  if (!p) return "";
  return [p.lastName, p.firstName].filter(Boolean).join(" ");
}

function fightMatchesQuery(fight: BracketFight, query: string): boolean {
  if (!query) return false;
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const hay = [fight.participant1, fight.participant2, fight.winner]
    .filter(Boolean)
    .map((p) =>
      [p!.lastName, p!.firstName, p!.middleName, p!.organization]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    )
    .join(" ");
  return hay.includes(q);
}

function statusDot(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-600 dark:bg-emerald-400";
    case "IN_PROGRESS":
      return "bg-sky-600 dark:bg-sky-400 animate-pulse";
    case "PAUSED":
      return "bg-amber-600 dark:bg-amber-400";
    case "CANCELLED":
      return "bg-red-600 dark:bg-red-400";
    default:
      return "bg-zinc-400 dark:bg-zinc-500";
  }
}

/** Winner: gold weight — readable in light and dark. */
function ParticipantRow({
  name,
  score,
  isWinner,
}: {
  name: string;
  score?: number | null;
  isWinner: boolean;
}) {
  const hasName = name.trim().length > 0;
  return (
    <div
      className={cn(
        "flex h-7 items-center justify-between gap-2 rounded px-2 text-[12.5px] leading-none",
        isWinner
          ? "bg-amber-500/20 font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-100"
          : "text-foreground",
      )}
    >
      {/* Пустой слот — видимый прочерк: карточка читается как «место
          для двоих», а не как потерянная строка. */}
      <span
        className={cn(
          "truncate",
          !hasName && "text-muted-foreground/60",
        )}
        title={name || undefined}
      >
        {hasName ? name : "—"}
      </span>
      {hasName && typeof score === "number" ? (
        <span
          className={cn(
            "shrink-0 text-xs font-semibold tabular-nums",
            isWinner
              ? "text-amber-800 dark:text-amber-100"
              : "text-muted-foreground",
          )}
        >
          {score}
        </span>
      ) : (
        <span className="w-6 shrink-0" aria-hidden />
      )}
    </div>
  );
}

// Геометрия горизонтальной (десктопной) сетки. Высота слота первого раунда:
// каждый следующий раунд занимает вдвое больший слот, поэтому карточка
// раунда r стоит ровно между двумя своими предками.
const SLOT = 100;
const HEADER_H = 36;
const CONNECTOR_W = 24;
// Фиксированная ширина колонки раунда: колонки НЕ сжимаются флексом/гридом,
// сетка растёт вширь (горизонтальный скролл), а не схлопывается.
const ROUND_COL_W = 208;
// Фиксированный зазор между колонками раундов (в нём рисуются коннекторы).
const ROUND_GAP = 32;
// Экспортируем геометрию колонок: строка «этапов» над общей сеткой должна
// выравниваться по тем же ширинам, что и колонки самого дерева.
export const COMPACT_ROUND_COL_W = ROUND_COL_W;
export const COMPACT_ROUND_GAP = ROUND_GAP;
// Высота слота первого раунда — база геометрии CompactBracket. Экспортируем,
// чтобы вызывающий код (общая сетка) мог посчитать общую высоту дерева
// сетки заранее, до рендера, и выровнять по ней высоту соседней сетки в паре.
export const COMPACT_SLOT_H = SLOT;

/** Число боёв в первом раунде сетки — база геометрии CompactBracket. */
export function bracketFirstRoundCount(
  bracket: Pick<BracketDto, "bracketSize" | "fights">,
): number {
  const firstRoundFights = bracket.fights.filter((f) => f.round === 1).length;
  return Math.max(firstRoundFights, Math.ceil(bracket.bracketSize / 2));
}
// Высота карточки боя в горизонтальной сетке. Фиксирована, чтобы Y-центры
// карточек были детерминированы и коннекторы попадали точно в них.
const CARD_H = 84;

// Вертикальный (портретный) layout: ширина слота между соседними боями
// раунда (шаг удваивается с каждым раундом) и фиксированная ширина карточки.
// Слот достаточно широкий, чтобы карточка показывала все данные
// (статус · ковёр · время). Одинаковая ширина карточек во всех раундах.
const V_SLOT = 224;
const V_CARD_W = 208;

/** Elbow connectors for the vertical layout: rounds stacked top-to-bottom. */
function VerticalElbows({
  links,
  width,
}: {
  /** Для каждого потомка: X-центры его предков и собственный X-центр. */
  links: { from: number[]; to: number }[];
  width: number;
}) {
  const midY = CONNECTOR_W / 2;

  return (
    <svg
      width={width}
      height={CONNECTOR_W}
      className="shrink-0 text-border"
      aria-hidden
    >
      {links.map((link, idx) => {
        if (link.from.length === 0) return null;
        const paths: string[] = [];
        for (const fromX of link.from) {
          paths.push(`M${fromX} 0 V${midY}`, `M${fromX} ${midY} H${link.to}`);
        }
        paths.push(`M${link.to} ${midY} V${CONNECTOR_W}`);
        return (
          <path
            key={idx}
            d={paths.join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        );
      })}
    </svg>
  );
}

/**
 * Коннекторы между двумя соседними раундами. Линии строятся по ФАКТИЧЕСКИМ
 * матчам-фидерам (parentFight1Id / parentFight2Id): каждый потомок
 * соединяется ровно со своими предками и приходит в его Y-центр. Это
 * корректно и при «нестандартной» топологии (BYE между разными ветвями),
 * где потомок не обязательно собрал двух соседей по индексу.
 */
function RoundConnectors({
  links,
  height,
}: {
  /** Для каждого потомка: Y-центры его предков и собственный Y-центр. */
  links: { from: number[]; to: number }[];
  /** Полная высота дерева. */
  height: number;
}) {
  const midX = CONNECTOR_W / 2;

  return (
    <svg
      width={CONNECTOR_W}
      height={height}
      className="shrink-0 text-border"
      aria-hidden
    >
      {links.map((link, childIdx) => {
        if (link.from.length === 0) return null;
        const paths: string[] = [];
        for (const fromY of link.from) {
          paths.push(`M0 ${fromY} H${midX}`, `M${midX} ${fromY} V${link.to}`);
        }
        paths.push(`M${midX} ${link.to} H${CONNECTOR_W}`);
        return (
          <path
            key={childIdx}
            d={paths.join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        );
      })}
    </svg>
  );
}

function statusTextClass(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "text-zinc-700 dark:text-zinc-300";
    case "IN_PROGRESS":
      return "text-sky-700 dark:text-sky-300";
    case "PAUSED":
      return "text-amber-700 dark:text-amber-300";
    case "CANCELLED":
      return "text-red-700 dark:text-red-300";
    default:
      return "text-zinc-600 dark:text-zinc-400";
  }
}

function MetaSep() {
  return (
    <span
      className="mx-0.5 h-3 w-px shrink-0 bg-zinc-300 dark:bg-zinc-600"
      aria-hidden
    />
  );
}

/**
 * Автопроход (bye): в паре есть конкретный участник и пустой слот (BYE).
 * Первая строка — имя участника и его счёт; вторая — символ «—» вместо
 * отсутствующего соперника (без счёта); внизу — только «Автоматический проход».
 * Показывается ТОЛЬКО когда автопроход фактически определён (участник известен).
 */
function ByeCard({
  fight,
  matched,
  dimmed,
}: {
  fight: BracketFight;
  matched: boolean;
  dimmed: boolean;
}) {
  return (
    <div
      data-fight-id={fight.id}
      data-fight-match={matched ? "true" : undefined}
      className={cn(
        "w-full rounded-md border border-dashed border-border bg-muted/40 p-1 transition-colors",
        // Filter dim — restore on hover so the target stays readable.
        dimmed && "opacity-45 hover:opacity-100",
        // Filter match: outline only — fill is reserved for hover.
        matched &&
          "border-amber-500 ring-2 ring-amber-400/60 dark:border-amber-400",
      )}
    >
      {/* У автопрохода нет счёта — он не играл. */}
      <ParticipantRow
        name={nameOf(fight.participant1)}
        score={null}
        isWinner={false}
      />
      <div
        className="flex h-7 items-center px-2 text-[12.5px] leading-none text-muted-foreground"
        aria-label="Автоматический проход"
      >
        —
      </div>
      <div className="mt-1 flex items-center border-t border-border/60 px-1 pt-1 text-[11px] leading-none text-muted-foreground">
        <span
          className="truncate"
          title="Соперника нет — участник проходит дальше без боя"
        >
          Автоматический проход
        </span>
      </div>
    </div>
  );
}

function FightCard({
  fight,
  isFinalRound,
  clickable,
  dimmed,
  matched,
  onOpen,
  scoreOf,
  looseMeta = false,
}: {
  fight: BracketFight;
  isFinalRound: boolean;
  clickable: boolean;
  dimmed: boolean;
  matched: boolean;
  onOpen?: () => void;
  scoreOf: (fight: BracketFight, side: 1 | 2) => number | null;
  /**
   * Раунд не завязан на строгую геометрию с абсолютным позиционированием
   * (например VerticalBracket, где высота карточки не фиксирована и
   * коннекторы не привязаны к Y-центру): строка статус/ковёр/время может
   * переноситься на вторую строку, а не обрезаться — «Запланировано»
   * длиннее «Завершён» и не всегда влезает в одну строку на узкой карточке.
   */
  looseMeta?: boolean;
}) {
  // «Автоматический проход» показываем ТОЛЬКО когда BYE фактически определён:
  // в матче есть конкретный участник. Пока участник не известен (будущий
  // матч/зависимый BYE) — карточка выглядит как обычный запланированный матч.
  const hasDeterminedBye =
    fight.isBye && Boolean(fight.participant1 || fight.participant2);
  if (hasDeterminedBye) {
    return <ByeCard fight={fight} matched={matched} dimmed={dimmed} />;
  }

  const time =
    fight.scheduledTime && fight.participant1 && fight.participant2
      ? new Date(fight.scheduledTime).toLocaleTimeString("ru-RU", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;
  const showMat = Boolean(fight.mat && fight.participant1 && fight.participant2);

  return (
    <div
      data-fight-id={fight.id}
      data-fight-match={matched ? "true" : undefined}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={clickable ? onOpen : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen?.();
              }
            }
          : undefined
      }
      className={cn(
        "w-full rounded-md border border-border bg-card p-1 transition-colors",
        (fight.isFinal || isFinalRound) &&
          !matched &&
          "border-amber-500/45 dark:border-amber-400/35",
        clickable && "cursor-pointer hover:border-ring hover:bg-muted/60",
        // Filter dim — restore on hover so the target stays readable.
        dimmed && "opacity-45 hover:opacity-100",
        // Filter match: outline only — fill is reserved for hover.
        matched &&
          "border-amber-500 ring-2 ring-amber-400/60 dark:border-amber-400",
      )}
    >
      <ParticipantRow
        name={nameOf(fight.participant1)}
        score={scoreOf(fight, 1)}
        isWinner={
          Boolean(fight.participant1) &&
          fight.winner?.id === fight.participant1?.id
        }
      />
      <ParticipantRow
        name={nameOf(fight.participant2)}
        score={scoreOf(fight, 2)}
        isWinner={
          Boolean(fight.participant2) &&
          fight.winner?.id === fight.participant2?.id
        }
      />
      {/* Ковёр и время показываем, только когда известны оба участника:
          пока пара не определилась, расписание предварительное и только
          сбивает с толку (бой может передвинуться). */}
      <div
        className={cn(
          "mt-1 flex items-center gap-1.5 border-t border-border/60 px-1 pt-1 text-[11px]",
          looseMeta ? "flex-wrap leading-tight" : "leading-none",
        )}
      >
        <span
          className={cn(
            "inline-flex min-w-0 items-center gap-1.5 font-medium",
            statusTextClass(fight.status),
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              statusDot(fight.status),
            )}
            aria-hidden
          />
          <span className={looseMeta ? undefined : "truncate"}>
            {getFightStatusLabel(fight.status)}
          </span>
        </span>
        {fight.mat && showMat ? (
          <>
            <MetaSep />
            <span
              className={cn(
                "font-medium text-foreground/80",
                looseMeta ? undefined : "truncate",
              )}
              title={fight.mat.name}
            >
              {fight.mat.name}
            </span>
          </>
        ) : null}
        {time ? (
          <>
            <MetaSep />
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {time}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Vertical (portrait) single-elim layout: rounds stacked top-to-bottom. */
export function VerticalBracket({
  bracket,
  onFightClick,
  highlightQuery = "",
  highlightMatId = null,
}: {
  bracket: Pick<BracketDto, "id" | "bracketSize" | "fights">;
  onFightClick?: (fightId: string) => void;
  highlightQuery?: string;
  highlightMatId?: string | null;
}) {
  const { fights, bracketSize } = bracket;
  const maxRound = fights.reduce((acc, f) => Math.max(acc, f.round), 0);
  const totalRounds = Math.max(maxRound, Math.ceil(Math.log2(bracketSize)));
  const query = highlightQuery.trim();
  const hasDimFilter = Boolean(query || highlightMatId);

  const fightsByRound = useMemo(() => {
    const map = new Map<number, BracketFight[]>();
    for (const fight of fights) {
      const roundFights = map.get(fight.round) ?? [];
      roundFights.push(fight);
      map.set(fight.round, roundFights);
    }
    for (const roundFights of map.values()) {
      roundFights.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [fights]);

  const firstRoundCount = Math.max(
    fightsByRound.get(1)?.length ?? 0,
    Math.ceil(bracketSize / 2),
  );
  const treeWidth = firstRoundCount * V_SLOT;

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === "number" ? raw : null;
  };

  // X-центры карточек раунда: раунд r занимает слот V_SLOT·2^(r-1).
  const centersXByRound: number[][] = Array.from(
    { length: totalRounds },
    (_, idx) => {
      const count = Math.max(
        fightsByRound.get(idx + 1)?.length ?? 0,
        Math.ceil(firstRoundCount / Math.pow(2, idx)),
      );
      const slot = V_SLOT * Math.pow(2, idx);
      return Array.from({ length: count }, (_, i) => slot * i + slot / 2);
    },
  );
  const indexById = new Map<string, number>();
  for (const list of fightsByRound.values()) {
    list.forEach((f, i) => indexById.set(f.id, i));
  }
  const linksBetweenRounds = (fromRound: number, toRound: number) => {
    const fromCenters = centersXByRound[fromRound - 1] ?? [];
    const fromList = fightsByRound.get(fromRound) ?? [];
    const toFights = fightsByRound.get(toRound) ?? [];
    const toCenters = centersXByRound[toRound - 1] ?? [];
    return toFights.map((fight, i) => {
      const parentIds = [fight.parentFight1Id, fight.parentFight2Id].filter(
        (id): id is string => Boolean(id),
      );
      const from: number[] = [];
      for (const pid of parentIds) {
        const pIdx = indexById.get(pid);
        if (pIdx !== undefined && fromList[pIdx]?.id === pid) {
          from.push(fromCenters[pIdx]);
        }
      }
      if (from.length === 0) {
        const a = fromCenters[i * 2];
        const b = fromCenters[i * 2 + 1];
        if (a !== undefined) from.push(a);
        if (b !== undefined) from.push(b);
      }
      return { from, to: toCenters[i] ?? 0 };
    });
  };

  return (
    <div className="w-full pb-3">
      <div className="flex w-fit min-w-full flex-col items-start gap-1">
        {Array.from({ length: totalRounds }, (_, i) => i + 1).map(
          (round, idx) => {
            const roundFights = fightsByRound.get(round) ?? [];
            const isFinal = round === totalRounds;
            const slot = V_SLOT * Math.pow(2, idx);

            return (
              <React.Fragment key={round}>
                {idx > 0 ? (
                  <VerticalElbows
                    links={linksBetweenRounds(round - 1, round)}
                    width={treeWidth}
                  />
                ) : null}

                <div className="px-1 pb-1" style={{ width: treeWidth }}>
                  <div
                    className={cn(
                      "mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wide",
                      "text-muted-foreground",
                    )}
                    style={{ height: HEADER_H - 10 }}
                  >
                    {isFinal ? (
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : null}
                    <span className="shrink-0">
                      {roundLabel(round, totalRounds)}
                    </span>
                    <span
                      className="h-px min-w-2 flex-1 bg-border"
                      aria-hidden
                    />
                  </div>

                  <div className="flex">
                    {roundFights.map((fight) => {
                      const clickable =
                        !!onFightClick &&
                        !!fight.participant1 &&
                        !!fight.participant2;
                      const matchesQuery = fightMatchesQuery(fight, query);
                      const matchesMat = highlightMatId
                        ? fight.mat?.id === highlightMatId
                        : false;
                      const isMatch =
                        (query ? matchesQuery : true) &&
                        (highlightMatId ? matchesMat : true);

                      return (
                        <div
                          key={fight.id}
                          className="box-border flex shrink-0 justify-center px-1 py-1"
                          style={{ width: slot }}
                        >
                          {/* Фиксированная ширина карточки во всех раундах:
                              слот растёт (×2 каждый раунд), карточка — нет. */}
                          <div style={{ width: V_CARD_W }}>
                            <FightCard
                              fight={fight}
                              isFinalRound={isFinal}
                              clickable={clickable}
                              dimmed={hasDimFilter && !isMatch}
                              matched={hasDimFilter && isMatch}
                              looseMeta
                              onOpen={() => onFightClick?.(fight.id)}
                              scoreOf={scoreOf}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          },
        )}
      </div>
    </div>
  );
}

/** Tournament-tree layout with elbow connectors. */
export function CompactBracket({
  bracket,
  onFightClick,
  highlightQuery = "",
  highlightMatId = null,
  showRoundHeaders = true,
  mirrored = false,
  minTreeHeight = 0,
}: {
  bracket: Pick<BracketDto, "id" | "bracketSize" | "fights">;
  onFightClick?: (fightId: string) => void;
  highlightQuery?: string;
  highlightMatId?: string | null;
  /** Показывать заголовки колонок-этапов (Финал, 1/2, ...). */
  showRoundHeaders?: boolean;
  /** Зеркальная вёрстка: финал слева, первом раунд справа. */
  mirrored?: boolean;
  /**
   * Минимальная высота дерева — растягивает геометрию (без изменения
   * размера карточек), чтобы финал и другие раунды соседних сеток одной
   * группы оказались на одном визуальном уровне. См. bracketFirstRoundCount.
   */
  minTreeHeight?: number;
}) {
  const { fights, bracketSize } = bracket;
  const maxRound = fights.reduce((acc, f) => Math.max(acc, f.round), 0);
  const totalRounds = Math.max(maxRound, Math.ceil(Math.log2(bracketSize)));
  const query = highlightQuery.trim();
  const hasDimFilter = Boolean(query || highlightMatId);

  const fightsByRound = useMemo(() => {
    const map = new Map<number, BracketFight[]>();
    for (const fight of fights) {
      const roundFights = map.get(fight.round) ?? [];
      roundFights.push(fight);
      map.set(fight.round, roundFights);
    }
    for (const roundFights of map.values()) {
      roundFights.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [fights]);

  // Число боёв в первом раунде — база всей геометрии.
  const firstRoundCount = Math.max(
    fightsByRound.get(1)?.length ?? 0,
    Math.ceil(bracketSize / 2),
  );
  // Полная высота дерева: слот первого раунда × число боёв первого раунда,
  // либо minTreeHeight, если сетка меньше соседней в паре — растягиваем
  // геометрию (без изменения размера карточек), чтобы финалы и другие
  // раунды двух сеток в одном ряду совпадали по высоте и стояли на одном
  // визуальном уровне.
  const treeHeight = Math.max(firstRoundCount * SLOT, minTreeHeight);
  // Высота карточки боя — фиксированная, чтобы Y-центр был детерминирован.
  const cardH = Math.min(CARD_H, SLOT);

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === "number" ? raw : null;
  };

  // Y-центры карточек раунда (1-based). Раунд r занимает слот SLOT·2^(r-1),
  // а бой i стоит по центру своего слота — ровно между двумя предками.
  // Финал (последний раунд, единственный бой) получает Y = treeHeight / 2,
  // то есть строго по центру сетки, с симметричными ветвями вверх и вниз.
  const centersByRound: number[][] = Array.from(
    { length: totalRounds },
    (_, idx) => {
      const count = Math.max(1, Math.ceil(firstRoundCount / Math.pow(2, idx)));
      const roundSlot = treeHeight / count;
      return Array.from(
        { length: count },
        (_, i) => roundSlot * i + roundSlot / 2,
      );
    },
  );

  // Порядок отрисовки колонок-этапов. В зеркальном режиме финал уходит влево,
  // а первый раунд — вправо (симметричная композиция двух сеток).
  const roundOrder = Array.from({ length: totalRounds }, (_, i) => i + 1);
  const orderedRounds = mirrored ? [...roundOrder].reverse() : roundOrder;
  // При скрытых заголовках коннекторы не сдвигаются вниз на высоту шапки.
  const connectorOffset = showRoundHeaders ? HEADER_H : 0;

  // Индекс боя внутри своего раунда (по position) — чтобы найти Y-центр
  // предка по его id.
  const indexById = new Map<string, number>();
  for (const list of fightsByRound.values()) {
    list.forEach((f, i) => indexById.set(f.id, i));
  }

  // Связи между двумя раундами по ФАКТИЧЕСКИМ фидерам: каждый потомок
  // соединяется ровно со своими parentFight1Id / parentFight2Id.
  const linksBetweenRounds = (fromRound: number, toRound: number) => {
    const fromCenters = centersByRound[fromRound - 1] ?? [];
    const toCenters = centersByRound[toRound - 1] ?? [];
    const toFights = fightsByRound.get(toRound) ?? [];
    const fromList = fightsByRound.get(fromRound) ?? [];
    return toFights.map((fight, i) => {
      const parentIds = [fight.parentFight1Id, fight.parentFight2Id].filter(
        (id): id is string => Boolean(id),
      );
      const from: number[] = [];
      for (const pid of parentIds) {
        const idx = indexById.get(pid);
        if (idx !== undefined && fromList[idx]?.id === pid) {
          from.push(fromCenters[idx]);
        }
      }
      // Обратная совместимость: если связей нет (старые данные) — берём
      // соседние бои по индексу, как раньше.
      if (from.length === 0) {
        const a = fromCenters[i * 2];
        const b = fromCenters[i * 2 + 1];
        if (a !== undefined) from.push(a);
        if (b !== undefined) from.push(b);
      }
      return { from, to: toCenters[i] ?? 0 };
    });
  };

  return (
    <div className="w-max pb-3">
      <div className="flex items-start">
        {orderedRounds.map((round, displayIdx) => {
          const roundIdx = round - 1;
          const roundFights = fightsByRound.get(round) ?? [];
          const isFinal = round === totalRounds;
          const centers = centersByRound[roundIdx];
          // Соседняя (в порядке отрисовки) колонка — источник связи.
          const neighborRound = orderedRounds[displayIdx - 1];
          // Связи всегда строятся от меньшего раунда к большему
          // (фидер → потомок), а зеркалирование поворачивает svg вокруг
          // вертикальной оси — поэтому направление линий верное.
          const links =
            displayIdx > 0
              ? linksBetweenRounds(
                  Math.min(neighborRound, round),
                  Math.max(neighborRound, round),
                )
              : [];

          return (
            <React.Fragment key={round}>
              {/* Колонка коннекторов: абсолютное полотно по фактическим
                    Y-центрам, точно от пары матчей к их потомку. */}
              {displayIdx > 0 ? (
                <div
                  className="relative shrink-0"
                  style={{
                    width: ROUND_GAP,
                    height: treeHeight,
                    marginTop: connectorOffset,
                    transform: mirrored ? "scaleX(-1)" : undefined,
                  }}
                  aria-hidden
                >
                  <RoundConnectors links={links} height={treeHeight} />
                </div>
              ) : null}

              {/* Колонка раунда: ФИКСИРОВАННАЯ ширина, не сжимается. */}
              <div className="shrink-0" style={{ width: ROUND_COL_W }}>
                {showRoundHeaders ? (
                  <div
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wide",
                      "bg-muted/60 text-muted-foreground",
                    )}
                    style={{ height: HEADER_H - 8, marginBottom: 12 }}
                  >
                    {isFinal ? (
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : null}
                    <span className="shrink-0">
                      {roundLabel(round, totalRounds)}
                    </span>
                    <span
                      className="h-px min-w-2 flex-1 bg-border"
                      aria-hidden
                    />
                  </div>
                ) : null}

                {/* Полотно раунда: карточки позиционируются абсолютно по
                      своим Y-центрам — вертикальное выравнивание раундов
                      держится единой геометрией. */}
                <div className="relative" style={{ height: treeHeight }}>
                  {roundFights.map((fight, i) => {
                    const centerY = centers[i] ?? centers[centers.length - 1];
                    const clickable =
                      !!onFightClick &&
                      !!fight.participant1 &&
                      !!fight.participant2;
                    const matchesQuery = fightMatchesQuery(fight, query);
                    const matchesMat = highlightMatId
                      ? fight.mat?.id === highlightMatId
                      : false;
                    const isMatch =
                      (query ? matchesQuery : true) &&
                      (highlightMatId ? matchesMat : true);

                    return (
                      <div
                        key={fight.id}
                        className="absolute left-0 flex w-full items-center"
                        style={{ top: centerY - cardH / 2, height: cardH }}
                      >
                        <FightCard
                          fight={fight}
                          isFinalRound={isFinal}
                          clickable={clickable}
                          dimmed={hasDimFilter && !isMatch}
                          matched={hasDimFilter && isMatch}
                          onOpen={() => onFightClick?.(fight.id)}
                          scoreOf={scoreOf}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function BracketVisualization({
  bracket,
  onFightClick,
  highlightQuery,
  highlightMatId,
  mobile = false,
  vertical = false,
  showRoundHeaders = true,
  mirrored = false,
  minTreeHeight,
}: BracketVisualizationProps) {
  if (vertical) {
    return (
      <VerticalBracket
        bracket={bracket}
        onFightClick={onFightClick}
        highlightQuery={highlightQuery}
        highlightMatId={highlightMatId}
      />
    );
  }
  if (mobile) {
    return <MobileBracket bracket={bracket} onFightClick={onFightClick} />;
  }
  return (
    <CompactBracket
      bracket={bracket}
      onFightClick={onFightClick}
      highlightQuery={highlightQuery}
      highlightMatId={highlightMatId}
      showRoundHeaders={showRoundHeaders}
      mirrored={mirrored}
      minTreeHeight={minTreeHeight}
    />
  );
}
