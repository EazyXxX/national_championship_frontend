import { describe, expect, it } from "vitest";

import type { FightDto, MatDto } from "@/entities/bracket";

import { isFinishedStatus, isLiveStatus, isRunningStatus } from "./fightProgress";
import {
  compareFightsBySchedule,
  compareMatsByActivity,
  groupFightsByMat,
  matActivityRank,
  selectCurrentFightOnMat,
  selectNextFightId,
  selectNextFightOnMat,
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

describe("compareMatsByActivity — общий компаратор ковров", () => {
  it("ставит живой ковёр перед судимым, а внутри ранга — по номеру", () => {
    const fightsByMat = groupFightsByMat(
      [mat("m1", 1), mat("m2", 2)],
      [
        fight("f-live", "m2", { status: "IN_PROGRESS" }),
        fight("f-wait", "m1"),
      ],
    );

    const ordered = [mat("m1", 1), mat("m2", 2)].sort(
      compareMatsByActivity(fightsByMat),
    );

    expect(ordered.map((m) => m.id)).toEqual(["m2", "m1"]);
  });

  it("на двух живых коврах решает номер ковра", () => {
    const fightsByMat = groupFightsByMat(
      [mat("m2", 2), mat("m1", 1)],
      [
        fight("f-m2", "m2", { status: "IN_PROGRESS" }),
        fight("f-m1", "m1", { status: "PAUSED" }),
      ],
    );

    const ordered = [mat("m2", 2), mat("m1", 1)].sort(
      compareMatsByActivity(fightsByMat),
    );

    expect(ordered.map((m) => m.id)).toEqual(["m1", "m2"]);
  });

  it("порядок карточек совпадает с тем, что открывает очередь судьи", () => {
    const mats = [mat("m1", 1), mat("m2", 2)];
    const fights = [
      fight("f-live", "m2", {
        status: "IN_PROGRESS",
        scheduledTime: "2026-10-01T12:00:00Z",
      }),
      paired("f-next", "m1", "2026-10-01T10:00:00Z"),
    ];
    const byMat = groupFightsByMat(mats, fights);
    const ordered = [...mats].sort(compareMatsByActivity(byMat));

    // Первый ковёр в этом порядке — тот, чей текущий бой откроет «Судить»
    // и тап по событию: значит, его выигрывает живой бой, а не более ранний
    // по расписанию.
    expect(ordered[0].id).toBe("m2");
    expect(selectCurrentFightOnMat(byMat.get(ordered[0].id))?.id).toBe(
      "f-live",
    );
    expect(selectNextFightId(mats, fights)).toBe("f-live");
  });
});

describe("примитивы статусов", () => {
  it("живой: идёт и стоит на паузе; идущий — только без паузы", () => {
    expect(isLiveStatus("IN_PROGRESS")).toBe(true);
    expect(isLiveStatus("PAUSED")).toBe(true);
    expect(isLiveStatus("SCHEDULED")).toBe(false);
    expect(isRunningStatus("IN_PROGRESS")).toBe(true);
    // Пауза — живой бой, но не идущий: фильтр «Идут» её не считает.
    expect(isRunningStatus("PAUSED")).toBe(false);
  });

  it("завершённый: COMPLETED и отменённый, но не ждущий и не идущий", () => {
    expect(isFinishedStatus("COMPLETED")).toBe(true);
    expect(isFinishedStatus("CANCELLED")).toBe(true);
    expect(isFinishedStatus("PAUSED")).toBe(false);
    expect(isFinishedStatus("SCHEDULED")).toBe(false);
  });
});

describe("selectCurrentFightOnMat — бой кнопки «Судить» на карточке ковра", () => {
  it("живой бой важнее более раннего запланированного", () => {
    const current = selectCurrentFightOnMat([
      paired("f-early", "m1", "2026-10-01T10:00:00Z"),
      fight("f-live", "m1", {
        status: "PAUSED",
        scheduledTime: "2026-10-01T11:00:00Z",
      }),
    ]);

    expect(current?.id).toBe("f-live");
  });

  it("без живых — первый судимый по времени → раунду → позиции", () => {
    const current = selectCurrentFightOnMat([
      fight("f-r2", "m1", { round: 2, scheduledTime: null }),
      paired("f-r1", "m1", null),
    ]);

    expect(current?.id).toBe("f-r1");
  });

  it("совпадает с пер-ковровым шагом selectNextFightId", () => {
    const fights = [
      fight("f-live", "m1", {
        status: "IN_PROGRESS",
        scheduledTime: "2026-10-01T10:00:00Z",
      }),
      paired("f-next", "m1", "2026-10-01T09:00:00Z"),
      fight("f-bye", "m1", { isBye: true }),
      paired("f-tail", "m1", "2026-10-01T11:00:00Z"),
    ];

    expect(selectCurrentFightOnMat(fights)?.id).toBe("f-live");
    expect(selectNextFightId([mat("m1", 1)], fights)).toBe("f-live");
  });

  it("автопроход, незаполненная пара и завершённые не открываются", () => {
    expect(
      selectCurrentFightOnMat([
        fight("f-bye", "m1", { isBye: true }),
        fight("f-waiting", "m1", { participant2: null }),
        fight("f-done", "m1", { status: "COMPLETED" }),
      ]),
    ).toBeNull();
  });
});

describe("selectNextFightOnMat — очередь «Следующий» на пульте", () => {
  it("исключает текущий бой и предлагает следующий по времени", () => {
    const next = selectNextFightOnMat(
      [
        paired("f-current", "m1", "2026-10-01T09:00:00Z"),
        paired("f-next", "m1", "2026-10-01T09:11:00Z"),
        paired("f-later", "m1", "2026-10-01T09:22:00Z"),
      ],
      "f-current",
    );

    expect(next?.id).toBe("f-next");
  });

  it("при равном времени решают раунд и позиция", () => {
    const next = selectNextFightOnMat(
      [
        fight("f-r2p1", "m1", {
          round: 2,
          position: 1,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
        fight("f-r1p2", "m1", {
          round: 1,
          position: 2,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
        fight("f-r1p1", "m1", {
          round: 1,
          position: 1,
          scheduledTime: "2026-10-01T10:00:00Z",
        }),
      ],
      null,
    );

    expect(next?.id).toBe("f-r1p1");
  });

  it("автопроходы и бои без определённой пары не предлагаются", () => {
    const next = selectNextFightOnMat(
      [
        paired("f-current", "m1", "2026-10-01T09:00:00Z"),
        fight("f-bye", "m1", {
          isBye: true,
          scheduledTime: "2026-10-01T09:01:00Z",
        }),
        fight("f-waiting", "m1", {
          participant2: null,
          scheduledTime: "2026-10-01T09:02:00Z",
        }),
        fight("f-done", "m1", {
          status: "COMPLETED",
          scheduledTime: "2026-10-01T09:03:00Z",
        }),
        fight("f-cancelled", "m1", {
          status: "CANCELLED",
          scheduledTime: "2026-10-01T09:04:00Z",
        }),
      ],
      "f-current",
    );

    expect(next).toBeNull();
  });

  it("живой бой на ковре попадает в очередь", () => {
    const next = selectNextFightOnMat(
      [
        paired("f-current", "m1", "2026-10-01T09:00:00Z"),
        fight("f-running", "m1", {
          status: "IN_PROGRESS",
          scheduledTime: "2026-10-01T09:30:00Z",
        }),
      ],
      "f-current",
    );

    expect(next?.id).toBe("f-running");
  });

  it("без боёв и без данных возвращает null", () => {
    expect(selectNextFightOnMat([], "f-current")).toBeNull();
    expect(selectNextFightOnMat(null, "f-current")).toBeNull();
    expect(selectNextFightOnMat(undefined, undefined)).toBeNull();
  });
});
