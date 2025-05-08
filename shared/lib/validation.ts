export const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const minNameRegex = /^\s*\S+(?:\s+\S+){2,}\s*$/;

export const validateEmail = (email: string): string => {
  if (!email.trim()) {
    return "Введите e-mail";
  }
  return emailRegex.test(email) ? "" : "Неверный формат эл. почты";
}; 