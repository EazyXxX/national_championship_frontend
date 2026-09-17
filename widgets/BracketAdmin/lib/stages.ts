import type { BracketDto, FightDto, MatDto, JudgeDto } from "@/entities/bracket";
import type { EventDto } from "@/entities/event";

export type StageId =
  | "management"
  | "weighing"
  | "mats"
  | "brackets"
  | "fights"
  | "finish";

export type StageState = "done" | "available" | "blocked" | "locked";

export type StageInfo = {
  id: StageId;
  number: number;
  title: string;
  description: string;
  href: string;
  state: StageState;
  /** Human-readable requirement lines that are not satisfied yet. */
  missing: string[];
  /** Button label for the contextual CTA inside the card. */
  ctaLabel: string;
  /** When true, this stage can run in parallel with `parallelWith`. */
  parallel?: boolean;
  parallelWith?: StageId;
  /** Marks this stage as the current focus of the workflow. */
  isCurrent?: boolean;
};

export type AdminStageInput = {
  event: EventDto | null;
  mats: MatDto[];
  eventJudges: JudgeDto[];
  registrations: number;
  weighed: number;
  /**
   * Регистраций на событие ещё без записи взвешивания. 0 = все заявленные
   * взвешены. Спортсмены, добавленные «с места», в это число не входят.
   * Если не передано, оценивается как registrations - weighed.
   */
  pendingWeigh?: number;
  brackets: BracketDto[];
  fights: FightDto[];
  /** Emergency manual confirmation by the weigh-in supervisor. */
  weighingConfirmed?: boolean;
};

export function hasJudgeOnAnyMat(mats: MatDto[]): boolean {
  return mats.some((mat) => (mat.judges ?? []).length > 0);
}

export type BracketCheckItem = {
  label: string;
  done: boolean;
};

/**
 * Взвешены ли все заявленные (зарегистрированные на событие) спортсмены.
 * Спортсмены, добавленные «с места», не «дозаполняют» счётчик за неявившихся,
 * но если заявок нет вовсе (все пришли сразу на взвешивание), этап считается
 * пройденным: иначе подтвердить взвешивание и сформировать сетки нельзя никогда.
 */
export function isWeighingComplete(input: {
  registrations: number;
  pendingWeigh?: number;
  weighed: number;
}): boolean {
  const pendingWeigh =
    input.pendingWeigh ?? Math.max(0, input.registrations - input.weighed);
  return pendingWeigh === 0 && (input.registrations > 0 || input.weighed > 0);
}

/** Visual checklist for the brackets page: both completed and remaining steps. */
  export function bracketCheckItems(input: AdminStageInput): BracketCheckItem[] {
    const allWeighed = isWeighingComplete(input);
    return [
      {
        label: "Добавьте ковры в разделе «Управление».",
        done: input.mats.length > 0,
      },
      {
        label: "Назначьте судей на ковры в разделе «Судьи».",
        done: hasJudgeOnAnyMat(input.mats),
      },
      {
        label:
          input.weighingConfirmed && input.weighed === 0
            ? "Взвешивание подтверждено вручную."
            : input.registrations === 0
              ? "Добавьте спортсменов на взвешивании или подтвердите взвешивание вручную."
              : "Завершите взвешивание спортсменов.",
        done: allWeighed || Boolean(input.weighingConfirmed),
      },
    ];
  }

export function allFightsCompleted(fights: FightDto[]): boolean {
  return fights.length > 0 && fights.every((fight) => fight.status === "COMPLETED");
}

export function countCompletedFights(fights: FightDto[]): number {
  return fights.filter((fight) => fight.status === "COMPLETED").length;
}

/** Brackets can be generated only after mats + judges on a mat + weigh-ins. */
export function bracketPreconditions(input: AdminStageInput): string[] {
  return bracketCheckItems(input)
    .filter((item) => !item.done)
    .map((item) => `Сначала ${item.label.charAt(0).toLowerCase()}${item.label.slice(1)}`);
}

export const WEIGHING_CONFIRM_KEY = (eventId: string) =>
  `weighing_confirmed_${eventId}`;

