export const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/** Full name: at least 3 non-empty parts (Фамилия Имя Отчество). */
export const minNameRegex = /^\s*\S+(?:\s+\S+){2,}\s*$/;

/** Словарь — копия канонического JSON бэкенда, единая для валидации и чек-листа. */
import {
  isCommonPassword,
  normalizeForCommonCheck,
  COMMON_WORD_HINTS,
} from "@/shared/lib/password-requirements";

export const validateEmail = (email: string): string => {
  if (!email.trim()) {
    return "Обязательное поле";
  }
  return emailRegex.test(email.trim()) ? "" : "Неверный формат эл. почты";
};

export const validateRequiredNamePart = (
  value: string,
  label: string,
): string => {
  const trimmed = value.trim();
  if (!trimmed) return "Обязательное поле";
  if (trimmed.length < 2) return `${label} должна быть не менее 2 символов`;
  return "";
};

/**
 * Только «не пусто»: политика 8+ применяется при СОЗДАНИИ пароля — старые
 * аккаунты с короткими паролями должны уметь входить.
 */
export const validatePasswordRequired = (password: string): string => {
  if (!password) return "Обязательное поле";
  return "";
};

export const PASSWORD_MIN_LENGTH = 8;

/**
 * Предел в байтах, а не символах: bcrypt игнорирует хвост после 72 байт.
 *
 * Проверяет его Nest-бэкенд (`nc_nest_backend`); GraphQL-бэкенд пароль не
 * валидирует, поэтому лимит нужен здесь, чтобы отсечь лишнее до отправки.
 */
export const PASSWORD_MAX_BYTES = 72;

export const passwordByteLength = (password: string): number =>
  new TextEncoder().encode(password).length;

/**
 * Блокирующая проверка при СОЗДАНИИ пароля: длина 8+ и предел в байтах.
 * Словарь и HIBP — на бэкенде (локальная копия отстаёт от серверной); его
 * отказы форма показывает как ошибку поля — см. passwordPolicyFieldError.
 */
