import type { FightDto } from "../model/types";

const INJURY_REASON = "Травма";
const DQ_REASON = "Дисквалификация";

type FightOutcomeSource = Pick<
  FightDto,
  | "status"
  | "isBye"
  | "participant1"
  | "participant2"
  | "participant1Score"
  | "participant2Score"
  | "participant1Submission"
  | "participant2Submission"
  | "judgeDecision"
  | "judgeDecisionReason"
  | "winner"
>;

type FightJudgeSource = Pick<FightDto, "judge">;

export type FightOutcomeDetails = {
  /** Short method label: По очкам / Решение судьи / Сдача / … */
  method: string;
  /** Judge criterion or custom reason when method is a judge decision. */
  reason: string | null;
};

function isByeFight(fight: FightOutcomeSource): boolean {
  return Boolean(fight.isBye && (!fight.participant1 || !fight.participant2));
}

/** Structured outcome for completed fights; null if not finished / N/A. */
export function getFightOutcomeDetails(
  fight: FightOutcomeSource,
): FightOutcomeDetails | null {
  if (isByeFight(fight)) {
    return { method: "Автопроход", reason: null };
  }
  if (fight.status !== "COMPLETED") return null;

  if (fight.participant1Submission || fight.participant2Submission) {
    return { method: "Сдача", reason: null };
  }

  const reason = fight.judgeDecisionReason?.trim() || null;
  if (reason === INJURY_REASON) return { method: "Травма", reason: null };
  if (reason === DQ_REASON) {
    return { method: "Дисквалификация", reason: null };
  }

  if (fight.judgeDecision || reason) {
    return { method: "Решение судьи", reason };
  }

  const s1 = fight.participant1Score ?? 0;
  const s2 = fight.participant2Score ?? 0;
  if (fight.winner && s1 !== s2) return { method: "По очкам", reason: null };
  if (fight.winner) return { method: "Победа", reason: null };
  return null;
}

/** Compact one-line label for tables and mat lists. */
export function getFightOutcomeLabel(
  fight: FightOutcomeSource,
): string | null {
  const details = getFightOutcomeDetails(fight);
  if (!details) return null;
  if (details.reason) return `${details.method} · ${details.reason}`;
  return details.method;
}

export function formatFightJudgeName(
  judge: FightJudgeSource["judge"] | null | undefined,
): string | null {
  if (!judge) return null;
  const last = judge.lastName?.trim() ?? "";
  const first = judge.firstName?.trim() ?? "";
  const name = [last, first].filter(Boolean).join(" ");
  return name || null;
}
