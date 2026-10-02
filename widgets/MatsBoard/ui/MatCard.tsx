"use client";

import { useState } from "react";
import { type FightDto } from "@/entities/bracket";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { thinScroll } from "@/shared/ui/thin-scroll";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/utils";
import { ChevronDown, Users } from "lucide-react";
import {
  fighterCompact,
  isFinishedFight,
  judgeCompactName,
  matchupTitle,
  type MatView,
} from "../model/mat-fights";
import {
  isByeFight,
  // Судимый бой в списке «Дальше» — то же правило, что и для очереди судьи.
  isJudgeableFight as isActionableFight,
  isLiveFight,
  selectCurrentFightOnMat,
} from "@/entities/bracket";

const ACTION_BTN = "h-10 w-[5rem] shrink-0 px-2 text-xs font-medium";

function MatJudges({
  judges,
  expanded,
  onToggle,
}: {
  judges: MatView["judges"];
  expanded: boolean;
  onToggle: () => void;
}) {
  const isTablet = useMediaQuery("(min-width: 768px)");
  const collapsedCount = isTablet ? 4 : 3;
  const list = judges ?? [];
  const count = list.length;
  const canCollapse = count > collapsedCount;

  const entries = list.map((assignment) => ({
    id: assignment.judge.id,
    name: judgeCompactName(assignment),
  }));

  const showAll = !canCollapse || expanded;
  const visible = showAll ? entries : entries.slice(0, collapsedCount);
  const hiddenCount = showAll ? 0 : count - visible.length;

  return (
    <div className="min-w-0 h-[4.5rem] flex flex-col">
      <div className="flex min-h-4 items-center gap-1 shrink-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Судьи
        </p>
        {canCollapse ? (
          <button
            type="button"
            className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            aria-expanded={expanded}
            onClick={onToggle}
          >
            <span>· {count}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 opacity-70 transition-transform",
                expanded && "rotate-180",
              )}
            />
          </button>
        ) : null}
      </div>

      <div className="mt-0.5 flex-1 min-h-0 overflow-hidden">
        {count === 0 ? (
          <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
            не назначены
          </span>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className={thinScroll(
                  "cursor-default text-sm font-medium leading-relaxed text-foreground",
                )}
              >
                {visible.map((entry, index) => (
                  <span key={entry.id}>
                    {entry.name}
                    {index < visible.length - 1 || hiddenCount > 0 ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        ·{" "}
                      </span>
                    ) : null}
                  </span>
                ))}
                {hiddenCount > 0 ? (
                  <button
                    type="button"
                    className="font-semibold text-muted-foreground hover:text-foreground"
                    aria-expanded={false}
                    onClick={onToggle}
                  >
                    +{hiddenCount}
                  </button>
                ) : null}
              </div>
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              align="start"
              sideOffset={6}
              className="max-w-sm border px-3 py-2 text-left shadow-lg"
            >
              <p className="text-xs font-medium leading-relaxed">
                {entries.map((entry, index) => (
                  <span key={entry.id}>
                    {entry.name}
                    {index < entries.length - 1 ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        ·{" "}
                      </span>
                    ) : null}
                  </span>
                ))}
              </p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function MatchupLine({ fight }: { fight: FightDto }) {
  const bye = isByeFight(fight);
  const winnerId = fight.winner?.id;
  const completed = fight.status === "COMPLETED";

  const nameClass = (participant: FightDto["participant1"]) =>
    cn(
      // Каждый боец — на своей строке: как в карточках боёв. «А vs Б» в одну
      // строку на узких карточках обрезало вторую фамилию в середину.
      "block min-w-0 truncate text-sm font-medium text-foreground",
      completed &&
        (winnerId === participant?.id
          ? "font-semibold text-emerald-600 dark:text-emerald-400"
          : winnerId
            ? "text-muted-foreground"
            : undefined),
    );

  if (bye) {
    const winner = fight.participant1 ?? fight.participant2;
    return (
      <span
        className="block min-w-0 truncate text-sm"
        title={matchupTitle(fight)}
      >
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          {winner ? fighterCompact(winner) : "—"}
        </span>
        <span className="ml-1 text-sm text-muted-foreground">автопроход</span>
      </span>
    );
  }

  return (
    <span className="block min-w-0" title={matchupTitle(fight)}>
      <span className={nameClass(fight.participant1)}>
        {fighterCompact(fight.participant1)}
      </span>
      <span className={nameClass(fight.participant2)}>
        {fighterCompact(fight.participant2)}
      </span>
    </span>
  );
}

function CompactScore({ fight }: { fight: FightDto }) {
  return (
    <span className="inline-flex w-11 shrink-0 items-center justify-center gap-0.5 text-sm font-semibold tabular-nums text-foreground">
      {fight.participant1Score ?? 0}
      <span className="text-muted-foreground">:</span>
      {fight.participant2Score ?? 0}
    </span>
  );
}

