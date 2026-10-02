"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { mapQuery, queryKeys } from "@/shared/lib/query";
import { getMyJudgeEvents } from "../api/judges";
import {
  canAccessFight,
  canOperateFight,
  type FightAccessActor,
  type FightAccessTarget,
} from "../lib/fightAccess";
import { useMyMatsByEvent } from "./useMats";

type FightAccessShape = FightAccessTarget;

export function useMyJudgeEvents(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const query = useQuery({
    queryKey: queryKeys.judges.myEvents,
    queryFn: getMyJudgeEvents,
    enabled,
  });
  return mapQuery(query, enabled);
}

/**
 * Frontend gate for judge/admin routes under /admin/[eventId]/…
 * Admins pass. Judges must be assigned to the event; fight desk also needs
 * the fight's mat (or fight.judge) to match the current user.
 */
export function useJudgeEventAccess(eventId: string) {
  const { me, loading: meLoading } = useMe();
  const isAdmin = isPlatformAdmin(me);
  const isJudge = Boolean(me?.isJudge);
  const isJudgeOnly = isJudge && !isAdmin;
  const isAuth = Boolean(me);

  const myEvents = useMyJudgeEvents({
    enabled: Boolean(me) && isJudgeOnly && Boolean(eventId),
  });

  const assignedToEvent = useMemo(() => {
    if (isAdmin) return true;
    if (!eventId || !isJudgeOnly) return false;
    if (myEvents.loading || myEvents.data == null) return false;
    return myEvents.data.some((event) => event.id === eventId);
  }, [eventId, isAdmin, isJudgeOnly, myEvents.loading, myEvents.data]);

  const myMats = useMyMatsByEvent(eventId, {
    enabled: Boolean(eventId) && isJudgeOnly && assignedToEvent,
  });

  const myMatIds = useMemo(
    () => new Set((myMats.data ?? []).map((mat) => mat.id)),
    [myMats.data],
  );

  const eventsReady =
    !isJudgeOnly || (!myEvents.loading && myEvents.data != null);
  const matsReady =
    !isJudgeOnly ||
    !assignedToEvent ||
    (!myMats.loading && myMats.data != null);

  const loading =
    meLoading || (Boolean(eventId) && isJudgeOnly && !eventsReady);

  const canAccessEvent = Boolean(
    isAuth && (isAdmin || (isJudgeOnly && assignedToEvent)),
  );

  /**
   * Правило «кто видит бой и кто может его вести» — чистые функции в
   * `lib/fightAccess`: та же политика, что в FightAccessPolicy на бэкенде, и
   * она же под тестами, а не только в браузере.
   */
  const actor = useMemo<FightAccessActor>(
    () => ({
      isAdmin,
      isJudgeOnly,
      assignedToEvent,
      userId: me?.id,
      myMatIds,
    }),
    [isAdmin, isJudgeOnly, assignedToEvent, me?.id, myMatIds],
  );

  const canAccess = useCallback(
    (fight: FightAccessShape) => canAccessFight(actor, fight),
    [actor],
  );

  const canOperate = useCallback(
    (fight: FightAccessShape) => canOperateFight(actor, fight),
    [actor],
  );

  return {
    me,
    meLoading,
    isAuth,
    isAdmin,
    isJudge,
    isJudgeOnly,
    loading,
    fightAccessLoading:
      loading || (isJudgeOnly && assignedToEvent && !matsReady),
    assignedToEvent,
    canAccessEvent,
    myMatIds,
    canAccessFight: canAccess,
    canOperateFight: canOperate,
  };
}
