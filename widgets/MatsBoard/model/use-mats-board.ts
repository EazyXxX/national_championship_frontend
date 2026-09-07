'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { canAccessEventAdmin, useMe } from '@/entities/user';
import { useEvent } from '@/entities/event';
import {
  assignJudgeToMat,
  getJudgesByEvent,
  removeJudgeFromMat,
  useEventFights,
  useMatsByEvent,
  useMyMatsByEvent,
  type MatDto,
} from '@/entities/bracket';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { notify } from '@/shared/ui/notify';
import { ApiError } from '@/shared/api/http';
import { buildMatsWithFights } from './mat-fights';

/**
 * Корневой хук экрана ковров: доступ, данные, назначение судей и навигация к бою.
 */
export function useMatsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || '';

  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);

  const isJudge = Boolean(me?.isJudge);
  const canManage = canAccessEventAdmin(me, event);
  const seeAllMats = canManage;
  const canAccess = isJudge || canManage;
  const isAuth = Boolean(me);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push('/');
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  const ready = Boolean(eventId) && !meLoading && !eventLoading && canAccess;
  const allMatsQuery = useMatsByEvent(seeAllMats ? eventId : undefined);
  const myMatsQuery = useMyMatsByEvent(eventId, {
    enabled: ready && !seeAllMats,
  });
  const mats = seeAllMats ? allMatsQuery.data : myMatsQuery.data;
  const matsLoading = seeAllMats ? allMatsQuery.loading : myMatsQuery.loading;
  const matsError = seeAllMats ? allMatsQuery.error : myMatsQuery.error;
  const refetchMats = seeAllMats ? allMatsQuery.refetch : myMatsQuery.refetch;

  const { data: eventJudges } = useAsyncResource(
    () => getJudgesByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) && canManage },
  );

  const [judgesMatDialogOpen, setJudgesMatDialogOpen] = useState(false);
  const [selectedMat, setSelectedMat] = useState<MatDto | null>(null);
  const [selectedMatJudges, setSelectedMatJudges] = useState<string[]>([]);
  const [savingJudges, setSavingJudges] = useState(false);

  const {
    data: fights,
    loading: fightsLoading,
    error: fightsError,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && !meLoading && !eventLoading && canAccess,
  });

  const matsWithFights = useMemo(
    () => buildMatsWithFights(mats, fights),
    [mats, fights],
  );

  useEffect(() => {
    if (judgesMatDialogOpen && selectedMat) {
      const current = (mats || []).find((mat) => mat.id === selectedMat.id);
      setSelectedMatJudges(
        (current?.judges ?? selectedMat.judges ?? []).map((j) => j.judge.id),
      );
    }
  }, [judgesMatDialogOpen, selectedMat, mats]);

  const loading =
    meLoading || eventLoading || matsLoading || fightsLoading;
  const error = matsError || fightsError;

  const openFight = (fightId: string) => {
    router.push(`/admin/${eventId}/fights/${fightId}`);
  };

  const openMatJudgesDialog = (matId: string) => {
    const mat = (mats || []).find((item) => item.id === matId);
    if (!mat) return;
    setSelectedMat(mat);
    setSelectedMatJudges((mat.judges ?? []).map((j) => j.judge.id));
    setJudgesMatDialogOpen(true);
  };

  const toggleMatJudge = (judgeId: string) => {
    setSelectedMatJudges((current) =>
      current.includes(judgeId)
        ? current.filter((id) => id !== judgeId)
        : [...current, judgeId],
    );
  };

  const handleAssignJudgesToMat = async () => {
    if (!selectedMat) return;
    setSavingJudges(true);
    try {
      const current = (selectedMat.judges ?? []).map((j) => j.judge.id);
      for (const judgeId of selectedMatJudges) {
        if (!current.includes(judgeId)) {
          await assignJudgeToMat(selectedMat.id, judgeId);
        }
      }
      for (const judgeId of current) {
        if (!selectedMatJudges.includes(judgeId)) {
          await removeJudgeFromMat(selectedMat.id, judgeId);
        }
      }
      notify.success('Судьи назначены на ковёр');
      setJudgesMatDialogOpen(false);
      setSelectedMat(null);
      await refetchMats();
    } catch (error: unknown) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при назначении судей',
      );
    } finally {
      setSavingJudges(false);
    }
  };

  return {
    eventId,
    canManage,
    isAuth,
    canAccess,
    loading,
    error,
    matsWithFights,
    eventJudges: eventJudges ?? [],
    judgesMatDialogOpen,
    setJudgesMatDialogOpen,
    selectedMat,
    selectedMatJudges,
    savingJudges,
    openFight,
    openMatJudgesDialog,
    toggleMatJudge,
    handleAssignJudgesToMat,
  };
}
