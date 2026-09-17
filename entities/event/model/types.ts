import type { ReactNode } from "react";

export type EventCardProps = {
  event: {
    id: string;
    title: string;
    date: string;
    link: string;
    imageUrl: string;
    imageUrls?: string[];
    location: string;
    description?: string;
  };
  priority?: boolean;
  actions?: ReactNode;
};

export interface EventParticipant {
  id: string;
  name: string | null;
  isAdmin: boolean;
  avatar?: string | null;
}

/** Nest `Event` (+ optional `createdBy` / gallery). */
export type EventDto = {
  id: string;
  title: string;
  description?: string | null;
  date: string;
  location: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  images?: { id: string; imageUrl: string; eventId: string }[];
  isOver: boolean;
  archivedAt?: string | null;
  cancelledAt?: string | null;
  /** Set when the organizer explicitly starts the competition. */
  startedAt?: string | null;
  /** True only for empty drafts — no sign-ups, weigh-ins or brackets. */
  canDelete?: boolean;
  /** True only after the event is finished and not yet archived. */
  canArchive?: boolean;
  /** True when unfinished event already has participants/brackets. */
  canCancel?: boolean;
  /**
   * Карточку события (название, дата, место, галерея) можно править только
   * до старта: позже она часть зафиксированных итогов и афиш.
   */
  canEdit?: boolean;
  /** True when tournament brackets already exist. */
  hasBrackets?: boolean;
  /** Weigh-in manually confirmed by the supervisor (backend-persisted). */
  weighingConfirmed?: boolean;
  userId: string;
  createdBy?: { id: string; email?: string; name?: string | null } | null;
  createdAt: string;
  updatedAt: string;
};
