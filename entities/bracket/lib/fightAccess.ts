/**
 * Кто смотрит на бой.
 *
 * Эти данные приходят из доступа судьи к событию (`useJudgeEventAccess`):
 * админ видит и может всё, судья — только свои события и свои ковры.
 */
export type FightAccessActor = {
  /** Администратор платформы: политика его не ограничивает. */
  isAdmin: boolean;
  /** Судья без прав администратора — ограничения касаются только его. */
  isJudgeOnly: boolean;
  /** Судья назначен на событие: иначе его экраны закрыты целиком. */
  assignedToEvent: boolean;
  /** id пользователя, от имени которого смотрим. */
  userId: string | null | undefined;
  /** Ковры, на которые назначен судья. */
  myMatIds: ReadonlySet<string>;
};

/**
 * Бой, на который смотрим. Достаточно тех полей, что нужны правилу, поэтому и
 * `FightDto`, и урезанные представления с досок подходят без приведения типов.
 */
export type FightAccessTarget =
  | {
      mat?: { id: string } | null;
      /** В бою лежит запись судьи: `id` — она сама, `userId` — её пользователь. */
      judge?: { id?: string | null; userId?: string | null } | null;
      status?: string | null;
    }
  | null
  | undefined;

/**
 * Бой ведёт именно этот пользователь.
 *
 * Сверяемся с `userId`: в бою лежит запись судьи, а `userId` — её пользователь,
 * и это разные сущности. Сравнение с записью (`id`) раньше просто не совпадало
 * никогда, из-за чего судью боя признавали своим только через его ковёр: судья
 * боя на чужом ковре получал «бой ведёт другой судья», а идущий бой нельзя было
 * закрыть даже тому, кто его начал. `id` оставлен запасным вариантом для
 * полезной нагрузки без `userId` — ложного совпадения он дать не может.
 */
export function ownsFight(
  actor: FightAccessActor,
  fight: FightAccessTarget,
): boolean {
  const judge = fight?.judge;
  if (!actor.userId || !judge) return false;
  return judge.userId === actor.userId || judge.id === actor.userId;
}

/**
 * Виден ли бой этому пользователю: админу — любой, судье — свой бой или бой на
 * своём ковре, остальным — никакой.
 */
export function canAccessFight(
  actor: FightAccessActor,
  fight: FightAccessTarget,
): boolean {
  if (actor.isAdmin) return true;
  if (!actor.isJudgeOnly || !actor.assignedToEvent || !fight) return false;
  if (ownsFight(actor, fight)) return true;
  return Boolean(fight.mat?.id && actor.myMatIds.has(fight.mat.id));
}

/**
 * Может ли пользователь вести бой — та же политика, что в `FightAccessPolicy`
 * на бэкенде:
 *
 * - админ — всегда;
 * - судья боя — в любом состоянии, включая идущий поединок;
 * - судья ковра — пока бой не идёт: не начатый он может начать вместо не
 *   вышедшего судьи, бой на паузе — забрать на себя и продолжить;
 * - идущий бой закрыт для всех, кроме своего судьи: смена рук посреди раунда
 *   ломает историю счёта.
 */
export function canOperateFight(
  actor: FightAccessActor,
  fight: FightAccessTarget,
): boolean {
  if (actor.isAdmin) return true;
  if (!canAccessFight(actor, fight)) return false;
  if (ownsFight(actor, fight)) return true;
  return fight?.status !== "IN_PROGRESS";
}
