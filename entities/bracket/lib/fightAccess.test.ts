import { describe, expect, it } from "vitest";

import {
  canAccessFight,
  canOperateFight,
  ownsFight,
  type FightAccessActor,
  type FightAccessTarget,
} from "./fightAccess";

const MY_MAT = "mat-1";
const THEIR_MAT = "mat-2";
const ME = "user-me";
const THEM = "user-them";

/** Судья ковра, на котором стоит бой, — замена и старт ему разрешены. */
function matJudge(overrides: Partial<FightAccessActor> = {}): FightAccessActor {
  return {
    isAdmin: false,
    isJudgeOnly: true,
    assignedToEvent: true,
    userId: ME,
    myMatIds: new Set([MY_MAT]),
    ...overrides,
  };
}

/** Администратор платформы. */
function admin(): FightAccessActor {
  return {
    isAdmin: true,
    isJudgeOnly: false,
    assignedToEvent: true,
    userId: ME,
    myMatIds: new Set(),
  };
}

function fight(overrides: Partial<NonNullable<FightAccessTarget>> = {}) {
  return {
    mat: { id: MY_MAT },
    judge: { id: "judge-record", userId: THEM },
    status: "SCHEDULED",
    ...overrides,
  } satisfies NonNullable<FightAccessTarget>;
}

describe("ownsFight — бой ведёт этот пользователь", () => {
  it("совпадает по пользователю записи судьи, а не по её id", () => {
    // В бою лежит запись судьи: её `id` — не id пользователя. Раньше правило
    // сравнивало именно их, и судья боя не узнавал свой бой.
    const mine = fight({ judge: { id: "judge-record", userId: ME } });
    expect(ownsFight(matJudge(), mine)).toBe(true);
    expect(ownsFight(matJudge(), fight())).toBe(false);
  });

  it("понимает полезную нагрузку без userId (запасной вариант по id записи)", () => {
    expect(ownsFight(matJudge(), fight({ judge: { id: ME } }))).toBe(true);
  });

  it("без судьи боя и без пользователя — не свой", () => {
    expect(ownsFight(matJudge(), fight({ judge: null }))).toBe(false);
    expect(ownsFight(matJudge(), null)).toBe(false);
    expect(ownsFight(matJudge({ userId: null }), fight())).toBe(false);
  });
});

describe("canAccessFight — виден ли бой", () => {
  it("админу виден любой бой, даже чужого ковра", () => {
    expect(canAccessFight(admin(), fight({ mat: { id: THEIR_MAT } }))).toBe(
      true,
    );
    expect(canAccessFight(admin(), null)).toBe(true);
  });

  it("судье боя — виден на чужом ковре", () => {
    const actor = matJudge();
    const mine = fight({ mat: { id: THEIR_MAT }, judge: { userId: ME } });
    expect(canAccessFight(actor, mine)).toBe(true);
  });

  it("судье ковра — только бои своего ковра", () => {
    const actor = matJudge();
    expect(canAccessFight(actor, fight())).toBe(true);
    expect(canAccessFight(actor, fight({ mat: { id: THEIR_MAT } }))).toBe(
      false,
    );
    expect(canAccessFight(actor, fight({ mat: null }))).toBe(false);
  });

  it("судье, не назначенному на событие, бои не видны", () => {
    expect(canAccessFight(matJudge({ assignedToEvent: false }), fight())).toBe(
      false,
    );
  });

  it("не судье и не админу не видно ничего", () => {
    const outsider = matJudge({ isJudgeOnly: false });
    expect(canAccessFight(outsider, fight())).toBe(false);
  });
});

describe("canOperateFight — кто ведёт бой сейчас", () => {
  it("админ может всё и всегда, включая чужой идущий бой", () => {
    const running = fight({
      status: "IN_PROGRESS",
      judge: { userId: THEM },
      mat: { id: THEIR_MAT },
    });
    expect(canOperateFight(admin(), running)).toBe(true);
  });

  it("судья боя ведёт его в любом состоянии, включая идущий", () => {
    const actor = matJudge();
    for (const status of ["SCHEDULED", "IN_PROGRESS", "PAUSED", "COMPLETED"]) {
      expect(
        canOperateFight(
          actor,
          fight({ status, judge: { id: "judge-record", userId: ME } }),
        ),
      ).toBe(true);
    }
  });

  it("судья ковра НЕ ведёт идущий бой другого судьи", () => {
    expect(canOperateFight(matJudge(), fight({ status: "IN_PROGRESS" }))).toBe(
      false,
    );
  });

  it("судья ковра забирает бой на паузе", () => {
    expect(canOperateFight(matJudge(), fight({ status: "PAUSED" }))).toBe(true);
  });

  it("судья ковра начинает ещё не начатый бой с назначенным заранее судьёй", () => {
    // Судья, назначенный на бой заранее, не вышел: пока бой не идёт, его
    // ведёт судья ковра (та же политика, что в FightAccessPolicy).
    const assignedElsewhere = fight({
      status: "SCHEDULED",
      judge: { id: "judge-record", userId: THEM },
    });
    expect(canOperateFight(matJudge(), assignedElsewhere)).toBe(true);
  });

  it("судья чужого ковра не ведёт бой ни в каком состоянии", () => {
    const actor = matJudge();
    for (const status of ["SCHEDULED", "IN_PROGRESS", "PAUSED", "COMPLETED"]) {
      expect(
        canOperateFight(actor, fight({ status, mat: { id: THEIR_MAT } })),
      ).toBe(false);
    }
  });

  it("бой, который судья не видит, он и не ведёт", () => {
    expect(canOperateFight(matJudge({ assignedToEvent: false }), fight())).toBe(
      false,
    );
  });
});