function FightRow({
  fight,
  onOpen,
  mode,
  locked,
}: {
  fight: FightDto;
  onOpen: (id: string) => void;
  mode: "upcoming" | "finished";
  locked?: boolean;
}) {
  const bye = isByeFight(fight);

  // Счёт и кнопка живут в сетке: имена — широкая колонка слева, счёт —
  // узкая колонка сразу правее имён, кнопка — справа.
  const showScore = mode === "finished" && !bye;

  return (
    <div
      className={cn(
        // Две строки бойцов + счёт одной парой в узкой колонке:
        // выравнивание по центру, т.к. у MatchupLine теперь два этажа.
        "grid items-center gap-x-3 gap-y-2 px-2.5 py-2",
        showScore
          ? "grid-cols-[minmax(0,1fr)_2.75rem_auto]"
          : "grid-cols-[minmax(0,1fr)_auto]",
        locked && mode === "upcoming" && "opacity-80",
      )}
    >
      <MatchupLine fight={fight} />
      {showScore ? <CompactScore fight={fight} /> : null}
      {!bye && mode === "finished" ? (
        <Button
          type="button"
          // Рамка и у «Просмотр»: в списке завершённых боёв это единственное
          // действие строки, призрачная кнопка читалась как подпись.
          variant="outline"
          size="sm"
          className={cn(ACTION_BTN, "text-muted-foreground")}
          title={matchupTitle(fight)}
          onClick={() => onOpen(fight.id)}
        >
          Просмотр
        </Button>
      ) : null}
      {!bye && mode === "upcoming" && locked ? (
        <span
          className="inline-flex h-10 w-[5rem] shrink-0 items-center justify-center text-sm font-medium text-muted-foreground"
          title="Сначала завершите текущий бой на ковре"
        >
          Ожидает
        </span>
      ) : null}
      {!bye && mode === "upcoming" && !locked ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={ACTION_BTN}
          title={matchupTitle(fight)}
          onClick={() => onOpen(fight.id)}
        >
          Открыть
        </Button>
      ) : null}
    </div>
  );
}

