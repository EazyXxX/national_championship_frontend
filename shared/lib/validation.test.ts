import { describe, expect, it } from "vitest";
import {
  getPasswordStrength,
  passwordPolicyFieldError,
  validatePassword,
  validatePasswordRequired,
} from "./validation";

describe("getPasswordStrength — словарные пароли", () => {
  it.each([
    "qwerty123",
    "Password1!",
    "пароль12345",
    "admin1234",
    "P@ssw0rd", // leet-написание словарного
    "ILoveYou2024", // регистр и год не спасают словарную основу
  ])("%p — weak независимо от длины и классов", (password) => {
    expect(getPasswordStrength(password)).toBe("weak");
  });

  it("хвостовая пунктуация не выводит из словаря", () => {
    expect(getPasswordStrength("qwerty123!!!")).toBe("weak");
  });
});

describe("getPasswordStrength — клавиатурные ряды", () => {
  it("QWERTY-ряд подряд — weak даже с длинным хвостом", () => {
    expect(getPasswordStrength("qwerty12345")).toBe("weak");
    expect(getPasswordStrength("asdfgh9876")).toBe("weak");
  });

  it("ЙЦУКЕН-ряд подряд — weak", () => {
    expect(getPasswordStrength("йцукен1234")).toBe("weak");
    expect(getPasswordStrength("фывапролджэ55")).toBe("weak");
  });

  it("реверс ряда тоже паттерн", () => {
    expect(getPasswordStrength("rewq654321")).toBe("weak");
  });

  it("короткая общая подстрока ряда (<4) не штрафует", () => {
    // «wer» — 3 символа ряда, остальное случайное
    expect(getPasswordStrength("wer7!xQ2m")).toBe("medium");
  });
});

describe("getPasswordStrength — leet-замены", () => {
  it("leet внутри словарного пароля отсекается до проверки словаря", () => {
    expect(getPasswordStrength("1l0vey0u")).toBe("weak"); // ~iloveyou
    expect(getPasswordStrength("4dmin1234")).toBe("weak"); // ~admin1234
    expect(getPasswordStrength("p@ssw0rd!")).toBe("weak");
  });

  it("leet в неслоавном пароле не делает его weak", () => {
    expect(getPasswordStrength("Str0ng&Uncommon#42")).toBe("strong");
  });
});

describe("getPasswordStrength — слова-сезоны", () => {
  it("сезон+год — предсказуемая надстройка: medium, не strong", () => {
    expect(getPasswordStrength("Summer2024!")).toBe("medium");
    expect(getPasswordStrength("Лето2024!Год")).toBe("medium");
  });

  it("сезон не топит длинный нерегулярный пароль до weak", () => {
    expect(getPasswordStrength("Summer-q7#ЖvLm2024")).toBe("strong");
  });
});

describe("getPasswordStrength — повторы и последовательности", () => {
  it("повторы символов — weak", () => {
    expect(getPasswordStrength("aaaaaaaa")).toBe("weak");
    expect(getPasswordStrength("aaaa1111")).toBe("weak");
  });

  it("числовые и буквенные последовательности — weak", () => {
    expect(getPasswordStrength("12345678")).toBe("weak"); // и словарный тоже
    expect(getPasswordStrength("abcdef2024")).toBe("weak");
  });
});

describe("getPasswordStrength — длина и нормальные пароли", () => {
  it("короче 8 символов — weak всегда", () => {
    expect(getPasswordStrength("Ab1!ab1")).toBe("weak");
    expect(getPasswordStrength("qwert1!")).toBe("weak");
  });

  it("пустой пароль — weak", () => {
    expect(getPasswordStrength("")).toBe("weak");
  });

  it("длинные нерегулярные пароли — strong", () => {
    expect(getPasswordStrength("Кв0-Nedvizhimost#2026")).toBe("strong");
    expect(getPasswordStrength("correct horse battery")).toBe("strong");
    expect(getPasswordStrength("G7$kLm2#vwQ9")).toBe("strong");
  });

  it("средняя регулярность — medium", () => {
    expect(getPasswordStrength("Abcdef12xy")).toBe("medium");
    expect(getPasswordStrength("Небо-Синее12")).toBe("medium");
  });

  it("длинный двухсловный с годом — уже strong (16 симв., 3 класса)", () => {
    expect(getPasswordStrength("Человек-Паук2026")).toBe("strong");
  });
});

describe("validatePassword — блокирующая политика (длина 8+, байты, словарь на бэкенде)", () => {
  it("короче 8 символов — ошибка", () => {
    expect(validatePassword("Ab1!ab1")).toContain("8 символов");
  });

  it("8+ символов проходят локально, даже если словарные — решает бэкенд", () => {
    expect(validatePassword("qwerty123")).toBe("");
    expect(validatePassword("password1")).toBe("");
  });

  it("длиннее 72 байт — ошибка, потому что bcrypt обрежет хвост", () => {
    expect(validatePassword("A".repeat(73))).toContain("72 байт");
    expect(validatePassword("A".repeat(72))).toBe("");
  });

  it("для кириллицы предел наступает на 37 символах (2 байта на символ)", () => {
    expect(validatePassword("я".repeat(36))).toBe("");
    expect(validatePassword("я".repeat(37))).toContain("72 байт");
  });

  it("пустой пароль — обязательное поле", () => {
    expect(validatePassword("")).toBe("Обязательное поле");
  });
});

describe("validatePasswordRequired — форма входа", () => {
  it("непустой пароль проходит без политики (легаси-аккаунты)", () => {
    expect(validatePasswordRequired("abc123")).toBe("");
    expect(validatePasswordRequired("короче8")).toBe("");
  });

  it("пустой — обязательное поле", () => {
    expect(validatePasswordRequired("")).toBe("Обязательное поле");
  });
});

describe("passwordPolicyFieldError — отказ политики пароля как ошибка поля", () => {
  it("бизнес-ответы бэкенда (словарь и HIBP) становятся текстом поля", () => {
    expect(
      passwordPolicyFieldError(
        "Этот пароль найден в базах утечек. Придумайте другой.",
      ),
    ).toContain("найден в базах утечек");
    expect(
      passwordPolicyFieldError(
        "Этот пароль слишком распространён. Придумайте другой.",
      ),
    ).toContain("слишком распространён");
  });

  it("снимает служебный префикс поля из ошибки валидатора DTO", () => {
    expect(
      passwordPolicyFieldError(
        "password: Этот пароль слишком распространён. Придумайте другой.",
      ),
    ).toBe("Этот пароль слишком распространён. Придумайте другой.");
  });

  it("мёртвая ссылка восстановления — НЕ ошибка поля пароля", () => {
    // Сообщение содержит слово «пароля», но объясняет проблему со ссылкой:
    // его место на экране, иначе форма будет бесконечно ждать верный пароль.
    expect(
      passwordPolicyFieldError(
        "Ссылка недействительна или устарела. Запросите восстановление пароля заново.",
      ),
    ).toBeNull();
  });

  it("общие ошибки (429, поля DTO) к полю пароля не привязываются", () => {
    expect(
      passwordPolicyFieldError(
        "Слишком много запросов. Подождите немного и попробуйте снова.",
      ),
    ).toBeNull();
    expect(
      passwordPolicyFieldError(
        "Сервер не принял данные. Проверьте заполненные поля.",
      ),
    ).toBeNull();
  });
});
