/**
 * HTTP paths as declared by nc_nest_backend controllers.
 * Keep this the only place that knows URL strings.
 *
 * Nest is inconsistent on purpose (legacy):
 * - `eventRegistrations` is camelCase
 * - `competition-registrations` is kebab-case
 * - mats/judges/brackets/fights mix `/events/:id/...` collection routes
 *   with `/mats/:id` item routes
 */
type QueryValue = string | number | boolean | undefined | null;

function withQuery(
  pathname: string,
  query?: Record<string, QueryValue>,
): string {
  if (!query) return pathname;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export const endpoints = {
  auth: {
    signIn: "/auth/sign-in",
    signUp: "/auth/sign-up",
    me: "/auth/me",
    verifyEmail: "/auth/verify-email",
    resendVerification: "/auth/resend-verification",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
  },
  users: {
    me: "/users/me",
    list: (query?: { q?: string; page?: number; limit?: number }) =>
      withQuery("/users", {
        q: query?.q,
        page: query?.page,
        limit: query?.limit,
      }),
    avatar: "/users/me/avatar",
    idDoc: "/users/me/iddoc",
    /** Файл документа (152-ФЗ): требует Bearer-токен, статика отключена. */
    idDocFile: (userId: string) => `/users/${userId}/iddoc/file`,
    /** Признак «документ загружен» без выдачи самого файла. */
    idDocStatus: (userId: string) => `/users/${userId}/iddoc/status`,
    /**
     * Полный профиль пользователя (ADMIN/SUPER_ADMIN): email, роли, idDoc.
     * Публичная ручка `/profile` почту не отдаёт (152-ФЗ), поэтому карточка
     * участника берёт email отсюда.
     */
    byId: (userId: string) => `/users/${userId}`,
    publicProfile: (userId: string) => `/users/${userId}/profile`,
    roles: (userId: string) => `/users/${userId}/roles`,
  },

  events: {
    list: (query?: { archived?: boolean }) =>
      withQuery("/events", {
        archived: query?.archived === true ? true : undefined,
      }),
    byId: (eventId: string) => `/events/${eventId}`,
    start: (eventId: string) => `/events/${eventId}/start`,
    end: (eventId: string) => `/events/${eventId}/end`,
    cancel: (eventId: string) => `/events/${eventId}/cancel`,
    confirmWeighing: (eventId: string) => `/events/${eventId}/confirm-weighing`,
    archive: (eventId: string) => `/events/${eventId}/archive`,
    unarchive: (eventId: string) => `/events/${eventId}/unarchive`,
    images: (eventId: string) => `/events/${eventId}/images`,
    uploadImage: (eventId: string) => `/events/${eventId}/images/upload`,
    image: (eventId: string, imageId: string) =>
      `/events/${eventId}/images/${imageId}`,
  },

  eventRegistrations: {
    /** POST — register current user for the event. Param is eventId, not registration id. */
    register: (eventId: string) => `/eventRegistrations/${eventId}`,
    unregisterMe: (eventId: string) => `/eventRegistrations/${eventId}/me`,
    my: (query?: { page?: number; limit?: number }) =>
      withQuery("/eventRegistrations/me", query),
    myByEvent: (eventId: string) =>
      `/eventRegistrations/me/by-event/${eventId}`,
    publicCount: (eventId: string) =>
      `/eventRegistrations/public/${eventId}/count`,
    participantSummaries: (eventId: string) =>
      `/eventRegistrations/event/${eventId}/participant-summaries`,
    byEvent: (eventId: string, query?: { page?: number; limit?: number }) =>
      withQuery(`/eventRegistrations/event/${eventId}`, query),
    byId: (registrationId: string) => `/eventRegistrations/${registrationId}`,
  },

  awards: {
    me: "/awards/me",
    byUser: (userId: string) => `/awards/users/${userId}`,
  },

  competitionRegistrations: {
    list: "/competition-registrations",
    byEvent: (eventId: string) => `/competition-registrations/event/${eventId}`,
    byId: (id: string) => `/competition-registrations/${id}`,
    status: (id: string) => `/competition-registrations/${id}/status`,
  },

  participants: {
    list: "/participants",
    byId: (id: string) => `/participants/${id}`,
  },

  categories: {
    findWeightCategory: (query: {
      age: number;
      weight: number;
      gender: string;
      disciplineName: string;
    }) => withQuery("/categories/weight-categories/find", query),
  },

  brackets: {
    byEvent: (eventId: string) => `/events/${eventId}/brackets`,
    generate: (eventId: string) => `/events/${eventId}/brackets/generate`,
    byId: (eventId: string, bracketId: string) =>
      `/events/${eventId}/brackets/${bracketId}`,
  },

  mats: {
    byEvent: (eventId: string) => `/events/${eventId}/mats`,
    myByEvent: (eventId: string) => `/events/${eventId}/mats/me`,
    byId: (matId: string) => `/mats/${matId}`,
    judge: (matId: string, judgeId: string) =>
      `/mats/${matId}/judges/${judgeId}`,
  },

  judges: {
    list: "/judges",
    myEvents: "/judges/me/events",
    byEvent: (eventId: string) => `/events/${eventId}/judges`,
    onEvent: (eventId: string, judgeId: string) =>
      `/events/${eventId}/judges/${judgeId}`,
  },

  fights: {
    byEvent: (
      eventId: string,
      query?: { matId?: string; bracketId?: string; status?: string },
    ) => withQuery(`/events/${eventId}/fights`, query),
    byId: (id: string) => `/fights/${id}`,
    start: (id: string) => `/fights/${id}/start`,
    pause: (id: string) => `/fights/${id}/pause`,
    resume: (id: string) => `/fights/${id}/resume`,
    complete: (id: string) => `/fights/${id}/complete`,
    decision: (id: string) => `/fights/${id}/decision`,
    reopen: (id: string) => `/fights/${id}/reopen`,
    scores: (id: string) => `/fights/${id}/scores`,
    judge: (id: string) => `/fights/${id}/judge`,
    pausedDuration: (id: string) => `/fights/${id}/paused-duration`,
  },
} as const;