function CollapsibleList({
  label,
  count,
  defaultOpen = false,
  hint,
  children,
}: {
  label: string;
  count: number;
  defaultOpen?: boolean;
  hint?: string | null;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span>
          {label} · {count}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <div className="space-y-1.5">
          {hint ? (
            <p className="text-sm leading-snug text-muted-foreground">{hint}</p>
          ) : null}
          <div className="overflow-hidden rounded-md border divide-y">
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MatStatus({ status }: { status: "IN_PROGRESS" | "PAUSED" | null }) {
  if (status === "PAUSED") {
    return (
      <span className="inline-flex h-5 shrink-0 items-center gap-1.5 text-sm font-medium text-amber-700/80 dark:text-amber-200/75">
        <span className="h-2 w-2 rounded-full bg-amber-500" />
        Пауза
      </span>
    );
  }

  if (status === "IN_PROGRESS") {
    return (
      <span className="inline-flex h-5 shrink-0 items-center gap-1.5 text-sm font-medium text-sky-700/80 dark:text-sky-200/75">
        <span className="h-2 w-2 animate-pulse rounded-full bg-sky-500" />
        Идёт
      </span>
    );
  }

  return (
    <span className="inline-flex h-5 shrink-0 items-center gap-1.5 text-sm font-medium text-emerald-700/80 dark:text-emerald-200/75">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      Свободен
    </span>
  );
}

export function MatCard({
  mat,
  canManage,
  canOperateFight,
  onAssignJudges,
  onOpenFight,
  judgesExpanded,
  onToggleJudgesExpanded,
}: {
  mat: MatView;
  canManage: boolean;
  /** Право вести конкретный бой — см. `canOperateFight` в fightAccess. */
  canOperateFight: (fight: FightDto | null | undefined) => boolean;
  onAssignJudges: (matId: string) => void;
  onOpenFight: (fightId: string) => void;
  judgesExpanded: boolean;
  onToggleJudgesExpanded: () => void;
}) {
  const liveFight = mat.fights.find(isLiveFight);
  // Кнопка «Судить» открывает бой по общему правилу очереди судьи — тому же,
  // что выбирает тап по событию, когда доходит до этого ковра.
  const nextFight = selectCurrentFightOnMat(mat.fights);
  const isLiveNext = Boolean(liveFight);
  const isPaused = liveFight?.status === "PAUSED";
  const isInProgress = liveFight?.status === "IN_PROGRESS";
  const restFights = nextFight
    ? mat.fights.filter((fight) => fight.id !== nextFight.id)
    : mat.fights;
  const upcomingFights = restFights.filter(isActionableFight);
  // Только реально закончившиеся бои. Не `!isActionableFight`: SCHEDULED-бой,
  // ждущий победителя предыдущего круга, ещё ничего не сыграл — раньше он
  // проваливался сюда и рендерился как «TBD vs TBD 0:0» с кнопкой «Просмотр».
  // Полная структура с ждущими боями — на вкладке «Сетки».
  const finishedFights = restFights.filter(isFinishedFight);
  const liveStatus = isPaused
    ? ("PAUSED" as const)
    : isInProgress
      ? ("IN_PROGRESS" as const)
      : null;
  const queueHint = isLiveNext
    ? "Нельзя начать, пока не завершён текущий бой."
    : null;
  // Бой ведёт другой судья: «Судить» тут только обещало бы 403, поэтому вместо
  // кнопки — короткая подпись. Имя не дублируем: состав судей ковра уже показан
  // в шапке карточки, а здесь важно лишь объяснить, почему вести бой нельзя.
  const nextFightIsForeign = Boolean(nextFight) && !canOperateFight(nextFight);

  return (
    <Card className="flex h-full flex-col gap-0 py-0">
      <div className="min-h-[4rem] space-y-2 border-b px-3 py-2.5">
        {/* flex-wrap: в двух колонках на планшете карточка бывает узкой —
            кнопка переносится под название, а не расплющивает его. */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h2
            className="min-w-0 truncate text-lg font-bold tracking-tight text-foreground"
            title={mat.name}
          >
            {mat.name}
          </h2>

          {canManage ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 shrink-0 gap-1.5 px-2.5 text-xs"
              onClick={() => onAssignJudges(mat.id)}
            >
              <Users className="h-3.5 w-3.5" />
              Назначить судей
            </Button>
          ) : null}
        </div>

        <MatJudges
          judges={mat.judges}
          expanded={judgesExpanded}
          onToggle={onToggleJudgesExpanded}
        />
      </div>

      <CardContent className="flex flex-1 flex-col items-stretch px-3 py-2.5">
        {mat.fights.length === 0 ? (
          <p className="py-1 text-sm text-muted-foreground">Нет боёв</p>
        ) : (
          <>
            <div className="min-h-[3.5rem]">
              {nextFight ? (
                <div
                  className={cn(
                    // На планшете карточка сужается до ~340px (2 колонки),
                    // на всю ширину — только на телефоне: меру строки пары
                    // ограничиваем, чтобы статус/пара/кнопка не разъезжались.
                    "flex items-start gap-2 rounded-md border-l-[3px] bg-muted/20 py-2 pl-2.5 pr-1.5 max-md:max-w-full",
                    isInProgress && "border-l-sky-500 bg-sky-500/5",
                    isPaused && "border-l-amber-500 bg-amber-500/5",
                    !isLiveNext && "border-l-border",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    {isLiveNext ? (
                      <MatStatus status={liveStatus} />
                    ) : nextFight?.isFinal ? (
                      <span className="inline-flex h-5 items-center text-sm font-semibold text-amber-600 dark:text-amber-400">
                        Финал
                      </span>
                    ) : (
                      <span className="inline-flex h-5 items-center text-sm font-semibold text-foreground/70">
                        Следующий
                      </span>
                    )}
                    <div className="mt-1">
                      <MatchupLine fight={nextFight} />
                    </div>
                  </div>
                  {nextFightIsForeign ? (
                    <p className="mt-0.5 w-[5rem] shrink-0 text-xs leading-4 text-muted-foreground">
                      Бой ведёт другой судья
                    </p>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className={cn(
                        ACTION_BTN,
                        "mt-0.5 border-transparent bg-red-600 text-white shadow-sm hover:bg-red-500 dark:bg-red-500 dark:hover:bg-red-400",
                      )}
                      onClick={() => onOpenFight(nextFight.id)}
                    >
                      Судить
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex items-start rounded-md py-2 pl-2.5">
                  <MatStatus status={null} />
                </div>
              )}
            </div>

            {upcomingFights.length > 0 || finishedFights.length > 0 ? (
              <div className="mt-2 space-y-2 border-t pt-2">
                {upcomingFights.length > 0 ? (
                  <CollapsibleList
                    label="Очередь"
                    count={upcomingFights.length}
                    hint={queueHint}
                  >
                    {upcomingFights.map((fight) => (
                      <FightRow
                        key={fight.id}
                        fight={fight}
                        onOpen={onOpenFight}
                        mode="upcoming"
                        locked={isLiveNext}
                      />
                    ))}
                  </CollapsibleList>
                ) : null}

                {finishedFights.length > 0 ? (
                  <CollapsibleList
                    label="Завершённые"
                    count={finishedFights.length}
                  >
                    {finishedFights.map((fight) => (
                      <FightRow
                        key={fight.id}
                        fight={fight}
                        onOpen={onOpenFight}
                        mode="finished"
                      />
                    ))}
                  </CollapsibleList>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
