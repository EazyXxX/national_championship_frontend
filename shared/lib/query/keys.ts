export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  events: {
    all: ["events"] as const,
    list: (archived = false) =>
      [...queryKeys.events.all, "list", archived] as const,
    detail: (eventId: string) =>
      [...queryKeys.events.all, "detail", eventId] as const,
  },
  eventRegistrations: {
    all: ["eventRegistrations"] as const,
    byEvent: (eventId: string) =>
      [...queryKeys.eventRegistrations.all, "event", eventId] as const,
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
  judges: {
    all: ["judges"] as const,
    myEvents: ["judges", "my-events"] as const,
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
  },
};
