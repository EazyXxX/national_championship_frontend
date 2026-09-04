const FIGHT_STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "Запланирован",
  IN_PROGRESS: "В процессе",
  PAUSED: "Пауза",
  COMPLETED: "Завершен",
  CANCELLED: "Отменен",
};

const FIGHT_STATUS_COLOR: Record<string, string> = {
  SCHEDULED: "bg-gray-500",
  IN_PROGRESS: "bg-blue-500",
  PAUSED: "bg-yellow-500",
  COMPLETED: "bg-green-500",
  CANCELLED: "bg-red-500",
};

export function getFightStatusLabel(status: string): string {
  return FIGHT_STATUS_LABEL[status] || status;
}

export function getFightStatusColor(status: string): string {
  return FIGHT_STATUS_COLOR[status] || "bg-gray-500";
}
