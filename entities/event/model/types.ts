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
  userId: string;
  createdBy?: { id: string; email?: string; name?: string | null } | null;
  createdAt: string;
  updatedAt: string;
};
