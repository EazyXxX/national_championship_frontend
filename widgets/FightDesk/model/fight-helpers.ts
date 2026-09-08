const INJURY_REASON = 'Травма';
const DQ_REASON = 'Дисквалификация';

/** Типовые основания решения судьи при равенстве баллов.
 * По правилам панкратиона при ничьей сначала овертайм / последний балл;
 * если победитель всё же решается судьями — фиксируют критерий оценки
 * (активность, техника, контроль; «впечатление судей» — формулировка из правил).
 */
export const JUDGE_DECISION_REASON_PRESETS = [
  'Активность',
  'Техника',
  'Контроль боя',
  'Агрессия',
  'Впечатление судей',
] as const;

export const JUDGE_DECISION_REASON_OTHER = 'other';

export function isInjuryOutcome(reason: string | null | undefined) {
  return reason === INJURY_REASON;
}

export function isDisqualificationOutcome(reason: string | null | undefined) {
  return reason === DQ_REASON;
}

export function isJudgePickOutcome(reason: string | null | undefined) {
  return !isInjuryOutcome(reason) && !isDisqualificationOutcome(reason);
}
