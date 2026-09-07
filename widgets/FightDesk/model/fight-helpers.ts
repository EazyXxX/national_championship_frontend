const INJURY_REASON = 'Травма';
const DQ_REASON = 'Дисквалификация';

export function isInjuryOutcome(reason: string | null | undefined) {
  return reason === INJURY_REASON;
}

export function isDisqualificationOutcome(reason: string | null | undefined) {
  return reason === DQ_REASON;
}

export function isJudgePickOutcome(reason: string | null | undefined) {
  return !isInjuryOutcome(reason) && !isDisqualificationOutcome(reason);
}
