import { describe, expect, it } from "vitest";

import type { FightDto, MatDto } from "@/entities/bracket";

import { buildMatsWithFights } from "./mat-fights";

function mat(id: string, number: number): MatDto {
  return { id, name: `Ковёр ${number}`, number, judges: [] };
}

/** Бой со «здоровой» парой по умолчанию: переопределяем только нужное. */
function fight(
  id: string,
  matId: string,
  overrides: Partial<FightDto> = {},
): FightDto {
  return {
    id,
    bracketId: "b1",
    round: 1,
    position: 1,
    isFinal: false,
    isBye: false,
    status: "SCHEDULED",
    scheduledTime: null,
    actualStartTime: null,
    actualEndTime: null,
    pausedAt: null,
    totalPausedDuration: 0,
    participant1Score: 0,
    participant2Score: 0,
    participant1Penalty: 0,
    participant2Penalty: 0,
    participant1Submission: false,
    participant2Submission: false,
    judgeDecision: false,
    judgeDecisionReason: null,
    participant1: { id: "p1", firstName: "Иван", lastName: "Иванов" },
    participant2: { id: "p2", firstName: "Пётр", lastName: "Петров" },
    winner: null,
    mat: { id: matId, name: `Ковёр ${matId}` },
    judge: null,
    ...overrides,
  };
}

const paired = (id: string, matId: string, time: string | null) =>
  fight(id, matId, { scheduledTime: time });

describe("buildMatsWithFights", () => {
  it("сортирует ковры по активности и бои ковра по расписанию", () => {
    const views = buildMatsWithFights(
      [mat("m-empty", 3), mat("m-busy", 2), mat("m-idle", 1)],
      [
        fight("f-busy-early", "m-busy", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
        paired("f-idle", "m-idle", "2026-10-01T09:00:00Z"),
        fight("f-busy-late", "m-busy", {
          scheduledTime: "2026-10-01T11:00:00Z",
        }),
      ],
    );

    // Живой ковёр первый, затем ковёр с судимым боем, пустой — последний:
    // активность важнее номера ковра.
    expect(views.map((view) => view.id)).toEqual([
      "m-busy",
      "m-idle",
      "m-empty",
    ]);
    // Внутри ковра бои идут по расписанию, живой не всплывает вперёд.
    expect(views[0].fights.map((f) => f.id)).toEqual([
      "f-busy-early",
      "f-busy-late",
    ]);
  });

  it("бои чужих ковров не приписываются своим", () => {
    const views = buildMatsWithFights([mat("m1", 1)], [fight("f-other", "m9")]);

    expect(views).toHaveLength(1);
    expect(views[0].fights).toHaveLength(0);
  });
});