export const validatePassword = (password: string): string => {
  if (!password) return "Обязательное поле";
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Пароль должен быть не менее ${PASSWORD_MIN_LENGTH} символов`;
  }
  if (passwordByteLength(password) > PASSWORD_MAX_BYTES) {
    return `Пароль слишком длинный: больше ${PASSWORD_MAX_BYTES} байт (примерно ${PASSWORD_MAX_BYTES} латинских или ${PASSWORD_MAX_BYTES / 2} русских символов) — лишнее не сохранится`;
  }
  return "";
};

/**
 * Отказ политики пароля от бэкенда — текст для ошибки поля «Пароль», иначе
 * null. Снимает служебный префикс валидатора DTO («password: …»); null для
 * ошибок не про пароль (мёртвая ссылка, 429) — их место на общем экране.
 */
export function passwordPolicyFieldError(message: string): string | null {
  if (!/этот пароль/i.test(message)) return null;
  return message.replace(/^password:\s*/i, "").trim();
}

/** Три уровня надёжности для индикатора под полем пароля. */
export type PasswordStrength = "weak" | "medium" | "strong";

/** Ряды клавиатуры (ЙЦУКЕН и QWERTY) — цель перебора по словарю раскладок. */
const KEYBOARD_ROWS = [
  "йцукенгшщзхъ",
  "фывапролджэ",
  "ячсмитьбю",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
];

/** Слова-сезоны и очевидные темы: добавка «Summer2024!» не делает пароль сильным. */
const SEASON_WORDS = [
  "зима",
  "весна",
  "лето",
  "осень",
  "winter",
  "spring",
  "summer",
  "autumn",
  "fall",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "январь",
  "февраль",
  "март",
  "апрель",
  "июнь",
  "июль",
  "август",
  "сентябрь",
  "октябрь",
  "ноябрь",
  "декабрь",
];

/** Обратимые leet-замены: «p@ssw0rd» → «password» до проверки по словарю. */
const LEET_MAP: Record<string, string> = {
  "4": "a",
  "@": "a",
  "8": "b",
  "3": "e",
  "6": "g",
  "1": "i",
  "!": "i",
  "0": "o",
  "5": "s",
  $: "s",
  "7": "t",
  "+": "t",
  "2": "z",
};

function deLeet(value: string): string {
  return value
    .toLowerCase()
    .replace(/[4@8361!05$72+]/g, (ch) => LEET_MAP[ch] ?? ch);
}

/** Есть ли подряд ≥4 символов одного клавиатурного ряда (в любую сторону). */
function hasKeyboardRun(value: string): boolean {
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i + 4 <= row.length; i += 1) {
      const chunk = row.slice(i, i + 4);
      const reversed = [...chunk].reverse().join("");
      if (value.includes(chunk) || value.includes(reversed)) return true;
    }
  }
  return false;
}

function hasSeasonWord(value: string): boolean {
  return SEASON_WORDS.some((word) => value.includes(word));
}

/**
 * Оценка энтропии по паттернам (упрощённый zxcvbn): классы символов,
 * длина, повторы, последовательности, клавиатурные ряды (ЙЦУКЕН и QWERTY),
 * leet-замены и слова-сезоны.
 * Словарный пароль — «слабый» независимо от длины и символов:
 * «Password1!» обманывает счётчик классов, но не перебор по словарю.
 * Финальная граница — проверка по утечкам на бэкенде (HIBP); это UX-оценка.
 */
export const getPasswordStrength = (password: string): PasswordStrength => {
  if (!password) return "weak";

  const trimmed = password.trim().toLowerCase();
  const normalized = normalizeForCommonCheck(password);
  if (isCommonPassword(normalized)) return "weak";
  // Leet-вариации словарных паролей («p@ssw0rd») — тот же слабый пароль.
  if (isCommonPassword(deLeet(normalized))) return "weak";

  const length = password.length;
  if (length < 8) return "weak";

  const classes =
    (/[a-z]/.test(password) ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/\d/.test(password) ? 1 : 0) +
    (/[^a-zA-Z0-9]/.test(password) ? 1 : 0);

  // Словарное слово как ОСНОВА пароля: после среза хвоста почти ничего
  // не остаётся (хвост ≤2 символов — пунктуация/одна цифра) — пароль
  // полностью объясним перебором по словарю, это weak. Слово + год
  // («ILoveYou2024») ловит ветка yearTailed ниже.
  // Сезон/слово лишь ЧАСТЬ длинного пароля — просто штраф в очках.
  const leetStripped = deLeet(trimmed).replace(/\d{2,4}$/u, "");
  const tailStripped = normalized.replace(/\d{2,4}$/u, "");
  const isWordBasis = (word: string, tail: string): boolean =>
    tail.startsWith(word) && tail.length <= word.length + 2;
  const wordBasis =
    [...COMMON_WORD_HINTS].some((word) => isWordBasis(word, tailStripped)) ||
    [...COMMON_WORD_HINTS].some((word) => isWordBasis(word, leetStripped));
  // Словарная основа + год-хвост («iloveyou2024») — слабая основа: год из
  // 4 цифр предсказуем, энтропии не добавляет. Это тоже weak. Сезон+год
  // («summer2024») слабее словарного — остаётся medium через seasonPenalty.
  const yearTailed =
    [...COMMON_WORD_HINTS].some(
      (word) =>
        tailStripped.startsWith(word) && tailStripped.length <= word.length + 4,
    ) ||
    [...COMMON_WORD_HINTS].some(
      (word) =>
        leetStripped.startsWith(word) && leetStripped.length <= word.length + 4,
    );

  // Последовательности и повторы («abcdef», «aaaa1111») не добавляют энтропии.
  const hasLongRun =
    /(.)\1{2,}|(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef)/i.test(
      password,
    );
  // «йцукен», «qwer», реверс («rewq») — тоже ряд, перебираемый первым.
  const keyboardPenalty = hasKeyboardRun(trimmed) ? 4 : 0;
  // Сезон где-то в пароле — умеренный штраф; словарная/сезонная основа — weak.
  const seasonPenalty = hasSeasonWord(trimmed) ? 2 : 0;
  if (wordBasis || yearTailed) return "weak";

  const classBonus = classes >= 3 ? 3 : classes === 2 ? 1 : 0;
  // Веса: длина дешёвая (каждые 2 символа = 1 очко), классы и паттерны
  // дорогие. «Summer2024!» (11 символов, 3 класса, сезон) должна быть
  // «средней», а не «сильной» — предсказуемые надстройки не добавляют
  // энтропии, какой бы длинной ни казалась строка.
  const entropyScore =
    Math.floor((length - 8) / 2) +
    classBonus +
    Math.min(classes, 2) -
    (hasLongRun ? 3 : 0) -
    keyboardPenalty -
    seasonPenalty;

  if (entropyScore >= 6) return "strong";
  if (entropyScore >= 3) return "medium";
  return "weak";
};
