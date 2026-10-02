import { describe, expect, it } from "vitest";

import { DISCIPLINES } from "@/entities/participant";

import {
  disciplineNameForAge,
  disciplineNameForDateOfBirth,
  TRADITIONAL_DISCIPLINE_MAX_AGE,
} from "./athlete";

/** Дата рождения, при которой участнику ровно `age` лет на сегодня. */
function birthDateForAge(age: number): Date {
  const today = new Date();
  return new Date(today.getFullYear() - age, today.getMonth(), today.getDate());
}

describe("disciplineNameForAge", () => {
  it("детям до 16 лет включительно ставит традиционный панкратион", () => {
    expect(disciplineNameForAge(0)).toBe(DISCIPLINES.TRADITIONAL.name);
    expect(disciplineNameForAge(10)).toBe(DISCIPLINES.TRADITIONAL.name);
    expect(disciplineNameForAge(TRADITIONAL_DISCIPLINE_MAX_AGE)).toBe(
      DISCIPLINES.TRADITIONAL.name,
    );
  });

  it("спортсменам старше 16 лет ставит классический панкратион", () => {
    expect(disciplineNameForAge(TRADITIONAL_DISCIPLINE_MAX_AGE + 1)).toBe(
      DISCIPLINES.CLASSICAL.name,
    );
    expect(disciplineNameForAge(40)).toBe(DISCIPLINES.CLASSICAL.name);
  });
});

describe("disciplineNameForDateOfBirth", () => {
  it("пока дата не выбрана, дисциплина не определена", () => {
    expect(disciplineNameForDateOfBirth(undefined)).toBe("");
  });

  it("по дате рождения 16-летнего участника выбирает традиционный", () => {
    expect(disciplineNameForDateOfBirth(birthDateForAge(16))).toBe(
      DISCIPLINES.TRADITIONAL.name,
    );
  });

  it("по дате рождения 17-летнего участника выбирает классический", () => {
    expect(disciplineNameForDateOfBirth(birthDateForAge(17))).toBe(
      DISCIPLINES.CLASSICAL.name,
    );
  });

  it("сброс даты (undefined) снимает дисциплину", () => {
    expect(disciplineNameForDateOfBirth(undefined)).toBe("");
  });
});