export function buildStages(input: AdminStageInput): StageInfo[] {
  const eventId = input.event?.id ?? "";
  const missingForBrackets = bracketPreconditions(input);
  const bracketsReady = input.brackets.length > 0;
  const competitionStarted = Boolean(input.event?.startedAt);

  const totalFights = input.fights.length;
  const completedFights = countCompletedFights(input.fights);

  const isCancelled = Boolean(input.event?.cancelledAt);
  const isFinished = Boolean(input.event?.isOver || input.event?.archivedAt);

  const judgesOnMats = hasJudgeOnAnyMat(input.mats);
  const managementDone =
    input.mats.length > 0 && input.eventJudges.length > 0;

  const weighingStageDone =
    isWeighingComplete(input) || Boolean(input.weighingConfirmed);

  const allFightsDone = totalFights > 0 && allFightsCompleted(input.fights);

  /**
   * state decision:
   *  - cancelled → "locked"
   *  - done      → "done"
   *  - missing   → "blocked" (orange: action required)
   *  - otherwise → "available" (blue: ready to act)
   */
  const state = (
    done: boolean,
    blocked: boolean,
    cancelled = false,
  ): StageState => {
    if (cancelled) return "locked";
    if (done) return "done";
    if (blocked) return "blocked";
    return "available";
  };

  const stages: StageInfo[] = [
    {
      id: "management",
      number: 1,
      title: "Управление",
      description:
        "Настройка основных параметров соревнования, добавление ковров и судей. Эти данные используются для организации и проведения боёв.",
      href: `/admin/${eventId}/management`,
      state: state(managementDone, false, isCancelled),
      missing: [
        ...(input.mats.length === 0
          ? ["Сначала добавьте хотя бы один ковёр."]
          : []),
        ...(input.eventJudges.length === 0
          ? ["Сначала назначьте хотя бы одного судью на соревнование."]
          : []),
      ],
      ctaLabel: "Открыть настройки",
      parallel: true,
      parallelWith: "weighing",
    },
    {
      id: "weighing",
      number: 2,
      title: "Взвешивание",
      description:
        "Проверка документов и данных спортсменов, а также фиксация результатов взвешивания. По результатам определяется весовая категория спортсмена.",
      href: `/admin/${eventId}/weighing`,
      state: state(weighingStageDone, false, isCancelled),
      missing: input.weighingConfirmed
        ? !isWeighingComplete(input)
          ? [
              `Взвешивание подтверждено вручную.\nВ сетки попадут ${input.weighed} из ${input.registrations} зарегистрированных участников.`,
            ]
          : []
        : input.registrations === 0
          ? [
              "Нет зарегистрированных участников — добавьте спортсменов на взвешивании или подтвердите взвешивание вручную.",
            ]
            : input.weighed === 0
              ? ["Взвешивание не проводилось."]
              : !isWeighingComplete(input)
                ? [
                    `Взвешивание не завершено: ${
                      input.registrations -
                      (input.pendingWeigh ?? Math.max(0, input.registrations - input.weighed))
                    } из ${input.registrations} спортсменов.`,
                  ]
                : [],
      ctaLabel: "К взвешиванию",
      parallel: true,
      parallelWith: "management",
    },
    {
      id: "mats",
      number: 3,
      title: "Судьи",
      description:
        "Назначение судей на ковры для проведения боёв. Распределение можно изменять в процессе соревнования.",
      href: `/admin/${eventId}/mats`,
      state: state(
        judgesOnMats,
        input.mats.length === 0 || input.eventJudges.length === 0,
        isCancelled,
      ),
      missing:
        input.mats.length === 0
          ? ["Сначала добавьте ковры в разделе «Управление»."]
          : input.eventJudges.length === 0
            ? ["Сначала добавьте судей в разделе «Управление»."]
            : !judgesOnMats
              ? ["Назначьте хотя бы одного судью на ковёр."]
              : [],
      ctaLabel: "Назначить судей",
    },
    {
      id: "brackets",
      number: 4,
      title: "Сетки",
      description:
        "Формирование сеток на основе взвешивания и характеристик спортсменов. Распределение по сеткам выполняется автоматически.",
      href: `/admin/${eventId}/brackets`,
      state: state(bracketsReady, missingForBrackets.length > 0, isCancelled),
      missing: missingForBrackets,
      ctaLabel: bracketsReady ? "Просмотреть сетки" : "Сформировать сетки",
    },
    {
      id: "fights",
      number: 5,
      title: "Бои",
      description:
        "Проведение боёв по сформированным турнирным сеткам. Бои проходят на странице «Ковры» и могут идти одновременно на нескольких коврах.",
      href: `/admin/${eventId}/mats`,
      state: state(allFightsDone, !bracketsReady, isCancelled),
      missing: !bracketsReady
        ? ["Сначала сформируйте турнирные сетки."]
        : [],
      ctaLabel:
        bracketsReady && !competitionStarted
          ? "Начать соревнование"
          : "К коврам",
    },
    {
      id: "finish",
      number: 6,
      title: "Завершение",
      description:
        "Завершение соревнования после окончания всех боёв и фиксация итоговых результатов. После завершения внесение изменений недоступно.",
      href: `/admin/${eventId}`,
      state: state(
        isFinished,
        !isFinished && (!bracketsReady || !competitionStarted || !allFightsDone),
        isCancelled,
      ),
      missing: isFinished
        ? []
        : !bracketsReady
          ? ["Сначала сформируйте турнирные сетки."]
          : !competitionStarted
            ? ["Сначала начните соревнование."]
            : !allFightsDone
              ? [`Завершены бои: ${completedFights} из ${totalFights}.`]
              : [],
      ctaLabel: isFinished ? "Соревнование завершено" : "Завершить соревнование",
    },
  ];

  // Mark the current focus stage: first available/blocked. Stages that can run
  // in parallel (management + weighing) share the highlight.
  const currentIndex = stages.findIndex(
    (s) => s.state === "available" || s.state === "blocked",
  );
  if (currentIndex >= 0 && !isCancelled && !isFinished) {
    const current = stages[currentIndex];
    stages.forEach((s, i) => {
      const isCurrentStage = s.id === current.id;
      const isParallelPeer =
        ((s.parallelWith != null && s.parallelWith === current.id) ||
          (current.parallelWith != null && current.parallelWith === s.id)) &&
        (s.state === "available" || s.state === "blocked");
      if (isCurrentStage || isParallelPeer) {
        stages[i] = { ...stages[i], isCurrent: true };
      }
    });
  }

  return stages;
}
