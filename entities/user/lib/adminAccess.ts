import type { UserProfile } from "../model/types";

type EventOwnership = {
  userId?: string | null;
  createdBy?: { id?: string | null } | null;
};

export function isPlatformAdmin(
  user?: Pick<UserProfile, "isAdmin" | "isSuperAdmin"> | null,
): boolean {
  return Boolean(user?.isAdmin || user?.isSuperAdmin);
}

export function isEventOwner(
  user: { id: string } | null | undefined,
  event: EventOwnership | null | undefined,
): boolean {
  if (!user?.id || !event) return false;
  return event.createdBy?.id === user.id || event.userId === user.id;
}

/** Event admin panel (/admin/[id]/…) — platform admins only. */
export function canAccessEventAdmin(
  user?: Pick<UserProfile, "isAdmin" | "isSuperAdmin"> | null,
  _event?: EventOwnership | null,
): boolean {
  return isPlatformAdmin(user);
}
