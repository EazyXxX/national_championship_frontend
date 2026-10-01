import { describe, expect, it } from "vitest";

import type { FightDto, MatDto } from "@/entities/bracket";

import {
  compareFightsBySchedule,
  matActivityRank,
  selectNextFightId,
} from "./matQueue";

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

describe("selectNextFightId", () => {
  it("живой бой важнее ближайшего по времени", () => {
    const result = selectNextFightId(
      [mat("m1", 1), mat("m2", 2)],
      [
        fight("f-live", "m2", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T11:00:00Z",
        }),
        paired("f-next", "m1", "2026-10-01T10:00:00Z"),
      ],
    );

    expect(result).toBe("f-live");
  });

  it("при двух живых боях повторяет порядок ковров экрана ковров: меньший номер", () => {
    const result = selectNextFightId(
      [mat("m2", 2), mat("m1", 1)],
      [
        fight("f-m1", "m1", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T12:00:00Z",
        }),
        fight("f-m2", "m2", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T11:00:00Z",
        }),
      ],
    );

    // На экране ковров первым стоит первый по номеру живой ковёр (m1), значит
    // и «Судить» там открывает f-m1 — тап по событию обязан открыть его же.
    expect(result).toBe("f-m1");
  });

  it("внутри ковра живой бой важнее более раннего запланированного", () => {
    const result = selectNextFightId(
      [mat("m1", 1)],
      [
        paired("f-early", "m1", "2026-10-01T10:00:00Z"),
        fight("f-paused", "m1", {
          status: "PAUSED",
          scheduledTime: "2026-10-01T11:00:00Z",
        }),
      ],
    );

    expect(result).toBe("f-paused");
  });

  it("без живых боёв открывает бой первого по порядку ковра", () => {
    const result = selectNextFightId(
      [mat("m2", 2), mat("m1", 1)],
      [
        paired("f-m2", "m2", "2026-10-01T12:00:00Z"),
        paired("f-m1", "m1", "2026-10-01T13:00:00Z"),
      ],
    );

    expect(result).toBe("f-m1");
  });

  it("бои на коврах другого судьи игнорируются", () => {
    const result = selectNextFightId(
      [mat("m1", 1)],
      [
        fight("f-foreign", "m9", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
      ],
    );

    expect(result).toBeNull();
  });

  it("автопроход и бой без определённой пары не открываются", () => {
    const result = selectNextFightId(
      [mat("m1", 1)],
      [
        fight("f-bye", "m1", {
          isBye: true,
          scheduledTime: "2026-10-01T09:00:00Z",
        }),
        fight("f-waiting", "m1", {
          participant2: null,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
      ],
    );

    expect(result).toBeNull();
  });

  it("завершённые и отменённые бои не предлагаются, следующий судимый — да", () => {
    const result = selectNextFightId(
      [mat("m1", 1)],
      [
        fight("f-done", "m1", {
          status: "COMPLETED",
          scheduledTime: "2026-10-01T09:00:00Z",
        }),
        fight("f-cancelled", "m1", {
          status: "CANCELLED",
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
        paired("f-next", "m1", "2026-10-01T12:00:00Z"),
      ],
    );

    expect(result).toBe("f-next");
  });

  it("при равном времени решает раунд и позиция в сетке", () => {
    const result = selectNextFightId(
      [mat("m1", 1)],
      [
        fight("f-late-round", "m1", {
          round: 2,
          position: 1,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
        fight("f-early-round", "m1", {
          round: 1,
          position: 2,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
      ],
    );

    expect(result).toBe("f-early-round");
  });

  it("без данных возвращает null", () => {
    expect(selectNextFightId(null, null)).toBeNull();
    expect(selectNextFightId([mat("m1", 1)], [])).toBeNull();
    expect(selectNextFightId([], [paired("f1", "m1", null)])).toBeNull();
  });
});

describe("примитивы порядка ковра", () => {
  it("ранг активности: живой — 0, судимый — 1, пустой и с завершёнными — 2", () => {
    expect(matActivityRank([fight("f", "m1", { status: "IN_PROGRESS" })])).toBe(
      0,
    );
    expect(matActivityRank([fight("f", "m1")])).toBe(1);
    expect(matActivityRank([])).toBe(2);
    expect(matActivityRank(undefined)).toBe(2);
    expect(matActivityRank([fight("f", "m1", { status: "COMPLETED" })])).toBe(
      2,
    );
  });

  it("сравнение боёв: время, затем раунд и позиция", () => {
    expect(
      compareFightsBySchedule(
        fight("a", "m1", { scheduledTime: "2026-10-01T10:00:00Z" }),
        fight("b", "m1", { scheduledTime: "2026-10-01T11:00:00Z" }),
      ),
    ).toBeLessThan(0);
    expect(
      compareFightsBySchedule(
        fight("a", "m1", { round: 2, scheduledTime: null }),
        fight("b", "m1", { round: 1, scheduledTime: null }),
      ),
    ).toBeGreaterThan(0);
  });
});
