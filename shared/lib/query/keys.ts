export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  events: {
    all: ["events"] as const,
    // Префикс обоих списков: `list(archived)` без аргумента совпадает только
    // со своим вариантом, а не с обоими.
    listAll: ["events", "list"] as const,
    list: (archived = false) =>
      [...queryKeys.events.listAll, archived] as const,
    detail: (eventId: string) =>
      [...queryKeys.events.all, "detail", eventId] as const,
  },
  eventRegistrations: {
    all: ["eventRegistrations"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.eventRegistrations.all, "event", eventId] as const,
  },
  eventParticipants: {
    all: ["eventParticipants"] as const,
    count: (eventId: string) =>
      [...queryKeys.eventParticipants.all, "count", eventId] as const,
    summaries: (eventId: string) =>
      [...queryKeys.eventParticipants.all, "summaries", eventId] as const,
  },
  myEventRegistration: {
    all: ["myEventRegistration"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.myEventRegistration.all, "event", eventId] as const,
  },
  competitionRegistrations: {
    all: ["competitionRegistrations"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.competitionRegistrations.all, "event", eventId] as const,
  },
  mats: {
    all: ["mats"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.mats.all, "event", eventId] as const,
    mineByEvent: (eventId: string) =>
      [...queryKeys.mats.all, "mine", eventId] as const,
  },
  brackets: {
    all: ["brackets"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.brackets.all, "event", eventId] as const,
  },
  judges: {
    all: ["judges"] as const,
    list: ["judges", "list"] as const,
    myEvents: ["judges", "my-events"] as const,
    byEvent: (eventId: string) => ["judges", "event", eventId] as const,
  },
  fights: {
    all: ["fights"] as const,
    byEvent: (
      eventId: string,
      params?: { matId?: string; bracketId?: string; status?: string },
    ) => [...queryKeys.fights.all, "event", eventId, params ?? {}] as const,
    detail: (fightId: string) =>
      [...queryKeys.fights.all, "detail", fightId] as const,
  },
  users: {
    all: ["users"] as const,
    list: (search = "") => [...queryKeys.users.all, "list", search] as const,
    profile: (userId: string) =>
      [...queryKeys.users.all, "profile", userId] as const,
    /**
     * Полный профиль (ADMIN/SUPER_ADMIN). Ключ отдельный от публичного:
     * ручки отдают разные наборы полей (email, роли, idDoc).
     */
    adminProfile: (userId: string) =>
      [...queryKeys.users.all, "admin-profile", userId] as const,
    myAwards: ["users", "my-awards"] as const,
    awards: (userId: string) => ["users", "awards", userId] as const,
  },
};
