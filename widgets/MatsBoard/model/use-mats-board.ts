"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { eventLockHeadline, useEventLocked } from "@/entities/event";
import {
  assignJudgeToMat,
  removeJudgeFromMat,
  useEventFights,
  useEventJudges,
  useJudgeEventAccess,
  useMatsByEvent,
  useMyMatsByEvent,
  type MatDto,
  type FightDto,
} from "@/entities/bracket";
import { notify } from "@/shared/ui/notify";
import { notifyApiError } from "@/shared/api/notifyError";
import {
  hideNavigationVeil,
  holdNavigationVeil,
  releaseNavigationVeil,
} from "@/shared/ui/navigation-veil";
import { openFightDesk } from "@/features/open-fight";
import { buildMatsWithFights } from "./mat-fights";

/**
 * Корневой хук экрана ковров: доступ, данные, назначение судей и навигация к бою.
 */
export function useMatsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";

  const access = useJudgeEventAccess(eventId);
  // Одна подписка на событие: гейт загрузки и блокировки.
  const { loading: eventLoading, lock } = useEventLocked(eventId);

  /**
   * Права на назначение судей и «вижу все ковры» — разные вещи: после
   * завершения соревнования назначать нельзя, но админ по-прежнему должен
   * видеть все ковры. Поэтому доступ к списку (`seesAllMats`) не выводится
   * из права на правку (`canManage`), иначе на закрытом событии админ видел
   * бы пустой экран «Мои ковры».
   */
  const canManage = access.isAdmin && !lock.resultsLocked;
  const seesAllMats = access.isAdmin;
  const canAccess = access.canAccessEvent;
  const isAuth = access.isAuth;

  useEffect(() => {
    if (access.loading || eventLoading) return;
    if (!isAuth) {
      router.push("/");
      return;
    }
    if (!canAccess) {
      router.push(access.isJudgeOnly ? "/admin" : "/");
    }
  }, [
    access.loading,
    access.isJudgeOnly,
    eventLoading,
    isAuth,
    canAccess,
    router,
  ]);

  const ready =
    Boolean(eventId) && !access.loading && !eventLoading && canAccess;
  const allMatsQuery = useMatsByEvent(seesAllMats ? eventId : undefined, {
    // Поллинг: админ назначил судью/создал ковёр — судья увидит за ≤10 с.
    refetchInterval: seesAllMats && eventId ? 10_000 : false,
  });
  const myMatsQuery = useMyMatsByEvent(eventId, {
    enabled: ready && !seesAllMats,
    refetchInterval: ready && !seesAllMats ? 10_000 : false,
  });
  const mats = seesAllMats ? allMatsQuery.data : myMatsQuery.data;
  const matsLoading = seesAllMats ? allMatsQuery.loading : myMatsQuery.loading;
  const matsError = seesAllMats ? allMatsQuery.error : myMatsQuery.error;
  const refetchMats = seesAllMats ? allMatsQuery.refetch : myMatsQuery.refetch;

  const { data: eventJudges } = useEventJudges(eventId, {
    enabled: Boolean(eventId) && canManage,
  });

  const [judgesMatDialogOpen, setJudgesMatDialogOpen] = useState(false);
  const [selectedMat, setSelectedMat] = useState<MatDto | null>(null);
  const [selectedMatJudges, setSelectedMatJudges] = useState<string[]>([]);
  const [initialMatJudges, setInitialMatJudges] = useState<string[]>([]);
  const [savingJudges, setSavingJudges] = useState(false);

  const {
    data: fights,
    loading: fightsLoading,
    error: fightsError,
    refetch: refetchFights,
  } = useEventFights(eventId, undefined, {
    enabled: ready,
    // Поллинг: судья закончил бой — админ и другие судьи увидят за ≤10 с.
    refetchInterval: ready ? 10_000 : false,
  });

  /** Повторная загрузка всего, что показывает экран ковров (кнопка «Повторить»). */
  const refetch = useCallback(async () => {
    await Promise.all([refetchMats(), refetchFights()]);
  }, [refetchMats, refetchFights]);

  const matsWithFights = useMemo(
    () => buildMatsWithFights(mats, fights),
    [mats, fights],
  );

  /** judgeId → имена других ковров, куда судья уже назначен */
  const otherMatNamesByJudgeId = useMemo(() => {
    const map = new Map<string, string[]>();
    const currentMatId = selectedMat?.id;
    for (const mat of mats ?? []) {
      if (mat.id === currentMatId) continue;
      for (const assignment of mat.judges ?? []) {
        const judgeId = assignment.judge.id;
        const names = map.get(judgeId) ?? [];
        names.push(mat.name);
        map.set(judgeId, names);
      }
    }
    return map;
  }, [mats, selectedMat?.id]);

  useEffect(() => {
    if (judgesMatDialogOpen && selectedMat) {
      const current = (mats || []).find((mat) => mat.id === selectedMat.id);
      const ids = (current?.judges ?? selectedMat.judges ?? []).map(
        (j) => j.judge.id,
      );
      setSelectedMatJudges(ids);
      setInitialMatJudges(ids);
    }
  }, [judgesMatDialogOpen, selectedMat, mats]);

  const loading =
    access.loading || eventLoading || matsLoading || fightsLoading;
  const error = matsError || fightsError;

  // Данные ковров готовы — снимаем переходную шторку (ставится в openFight/
  // openFightDesk при тапе «Судить» и в closeDesk при закрытии пульта). Пока
  // грузимся — держим (hold): скелетон не мелькает под шторкой.
  useEffect(() => {
    if (!loading) {
      hideNavigationVeil();
      return;
    }
    holdNavigationVeil();
    return () => releaseNavigationVeil();
  }, [loading]);

  const matJudgesDirty = useMemo(() => {
    if (selectedMatJudges.length !== initialMatJudges.length) return true;
    const initial = new Set(initialMatJudges);
    return selectedMatJudges.some((id) => !initial.has(id));
  }, [selectedMatJudges, initialMatJudges]);

  const openFight = (fightId: string) => {
    // На мобильных бой открывается сразу полноэкранным оверлеем — судья
    // начинает бой с первого тапа, без промежуточной страницы. Шторку ставит
    // openFightDesk синхронно, до навигации.
    openFightDesk(router, eventId, fightId);
  };

  /**
   * Может ли текущий пользователь вести этот бой — то же правило, что в пульте
   * боя (`canOperateFight`), чтобы карточка не предлагала «Судить» там, где
   * сервер ответит 403. Пока права не догрузились, доверяем кнопке: иначе карточка
   * на секунду мигнёт «бой ведёт другой судья» у своего судьи.
   */
  const canOperateFight = useCallback(
    (fight: FightDto | null | undefined) =>
      access.fightAccessLoading || access.canOperateFight(fight),
    [access],
  );

  const openMatJudgesDialog = (matId: string) => {
    const mat = (mats || []).find((item) => item.id === matId);
    if (!mat) return;
    const ids = (mat.judges ?? []).map((j) => j.judge.id);
    setSelectedMat(mat);
    setSelectedMatJudges(ids);
    setInitialMatJudges(ids);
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
    // Составы закрыты — страховка от гонки: диалог мог остаться открытым
    // с момента завершения или отмены соревнования.
    if (lock.resultsLocked) {
      notify.error(`${eventLockHeadline(lock)} — изменять состав судей нельзя`);
      return;
    }
    if (!selectedMat || !matJudgesDirty) return;
    setSavingJudges(true);
    try {
      const current = initialMatJudges;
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
      notify.success("Судьи назначены на ковёр");
      setJudgesMatDialogOpen(false);
      setSelectedMat(null);
      await refetchMats();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось назначить судей на ковёр");
    } finally {
      setSavingJudges(false);
    }
  };

  return {
    eventId,
    canManage,
    seesAllMats,
    /** Состояние события: подписи блокировок и причина закрытия. */
    lock,
    isAuth,
    canAccess,
    loading,
    error,
    refetch,
    matsWithFights,
    eventJudges: eventJudges ?? [],
    judgesMatDialogOpen,
    setJudgesMatDialogOpen,
    selectedMat,
    selectedMatJudges,
    setSelectedMatJudges,
    matJudgesDirty,
    savingJudges,
    otherMatNamesByJudgeId,
    openFight,
    canOperateFight,
    openMatJudgesDialog,
    toggleMatJudge,
    handleAssignJudgesToMat,
  };
}
