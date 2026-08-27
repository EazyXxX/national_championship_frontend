export const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/** Full name: at least 3 non-empty parts (Фамилия Имя Отчество). */
export const minNameRegex = /^\s*\S+(?:\s+\S+){2,}\s*$/;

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

export const validatePassword = (password: string): string => {
  if (!password) return "Обязательное поле";
  if (password.length < 6) return "Пароль должен быть не менее 6 символов";
  return "";
};
