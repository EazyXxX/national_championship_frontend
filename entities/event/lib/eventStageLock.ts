import type { EventDto } from "../model/types";

/**
 * Единая политика блокировок на фронте — зеркало бэкенда
 * (`src/common/eventLock.ts` в nc_nest_backend).
 *
 * Доски не считают блокировки каждая по-своему: они берут готовые флаги отсюда
 * и добавляют только свою формулировку причины. Так наборы запретов совпадают
 * между экранами и с тем, что отвечает API.
 */
export type EventStageSource = Partial<
  Pick<
    EventDto,
    | "isOver"
    | "startedAt"
    | "cancelledAt"
    | "archivedAt"
    | "hasBrackets"
    | "weighingConfirmed"
  >
>;

export type EventStageLock = {
  /** Соревнование завершено. */
  isOver: boolean;
  /** Соревнование начато. */
  started: boolean;
  /** Соревнование отменено. */
  cancelled: boolean;
  /** Соревнование в архиве. */
  archived: boolean;
  /** Уже есть турнирные сетки. */
  hasBrackets: boolean;
  /** Взвешивание подтверждено вручную. */
  weighingConfirmed: boolean;

  /** Настройки и взвешивание: закрываются, как только появились сетки. */
  setupLocked: boolean;
  /** Состав участников и оплата: закрываются со стартом. */
  paymentsLocked: boolean;
  /** Генерация сеток: закрывается со стартом. */
  bracketsLocked: boolean;
  /** Ведение боёв (старт, счёт, паузы, решения): доступно только после старта. */
  fightOpsLocked: boolean;
  /** Результаты боёв и состав судей на коврах: закрываются завершением. */
  resultsLocked: boolean;
};

export function eventStageLock(
  event: EventStageSource | null | undefined,
): EventStageLock {
  const isOver = Boolean(event?.isOver);
  const started = Boolean(event?.startedAt);
  const cancelled = Boolean(event?.cancelledAt);
  const archived = Boolean(event?.archivedAt);
  const hasBrackets = Boolean(event?.hasBrackets);
  const weighingConfirmed = Boolean(event?.weighingConfirmed);

  // Отмена и архив старше остальных состояний: событие больше не проводится.
  const closed = cancelled || archived;

  return {
    isOver,
    started,
    cancelled,
    archived,
    hasBrackets,
    weighingConfirmed,
    setupLocked: closed || isOver || started || hasBrackets,
    paymentsLocked: closed || isOver || started,
    bracketsLocked: closed || isOver || started,
    // Ведение боя начинается вместе с соревнованием: до старта пульт может
    // показывать расписание и подготовку, но не вести бой. Подготовка боя
    // (назначение ковра/судьи) нужна ещё до старта и на этом флаге не висит.
    fightOpsLocked: closed || isOver || !started,
    resultsLocked: closed || isOver,
  };
}

/**
 * Как называть стадию, на которой правки закрыты. Порядок важнее формулировок:
 * отмена и архив перекрывают завершение, завершение — старт, старт — сетки.
 * Одна причина на все баннеры, чтобы тексты не расходились между экранами.
 */
export function eventLockHeadline(lock: EventStageLock): string {
  if (lock.cancelled) return "Соревнование отменено";
  if (lock.archived) return "Соревнование в архиве";
  if (lock.isOver) return "Соревнование завершено";
  if (lock.started) return "Соревнование уже начато";
  return "Сетки уже сформированы";
}
