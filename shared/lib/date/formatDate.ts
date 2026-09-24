type DateFormatOptions = {
  weekday?: "long" | "short" | "narrow";
  year?: "numeric" | "2-digit";
  month?: "long" | "short" | "numeric" | "2-digit";
  day?: "numeric" | "2-digit";
};

export const formatDate = (
  dateString: string,
  options: DateFormatOptions = {},
) => {
  const date = new Date(dateString);

  if (isNaN(date.getTime())) {
    return dateString;
  }

  const defaultOptions: DateFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
  };

  const formatOptions = { ...defaultOptions, ...options };

  return new Intl.DateTimeFormat("ru-RU", formatOptions).format(date);
};

export const formatDateTimeRu = (dateString: string) => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return { date: dateString, time: "" };
  }
  const datePart = date.toLocaleDateString("ru-RU");
  const timePart = date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { date: datePart, time: timePart };
};
