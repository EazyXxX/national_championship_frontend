"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { isPlatformAdmin, useMe } from "@/entities/user";
import {
  useJudgeEventAccess,
  type BracketParticipant,
} from "@/entities/bracket";
import { Lock } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useCallback,
} from "react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { BoardError } from "@/shared/ui/board-error";
import { Input } from "@/shared/ui/input";
import { Modal } from "@/shared/ui/modal";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import {
  setAppFullscreen,
  useAppFullscreenLayout,
  useDocumentFullscreen,
} from "@/shared/hooks/useDocumentFullscreen";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  Clock,
  Play,
  Square,
  Pause,
  PlayCircle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Undo2,
  X,
} from "lucide-react";
import {
  FIGHT_DESK_OVERLAY_MAX_WIDTH,
  fightDeskHref,
} from "@/features/open-fight";
import {
  hideNavigationVeil,
  holdNavigationVeil,
  releaseNavigationVeil,
  showNavigationVeil,
} from "@/shared/ui/navigation-veil";
import { FighterCard } from "./fighter-card";
import { FightResultView } from "./fight-result-view";
import { useFightDesk, type SideKey } from "../model/use-fight-desk";
import {
  JUDGE_DECISION_REASON_OTHER,
  JUDGE_DECISION_REASON_PRESETS,
} from "../model/fight-helpers";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

function fighterName(
  p: Pick<BracketParticipant, "firstName" | "lastName" | "middleName"> | null,
) {
  if (!p) return "Участник";
  return `${p.lastName} ${p.firstName}${p.middleName ? ` ${p.middleName}` : ""}`;
}

function shortName(
  p: Pick<BracketParticipant, "firstName" | "lastName"> | null,
) {
  if (!p) return "участник";
  return `${p.lastName} ${p.firstName}`;
}

type PendingTerminal =
  | { type: "stop" }
  | { type: "reopen" }
  | { type: "surrender"; side: SideKey }
  | { type: "injury"; side: SideKey }
  | { type: "dq"; side: SideKey };

function FightTimer({
  startTime,
  endTime,
  isRunning,
  isPaused,
  pausedAt,
  totalPausedDuration,
  compact = false,
  isCompleted = false,
  variant = "box",
}: {
  startTime: string | null | undefined;
  endTime?: string | null | undefined;
  isRunning: boolean;
  isPaused: boolean;
  pausedAt: string | null | undefined;
  totalPausedDuration: number | null | undefined;
  compact?: boolean;
  isCompleted?: boolean;
  /**
   * `inline` — узкая плашка для компактной шапки на телефоне, `caption` —
   * мелкая строка «время + статус» под названием категории.
   */
  variant?: "box" | "inline" | "caption";
}) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (!startTime) {
      setElapsed(0);
      return;
    }

    const computeElapsed = () => {
      const start = new Date(startTime).getTime();
      const paused = totalPausedDuration || 0;

      if (isCompleted) {
        const end = endTime ? new Date(endTime).getTime() : Date.now();
        return Math.max(0, Math.floor((end - start - paused * 1000) / 1000));
      }
      if (isPaused) {
        // Prefer pausedAt; if missing after reopen, fall back to last endTime.
        const pauseRef = pausedAt || endTime;
        if (pauseRef) {
          const pause = new Date(pauseRef).getTime();
          return Math.max(
            0,
            Math.floor((pause - start - paused * 1000) / 1000),
          );
        }
      }
      if (isRunning) {
        return Math.max(
          0,
          Math.floor((Date.now() - start - paused * 1000) / 1000),
        );
      }
      return 0;
    };

    setElapsed(computeElapsed());
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setElapsed(computeElapsed());
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [
    startTime,
    endTime,
    isRunning,
    isPaused,
    pausedAt,
    totalPausedDuration,
    isCompleted,
  ]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const timeLabel = formatTime(elapsed);
  const wideTime = timeLabel.length > 5;

  const shortStatus = isCompleted
    ? "Завершён"
    : isPaused
      ? "Пауза"
      : isRunning
        ? "Идёт"
        : "Не начат";

  // Мелкая подпись под названием категории в компактной шапке: одна строка,
  // чтобы не отнимать ширину у самого названия.
  if (variant === "caption") {
    return (
      <div className="flex items-center justify-center gap-1.5 leading-none">
        <span className="font-mono text-xs font-bold tabular-nums text-[var(--main-red)]">
          {timeLabel}
        </span>
        <span className="text-[9px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {shortStatus}
        </span>
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className="flex shrink-0 items-baseline gap-1.5 rounded-lg border border-gray-200 bg-white px-2 py-1 dark:border-gray-600 dark:bg-gray-900/70">
        <span className="font-mono text-lg font-bold leading-none tracking-tight text-[var(--main-red)] tabular-nums">
          {timeLabel}
        </span>
        <span className="text-[9px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {shortStatus}
        </span>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? `flex h-full min-h-[4.25rem] flex-col items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 py-1 shadow-sm dark:border-gray-600 dark:bg-gray-900/70 ${wideTime ? "min-w-[6.5rem]" : "min-w-[5.75rem]"}`
          : `flex h-full min-h-[4.75rem] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 shadow-sm dark:border-gray-600 dark:bg-gray-900/70 ${wideTime ? "min-w-[8rem]" : "min-w-[7rem]"}`
      }
    >
      <div
        className={
          compact
            ? `font-mono font-bold leading-none tracking-tight text-[var(--main-red)] tabular-nums ${wideTime ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`
            : `font-mono font-bold leading-none tracking-tight text-[var(--main-red)] tabular-nums ${wideTime ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"}`
        }
      >
        {timeLabel}
      </div>
      <div
        className={
          compact
            ? "mt-0.5 text-[9px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
            : "mt-1 text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
        }
      >
        {isCompleted
          ? "Бой завершён"
          : isPaused
            ? "Пауза"
            : isRunning
              ? "Бой идет"
              : "Бой не начат"}
      </div>
    </div>
  );
}

/** Шаги корректировки времени боя. */
const TIME_STEPS = [
  [
    { s: -1, label: "-1с" },
    { s: 1, label: "+1с" },
  ],
  [
    { s: -10, label: "-10с" },
    { s: 10, label: "+10с" },
  ],
  [
    { s: -60, label: "-1мин" },
    { s: 60, label: "+1мин" },
  ],
] as const;

/**
 * Управление боем. Место зависит от ориентации, потому что разный дефицит
 * места: в портрете снизу много свободной высоты, поэтому панель стоит
 * фиксированной полосой у нижнего края и попадает под большой палец; в альбоме
 * высоты всего ~330 px, а ширины в избытке, поэтому те же кнопки идут
 * пришвартованной полосой у правого края и высоту у карточек не отнимают.
 *
 * Набор, порядок и цвета кнопок в обеих ориентациях одинаковые: при повороте
 * меняется только место. Перетаскивания и запоминания позиции нет — полоса
 * пришвартована к краю и не перекрывает карточки.
 */
function FightControls({
  variant,
  isCompleted,
  canReopen,
  canUndo,
  canStart,
  canResume,
  canPause,
  canStop,
  startBlockedReason,
  requestingStop,
  updatingScores,
  canAdjustTime,
  /** Есть следующий бой — кнопка перехода живёт здесь, а не в шапке. */
  canGoNext,
  eventLocked,
  eventLockedReason,
  onStart,
  onResume,
  onPause,
  onStop,
  onUndo,
  onReopen,
  onAdjustTime,
  onNext,
}: {
  /** `bar` — полоса снизу (портрет), `strip` — полоса справа (альбом). */
  variant: "bar" | "strip";
  isCompleted: boolean;
  canReopen: boolean;
  canGoNext: boolean;
  /** Соревнование завершено — пульт только для чтения. */
  eventLocked: boolean;
  eventLockedReason: string;
  canUndo: boolean;
  canStart: boolean;
  canResume: boolean;
  canPause: boolean;
  canStop: boolean;
  startBlockedReason: string | null | undefined;
  requestingStop: boolean;
  updatingScores: boolean;
  canAdjustTime: boolean;
  onStart: () => void;
  onResume: () => void;
  onPause: () => void;
  onStop: () => void;
  onUndo: () => void;
  onReopen: () => void;
  onAdjustTime: (seconds: number) => void;
  onNext: () => void;
}) {
  const [timeOpen, setTimeOpen] = useState(false);
  const strip = variant === "strip";

  // Кнопки одинаковые: в полосе снизу места хватает и на подпись, в правой
  // полосе каждый пиксель ширины на счету — там только иконка.
  // Выключенная кнопка не растворяется прозрачностью: она получает свои, приглушённые
  // цвета. Иначе белый текст на цветном фоне при opacity-40 невозможно прочитать —
  // именно так пропадала подпись «Отмена», пока отменять было нечего.
  const actionBtn = cn(
    "flex items-center justify-center gap-1.5 font-semibold text-white shadow-sm transition-colors",
    "disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 disabled:shadow-none dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500",
    strip
      ? "h-11 w-11 shrink-0 rounded-full"
      : // Портрет: иконка сверху, подпись под ней — тогда текст не отнимает
        // ширину у иконки и влезает целиком даже на узком экране.
        "h-12 min-w-0 flex-1 flex-col gap-0 rounded-xl text-[11px] leading-none",
  );

  const label = (text: string) =>
    strip ? null : <span className="truncate">{text}</span>;

  return (
    <div
      className={cn(
        "fixed z-40 border-gray-200 bg-white/95 backdrop-blur dark:border-gray-700 dark:bg-zinc-900/95",
        strip
          ? // Правый край: высоту у карточек не отнимает, а в альбоме большой
            // палец как раз у правого края. Центрируем не по всему экрану, а по
            // области под шапкой: иначе на низком экране полоса залезала на неё.
            "right-0 top-[calc(50%+1.5rem)] flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-2xl border border-r-0 py-2 pl-1.5 pr-[max(0.375rem,env(safe-area-inset-right,0px))]"
          : // Нижний край: своя подложка и отступ от системной полоски «домой».
            "inset-x-0 bottom-0 flex flex-col gap-1 border-t px-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-1.5",
      )}
    >
      {/* Корректировка времени: в полосе снизу раскрывается над кнопками, в
          правой полосе — слева от неё. */}
      {timeOpen && !isCompleted ? (
        <div
          className={cn(
            "grid grid-cols-2 gap-1 rounded-xl bg-gray-800/95 p-1.5",
            strip ? "absolute right-full top-0 mr-1.5 w-[7.5rem]" : "w-full",
          )}
        >
          {TIME_STEPS.flat()
            .slice()
            .reverse()
            .map((item) => (
              <button
                key={item.label}
                type="button"
                className={cn(
                  "rounded-md py-1.5 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40",
                  item.s > 0
                    ? "bg-green-700 hover:bg-green-600"
                    : "bg-gray-600 hover:bg-gray-500",
                )}
                disabled={!canAdjustTime}
                onClick={() => onAdjustTime(item.s)}
              >
                {item.label}
              </button>
            ))}
        </div>
      ) : null}

      <div
        className={cn(
          "flex gap-1.5",
          strip ? "flex-col items-center" : "w-full items-stretch",
        )}
      >
        {isCompleted ? (
          <>
            {canReopen ? (
              <button
                type="button"
                aria-label="Отменить результат"
                title="Отменить результат"
                className={cn(actionBtn, "bg-amber-600 hover:bg-amber-700")}
                disabled={updatingScores}
                onClick={onReopen}
              >
                <RotateCcw className="h-5 w-5 shrink-0" />
                {label("Отменить результат")}
              </button>
            ) : null}
            {canGoNext ? (
              <button
                type="button"
                aria-label="Следующий бой"
                title="Следующий бой"
                className={cn(
                  actionBtn,
                  "bg-[var(--main-red)] hover:opacity-90",
                )}
                onClick={onNext}
              >
                <ArrowRight className="h-5 w-5 shrink-0" />
                {label("Следующий бой")}
              </button>
            ) : null}
          </>
        ) : (
          <>
            <button
              type="button"
              aria-label="Отмена последнего действия"
              title="Отмена последнего действия"
              className={cn(actionBtn, "bg-amber-600 hover:bg-amber-700")}
              disabled={!canUndo}
              onClick={onUndo}
            >
              <Undo2 className="h-5 w-5 shrink-0" />
              {label("Отмена")}
            </button>
            <button
              type="button"
              aria-label="Старт боя"
              title={
                eventLocked
                  ? eventLockedReason
                  : (startBlockedReason ?? "Старт боя")
              }
              className={cn(actionBtn, "bg-green-600 hover:bg-green-700")}
              disabled={!canStart}
              onClick={onStart}
            >
              <Play className="h-5 w-5 shrink-0" />
              {label("Старт")}
            </button>
            {canResume ? (
              <button
                type="button"
                aria-label="Возобновить"
                title="Возобновить"
                className={cn(
                  actionBtn,
                  "bg-green-600 hover:bg-green-700 max-sm:w-auto max-sm:px-3",
                )}
                onClick={onResume}
              >
                <PlayCircle className="h-5 w-5 shrink-0" />
                {label("Возобновить")}
              </button>
            ) : (
              <button
                type="button"
                aria-label="Пауза"
                title="Пауза"
                className={cn(actionBtn, "bg-yellow-600 hover:bg-yellow-700")}
                disabled={!canPause}
                onClick={onPause}
              >
                <Pause className="h-5 w-5 shrink-0" />
                {label("Пауза")}
              </button>
            )}
            <button
              type="button"
              aria-label="Корректировка времени"
              title="Корректировка времени"
              className={cn(
                actionBtn,
                timeOpen
                  ? "bg-gray-900 hover:bg-gray-800"
                  : "bg-gray-600 hover:bg-gray-500",
              )}
              disabled={!canAdjustTime}
              onClick={() => setTimeOpen((open) => !open)}
            >
              <Clock className="h-5 w-5 shrink-0" />
              {label("Время")}
            </button>
            <button
              type="button"
              aria-label="Стоп"
              title="Стоп"
              className={cn(actionBtn, "bg-red-600 hover:bg-red-700")}
              disabled={!canStop || requestingStop}
              onClick={onStop}
            >
              <Square className="h-5 w-5 shrink-0" />
              {label("Стоп")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Сколько пультов боя смонтировано прямо сейчас. Нужен, чтобы отличить
 * StrictMode-перемонтирование эффектов (и переход «следующий бой») от реального
 * ухода с экрана боя: в первых двух случаях нативный фуллскрин гасить нельзя —
 * иначе бой открывается обычной страницей, а разворачивается только по кнопке.
 */
let mountedDesks = 0;

export default function JudgeFightPage({
  /**
   * Подсказка от серверной страницы: запрос пришёл с телефона (см.
   * app/admin/[id]/fights/[fightId]/page.tsx). На сервере ни ширину, ни тип
   * указателя не измерить, поэтому без неё первый кадр рисовался обычной
   * страницей в обвязке админки, с большой шапкой и с кнопкой «Свернуть»,
   * которой на телефоне быть не должно.
   */
  initialMobile = false,
}: {
  initialMobile?: boolean;
} = {}) {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlFullscreen = searchParams?.get("fullscreen") === "1";
  const documentFullscreen = useDocumentFullscreen();
  const appFullscreen = useAppFullscreenLayout();
  // Источник истины для оверлея — URL (?fullscreen=1): он переживает клиентский
  // переход из списка ковров/боёв, а модульный флаг — нет (в dev StrictMode
  // эффекты монтируются дважды, и флаг успевал сброситься).
  const eventId = (params?.id as string) || "";
  const fightId = (params?.fightId as string) || "";
  const { me, loading: meLoading } = useMe();
  const access = useJudgeEventAccess(eventId);

  const user = me;
  const isJudge = Boolean(user?.isJudge);
  const isAuth = Boolean(user);
  const roleCanOperate = isJudge || isPlatformAdmin(user);

  // Судью боя проставляет сам сервер на старте (resolveJudgeForStart берёт
  // активного судью, запустившего бой). Отдельный PATCH /fights/:id/judge
  // доступен только администратору, поэтому вызывать его с пульта судьи
  // бессмысленно — он всегда отвечал 403.
  const fightDesk = useFightDesk(fightId, eventId);
  const rootRef = useRef<HTMLDivElement>(null);
  /** Начало жеста для свайпа по карточке (портрет). */
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [pending, setPending] = useState<PendingTerminal | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [requestingStop, setRequestingStop] = useState(false);
  const [decisionReasonPreset, setDecisionReasonPreset] = useState("");
  // На телефоне в портрете видно только один угол — какой именно, выбирает
  // судья табом над карточкой (или свайпом).
  const [activeSide, setActiveSide] = useState<SideKey>("P1");

  // Телефон в портрете — единственная раскладка, где углы идут друг под
  // другом; в альбоме и на планшете — рядом.
  const isPhonePortrait = useMediaQuery(
    "(max-width: 767px) and (orientation: portrait)",
  );
  // Бой открывается оверлеем на всей «узкой» ширине (см. openFightDesk и
  // FIGHT_DESK_OVERLAY_MAX_WIDTH) — значит и разворачиваться на весь экран он
  // обязан на той же ширине, а не только на телефоне: иначе диплинк/refresh
  // без `?fullscreen=1` (и планшет 768–1023px) оставлял экран боя в потоке
  // админ-обвязки, и её шапка перекрывала карточки бойцов.
  const isOverlayViewport = useMediaQuery(
    `(max-width: ${FIGHT_DESK_OVERLAY_MAX_WIDTH}px)`,
  );
  // Компактная шапка: узкий экран или низкий вьюпорт (телефон в альбоме).
  // В альбоме ширина «планшетная», а высота — как у телефона, поэтому одной
  // ширины для этой проверки мало.
  const isCompactDesk =
    useMediaQuery("(max-width: 767px), (max-height: 520px)") || initialMobile;
  // Тач-устройство (телефон, планшет). Кнопки «Свернуть / Полный экран» там быть
  // не должно: бой и так всегда полноэкранная модалка, сворачивать раскладку
  // некуда, а нативный фуллскрин выходит системным жестом. На настольном
  // браузере с узким окном переключатель остаётся — там он осмыслен. Подсказка
  // с сервера нужна, чтобы кнопка не мелькнула до гидратации.
  const isTouchPrimary =
    useMediaQuery("(hover: none) and (pointer: coarse)") || initialMobile;
  // На «узкой» ширине отдельной страницы боя нет вовсе: там экран боя — всегда
  // полноэкранная модалка (см. openFightDesk и FIGHT_DESK_OVERLAY_MAX_WIDTH).
  // Одного URL для этого мало: он теряется при выходе из нативного фуллскрина
  // жестом и при заходе по прямой ссылке, и экран боя оставался в потоке
  // админ-обвязки — «растянулся, но не на весь экран».
  // На узком вьюпорте бой всегда оверлей. Серверная подсказка добавляется к
  // медиазапросу: до гидратации он ещё неизвестен, и первый кадр на телефоне
  // успевал мигнуть обычной страницей.
  const overlayViewport = isOverlayViewport || initialMobile;
  const isFullscreen = urlFullscreen || appFullscreen || overlayViewport;
  // На телефоне шапка — всегда узкая полоска: место на экране нужно карточкам
  // бойцов, а не заголовкам. Раскрывашки с данными там больше нет — время со
  // статусом видно мелко под категорией, счёт — на самих карточках, а кнопки боя
  // (старт/пауза/стоп, отмена, корректировка времени) живут в плавающей панели
  // справа.

  // Бой открыли оверлеем из списка (см. features/open-fight)? Тогда «назад»
  // должно закрывать его, возвращая список на то же место. Состояние выводим из
  // URL уже при первом рендере: эффект после отрисовки успевал показать на
  // первом кадре «К коврам» вместо «Закрыть».
  const [openedAsOverlay, setOpenedAsOverlay] = useState(urlFullscreen);

  const fightAllowed =
    access.isAdmin ||
    (access.isJudgeOnly &&
      access.assignedToEvent &&
      access.canAccessFight(fightDesk.fight));

  const accessReady =
    !meLoading &&
    !access.fightAccessLoading &&
    !(fightDesk.loading && !fightDesk.fight);

  // Пульт готов показать контент (бой загружен или понятная ошибка/редирект)
  // — отпускаем удержание и снимаем переходную шторку из openFightDesk/
  // closeDesk. Пока пульт грузится — держим шторку (hold), чтобы скрыть кадры
  // глобального скрытия шторки при смене маршрута и loader-кадр. Раньше
  // нельзя: loader вскрыл бы переход; позже — лишние сотни мс ожидания.
  useEffect(() => {
    if (accessReady) {
      hideNavigationVeil();
      return;
    }
    holdNavigationVeil();
    return () => releaseNavigationVeil();
  }, [accessReady]);

  const syncFullscreenUrl = useCallback(
    (next: boolean) => {
      const basePath = `/admin/${eventId}/fights/${fightId}`;
      const hasParam = searchParams?.get("fullscreen") === "1";
      if (next && !hasParam) {
        router.replace(`${basePath}?fullscreen=1`, { scroll: false });
      } else if (!next && hasParam) {
        router.replace(basePath, { scroll: false });
      }
    },
    [eventId, fightId, router, searchParams],
  );

  const requestFullscreen = useCallback(async () => {
    if (document.fullscreenElement) return;
    // Fullscreen the document root so portaled modals (Stop confirm, etc.)
    // stay visible — portals render under <body>, outside FightDesk's node.
    await document.documentElement.requestFullscreen();
  }, []);

  const openedAsOverlayRef = useRef(urlFullscreen);
  useEffect(() => {
    // Параметр появляется и при открытии оверлеем из списка, и когда судья
    // сам разворачивает экран — в обоих случаях закрывать логично возвратом.
    if (urlFullscreen) {
      openedAsOverlayRef.current = true;
      setOpenedAsOverlay(true);
    }
  }, [urlFullscreen]);

  // Раскладку разворачиваем ДО первой отрисовки. Эффект после отрисовки
  // оставлял на первом кадре обычную страницу внутри админ-обвязки (её шапка
  // перекрывала карточки бойцов) — экран боя открывался «не на весь экран» и
  // разворачивался только после перерисовки или по кнопке.
  const wantFullscreenLayout = urlFullscreen || overlayViewport;
  useLayoutEffect(() => {
    if (wantFullscreenLayout) setAppFullscreen(true);
  }, [wantFullscreenLayout]);

  // Пока экран боя открыт на узком вьюпорте, держим полноэкранный оверлей
  // включённым: и модульный флаг (по нему админ-обвязка убирает шапку, сайдбар
  // и футер), и `?fullscreen=1` в URL — чтобы refresh и возврат «назад» не
  // роняли раскладку. На широком экране (планшет/десктоп в ландшафте) свернуть
  // можно — там оверлей переключает кнопка «Свернуть».
  // На узком вьюпорте оверлей — единственная раскладка, поэтому флаг держим
  // включённым (в том числе если судья вышел из нативного фуллскрина жестом или
  // системной нотификацией): шапка и сайдбар админки не должны возвращаться
  // поверх карточек. URL доводим здесь же — на раскладку он не влияет, а
  // router.replace в layout-эффекте — лишняя работа в момент коммита.
  useEffect(() => {
    if (!overlayViewport) return;
    setAppFullscreen(true);
    syncFullscreenUrl(true);
  }, [overlayViewport, appFullscreen, syncFullscreenUrl]);

  const exitFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) return;
    await document.exitFullscreen();
  }, []);

  /**
   * Нативный фуллскрин отдельно от раскладки: на телефоне раскладка и так
   * полноэкранный оверлей, а вот панель браузера убирает только Fullscreen API,
   * и только по явному жесту. Кнопка в шапке — как раз этот жест.
   */
  const toggleNativeFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await requestFullscreen();
      }
    } catch {
      /* браузер не умеет или запрос отклонён — останется оверлей приложения */
    }
  }, [requestFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      try {
        await exitFullscreen();
      } catch {
        /* ignore */
      }
      setAppFullscreen(false);
      syncFullscreenUrl(false);
      return;
    }

    // Apply FS layout before the browser paints the expanded surface.
    setAppFullscreen(true);
    syncFullscreenUrl(true);
    try {
      await requestFullscreen();
    } catch {
      // Native FS unavailable — keep app fullscreen via layout flag + URL.
    }
  }, [isFullscreen, requestFullscreen, exitFullscreen, syncFullscreenUrl]);

  /**
   * Закрыть бой — всегда к списку ковров, заменой записи истории.
   *
   * Уход с экрана боя — именно замена записи истории, а не новый шаг: закрытый
   * бой не должен оставаться за коврами, иначе «назад» открывает его снова.
   * Раньше оверлей закрывался `router.back()` — на телефоне, открытом из списка
   * событий, он возвращал туда, а не к коврам, и судья терял единственный вход
   * в судейство. Явный маршрут к коврам делает выход одинаковым на любом
   * устройстве и из любой точки входа (список боёв, список событий, диплинк).
   */
  const closeDesk = useCallback(() => {
    // Шторка до смены маршрута: закрывает кадры перехода — «голый» список без
    // обвязки после удаления пульта из дерева и его loader-кадр. Снимёт её сам
    // список ковров, когда данные будут готовы (см. MatsBoard).
    // Заморозку не включаем: если блокировка ещё активна с перехода «вперёд»,
    // шторка снимет её сама и вернёт сохранённую позицию списка.
    showNavigationVeil();
    router.replace(`/admin/${eventId}/mats`);
  }, [router, eventId]);

  /**
   * Переход к следующему бою — заменой записи истории, а не push.
   *
   * Смена боя идёт внутри одной сессии судейства, поэтому копить в истории уже
   * закрытые бои незачем: иначе «назад» после нескольких боёв листал бы цепочку
   * закрытых пультов вместо выхода к спискам. replace держит стек чистым.
   */
  const openNextFight = useCallback(
    (nextFightId: string) => {
      router.replace(fightDeskHref(eventId, nextFightId, openedAsOverlay));
    },
    [eventId, openedAsOverlay, router],
  );

  const wasDocumentFullscreen = useRef(false);

  useEffect(() => {
    if (documentFullscreen && !wasDocumentFullscreen.current) {
      setAppFullscreen(true);
      syncFullscreenUrl(true);
    } else if (!documentFullscreen && wasDocumentFullscreen.current) {
      // Выход из нативного фуллскрина (жест, нотификация, поворот) не должен
      // ронять оверлей судейства — бой идёт, экран остаётся развёрнутым.
      // Явно закрывает бой только кнопка «Закрыть».
      if (!openedAsOverlayRef.current) {
        setAppFullscreen(false);
        syncFullscreenUrl(false);
      }
    }
    wasDocumentFullscreen.current = documentFullscreen;
  }, [documentFullscreen, syncFullscreenUrl]);

  // Диплинк, refresh или открытие оверлеем из списка (?fullscreen=1) — экран
  // сразу развёрнут. Флаг выводим из URL, а не ставим один раз за монтирование:
  // в dev StrictMode эффекты монтируются дважды, и одноразовый ref оставлял
  // экран свёрнутым (нативный запрос просим только если фуллскрина ещё нет).
  useEffect(() => {
    if (!urlFullscreen) return;
    if (!document.fullscreenElement) {
      void requestFullscreen().catch(() => {
        /* браузеру нужен жест — останется оверлей приложения */
      });
    }
  }, [urlFullscreen, requestFullscreen]);

  useEffect(() => {
    mountedDesks += 1;
    return () => {
      mountedDesks -= 1;
      // Раскладку и нативный фуллскрин гасим только когда с экрана боя реально
      // ушли — и на следующем тике.
      // В dev-режиме StrictMode перемонтирует эффекты сразу после монтирования,
      // и прежний безусловный `exitFullscreen()` в этот же момент отбирал
      // фуллскрин, полученный по тапу: экран открывался обычной страницей, а
      // развернуть его можно было только кнопкой. Тот же таймер безопасен и для
      // перехода «следующий бой» — новый пульт успевает смонтироваться
      // (счётчик снова больше нуля), и фуллскрин не сбрасывается.
      window.setTimeout(() => {
        if (mountedDesks > 0) return;
        setAppFullscreen(false);
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      }, 0);
    };
  }, []);

  useEffect(() => {
    if (!accessReady) return;
    if (!isAuth || !roleCanOperate) {
      router.push("/");
      return;
    }
    if (access.isJudgeOnly && !access.assignedToEvent) {
      router.push("/admin");
      return;
    }
    if (fightDesk.fight && !fightAllowed) {
      router.push(eventId ? `/admin/${eventId}/mats` : "/admin");
    }
  }, [
    accessReady,
    isAuth,
    roleCanOperate,
    access.isJudgeOnly,
    access.assignedToEvent,
    fightDesk.fight,
    fightAllowed,
    eventId,
    router,
  ]);

  // Оболочка экрана боя — одна для всех состояний (загрузка, ошибка, сам пульт).
  // В полноэкранном режиме это слой на весь видимый экран, а не страница в
  // потоке админ-обвязки: иначе на телефоне бой сначала рисовался обычной
  // страницей со спиннером и лишь потом разворачивался.
  const shellClass = cn(
    "flex flex-col bg-gray-50 dark:bg-zinc-900",
    isFullscreen
      ? // `h-dvh max-h-dvh`, а не только `inset-0`: на телефоне с нижней
        // адресной строкой (Chrome, `resizes-visual`) `inset-0` растягивает
        // слой на «большой» вьюпорт, и нижняя карточка с кнопками очков
        // уходила под панель браузера. `dvh` следует за реальной высотой.
        "fixed inset-0 z-50 h-dvh max-h-dvh overflow-hidden"
      : // На телефоне скроллится документ: собственный `overflow-y-auto` здесь
        // делал корень скролл-контейнером, и залипающая шапка переставала
        // залипать. От `lg` контейнер снова ограничен по высоте.
        "lg:max-h-[calc(100dvh-3rem)] lg:overflow-hidden",
  );

  if (meLoading || access.fightAccessLoading) {
    return (
      <div
        className={cn(
          shellClass,
          "items-center justify-center",
          !isFullscreen && "min-h-screen",
        )}
      >
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !roleCanOperate) return null;
  if (access.isJudgeOnly && !access.assignedToEvent) return null;
  if (fightDesk.fight && !fightAllowed) return null;

  if (fightDesk.loading && !fightDesk.fight) {
    return (
      <div
        className={cn(
          shellClass,
          "items-center justify-center",
          !isFullscreen && "min-h-screen",
        )}
      >
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if ((fightDesk.error && !fightDesk.fight) || !fightDesk.fight) {
    return (
      <div
        className={cn(
          shellClass,
          "items-center justify-center p-4",
          !isFullscreen && "min-h-screen",
        )}
      >
        {fightDesk.error ? (
          <BoardError
            error={fightDesk.error}
            fallback="Не удалось загрузить бой."
            onRetry={fightDesk.refetchFight}
          />
        ) : (
          <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
            <p>Бой не найден</p>
          </div>
        )}
        <Button
          onClick={() => router.replace(`/admin/${eventId}/mats`)}
          className="mt-4"
          variant="outline"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Вернуться к коврам
        </Button>
      </div>
    );
  }

  const {
    fight,
    nextFight,
    categoryLabel,
    updatingScores,
    decisionOpen,
    decisionReason,
    submittingDecision,
    isFightRunning,
    isFightPaused,
    canStart,
    startBlockedReason,
    canStop,
    canPause,
    canResume,
    canEditScores,
    canUndo,
    canReopen,
    eventLocked,
    eventLockedLabel,
    eventLockedReason,
    eventNotStarted,
    eventNotStartedLabel,
    eventNotStartedReason,
    foreignJudgeReason,
    foreignJudgeLabel,
    isScoreDraw,
    handleStartFight,
    handleStopFight,
    handleRequestStop,
    handleEnsurePaused,
    handleSubmitDecision,
    handleAddTime,
    handlePauseFight,
    handleResumeFight,
    handleAdjustScore,
    handleSurrender,
    handleInjury,
    handleDisqualification,
    handleAdjustPenalty,
    handleUndo,
    handleReopen,
    setDecisionOpen,
  } = fightDesk;

  // Стоп — единственная кнопка, которая сначала проверяет блокировки и при
  // ничейном счёте открывает решение судьи. Живёт в шапке и в мобильной
  // панели, поэтому вынесена из разметки.
  const handleStopClick = () => {
    void (async () => {
      if (requestingStop) return;
      setRequestingStop(true);
      try {
        const ok = await handleRequestStop();
        if (!ok) return;
        if (isScoreDraw) {
          fightDesk.setDecisionReason("");
          setDecisionReasonPreset("");
          fightDesk.setDecisionOpen(true);
        } else {
          setPending({ type: "stop" });
        }
      } finally {
        setRequestingStop(false);
      }
    })();
  };

  /**
   * Данные угла — их берут и карточка, и таб переключателя: красный и синий
   * описываются одним кодом.
   */
  const sideInfo = (side: SideKey) => {
    const isP1 = side === "P1";
    return {
      isP1,
      participant: isP1 ? fight.participant1 : fight.participant2,
      opponent: isP1 ? fight.participant2 : fight.participant1,
      score: (isP1 ? fight.participant1Score : fight.participant2Score) ?? 0,
      penalty:
        (isP1 ? fight.participant1Penalty : fight.participant2Penalty) ?? 0,
      opponentSubmission: isP1
        ? fight.participant2Submission
        : fight.participant1Submission,
    };
  };

  /** Досрочный исход требует паузы боя — одинаково для обоих углов. */
  const requestOutcome = (
    side: SideKey,
    type: "surrender" | "injury" | "dq",
  ) => {
    void (async () => {
      const ok = await handleRequestStop();
      if (!ok) return;
      setPending({ type, side });
    })();
  };

  // В альбоме на телефоне карточка идёт в плотном виде: там всего ~340 px высоты,
  // и обычный вид туда не влезает — приходилось бы листать. Кнопки при этом
  // остаются того же размера, меняются только промежутки.
  const denseCard = isCompactDesk && !isPhonePortrait;
  // Крупные имена — там, где карточка стоит во всю ширину/высоту: в портрете и
  // на планшете с десктопом; в плотном альбоме имя компактное.
  const largeCardNames = isFullscreen && (isPhonePortrait || !isCompactDesk);
  // Победитель определён — у одного угла появляется бейдж (+24 px). Держим место
  // под него и у второго угла, чтобы строки кнопок у красного и синего стояли на
  // одной высоте. До определения победителя резерва нет — пустой полосы нет.
  const reserveOutcomeRow =
    fight.status === "COMPLETED" || Boolean(fight.winner);
  // Панели управления нечего показывать: бой завершён, результат уже нельзя
  // пересмотреть и следующего боя нет — пустая полоса только закрывала бы карточку.
  const showControls =
    fight.status !== "COMPLETED" || canReopen || Boolean(nextFight);

  // Режим просмотра на заблокированном пульте (соревнование завершено):
  // только итог — счёт, победитель, причина решения. Ни карточек с кнопками,
  // ни табов углов, ни панели управления. У незавершённого боя показываем
  // тот же экран с пометкой, что результат не зафиксирован.
  const showResultView = eventLocked;

  /** Карточка угла в натуральном размере — не масштабируется и не ужимается. */
  const renderFighterCard = (side: SideKey) => {
    const info = sideInfo(side);
    return (
      <FighterCard
        participant={info.participant}
        side={info.isP1 ? "left" : "right"}
        score={info.score}
        penalty={info.penalty}
        isWinner={fight.winner?.id === info.participant?.id}
        isLoser={
          fight.status === "COMPLETED" &&
          Boolean(fight.winner) &&
          fight.winner?.id !== info.participant?.id
        }
        opponentSubmission={info.opponentSubmission}
        judgeDecisionReason={fight.judgeDecisionReason}
        canEditScores={canEditScores}
        updatingScores={updatingScores}
        onAdjustScore={(delta) => handleAdjustScore(side, delta)}
        onAdjustPenalty={(delta) => handleAdjustPenalty(side, delta)}
        onSurrender={() => requestOutcome(side, "surrender")}
        onInjury={() => requestOutcome(side, "injury")}
        onDisqualification={() => requestOutcome(side, "dq")}
        opponent={info.opponent}
        largeNames={largeCardNames}
        dense={denseCard}
        reserveOutcomeRow={reserveOutcomeRow}
      />
    );
  };

  /** Таб угла: имя и счёт видны всегда, даже когда показан другой угол. */
  const renderSideTab = (side: SideKey) => {
    const info = sideInfo(side);
    const active = activeSide === side;
    return (
      <button
        key={side}
        type="button"
        onClick={() => setActiveSide(side)}
        aria-pressed={active}
        className={cn(
          "flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors",
          active
            ? info.isP1
              ? "border-transparent bg-[var(--main-red)] text-white"
              : "border-transparent bg-[var(--main-blue)] text-white"
            : "border-gray-200 bg-white dark:border-gray-700 dark:bg-zinc-900",
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-sm font-semibold",
            !active &&
              (info.isP1
                ? "text-[var(--main-red)]"
                : "text-[var(--main-blue)]"),
          )}
        >
          {shortName(info.participant)}
        </span>
        <span className="shrink-0 text-lg font-bold tabular-nums text-gray-900 dark:text-gray-100">
          {info.score}
        </span>
      </button>
    );
  };

  const switchSide = () =>
    setActiveSide((side) => (side === "P1" ? "P2" : "P1"));

  /**
   * Свайп по карточке меняет угол. Слушаем и touch-, и pointer-события: на
   * телефоне браузер отдаёт горизонтальный жест как прокрутку и вместо
   * `pointerup` присылает `pointercancel` — переключение терялось. Touch-события
   * приходят всегда, а по мыши (узкое окно на десктопе) работает pointer; чтобы
   * жест не сработал дважды, pointer-обработчики игнорируют `pointerType: touch`.
   */
  const beginSwipe = (x: number, y: number) => {
    swipeStart.current = { x, y };
  };

  const finishSwipe = (x: number, y: number) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = x - start.x;
    const dy = y - start.y;
    // Тап по кнопке начисления (короткое касание) и вертикальная прокрутка угол
    // не переключают: нужен заметный горизонтальный жест.
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
    switchSide();
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) beginSwipe(touch.clientX, touch.clientY);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    if (touch) finishSwipe(touch.clientX, touch.clientY);
  };

  const onPointerDownSwipe = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return; // тач уже обрабатывают touch-события
    beginSwipe(e.clientX, e.clientY);
  };

  const onPointerUpSwipe = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    finishSwipe(e.clientX, e.clientY);
  };

  const confirmCopy = (() => {
    if (!pending) return null;
    const red = shortName(fight.participant1);
    const blue = shortName(fight.participant2);
    if (pending.type === "stop") {
      return {
        title: "Завершить бой?",
        description:
          "Таймер на паузе. Отмена оставит бой на паузе — можно возобновить. Подтверждение зафиксирует результат по очкам.",
        confirmLabel: "Завершить",
        cancelLabel: "Отмена",
      };
    }
    if (pending.type === "reopen") {
      return {
        title: "Отменить результат боя?",
        description:
          "Победитель будет снят со следующего боя в сетке. Текущий бой вернётся в паузу — можно изменить счёт или исход. Нельзя, если следующий бой уже начат или сыгран.",
        confirmLabel: "Отменить результат",
        cancelLabel: undefined as string | undefined,
      };
    }
    const target = pending.side === "P1" ? red : blue;
    const winner = pending.side === "P1" ? blue : red;
    if (pending.type === "surrender") {
      return {
        title: `Сдача: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: "Подтвердить сдачу",
        cancelLabel: undefined as string | undefined,
      };
    }
    if (pending.type === "injury") {
      return {
        title: `Травма: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: "Подтвердить травму",
        cancelLabel: undefined as string | undefined,
      };
    }
    return {
      title: `Дисквалификация: ${target}?`,
      description: `Бой будет завершён. Победитель — ${winner}.`,
      confirmLabel: "Подтвердить дисквалификацию",
      cancelLabel: undefined as string | undefined,
    };
  })();

  const runPending = async () => {
    if (!pending) return;
    setConfirming(true);
    try {
      if (pending.type === "stop") await handleStopFight();
      else if (pending.type === "reopen") await handleReopen();
      else if (pending.type === "surrender")
        await handleSurrender(pending.side);
      else if (pending.type === "injury") await handleInjury(pending.side);
      else await handleDisqualification(pending.side);
      setPending(null);
    } catch {
      /* ошибка уже показана notify */
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div ref={rootRef} className={shellClass}>
      <header
        style={
          isFullscreen
            ? {
                // В полноэкранном режиме шапка идёт от самого верха экрана,
                // поэтому её надо отодвинуть от системной строки состояния и
                // от скруглений по бокам (на iPhone в альбоме вырез слева),
                // иначе кнопки уходят под них. На Android/iPhone без вырезов
                // env(...) равно нулю и действуют обычные отступы.
                paddingTop: "max(0.625rem, env(safe-area-inset-top))",
                paddingLeft: "max(1rem, env(safe-area-inset-left))",
                paddingRight: "max(1rem, env(safe-area-inset-right))",
              }
            : undefined
        }
        className={cn(
          "shrink-0 border-b px-4 sm:px-5",
          // В альбоме каждая строка высоты на счету — шапку поджимаем, там и
          // так стоит только полоска (закрыть, категория со временем, следующая
          // запись): 44 px вместо 52.
          isCompactDesk && !isPhonePortrait ? "py-1.5" : "py-2.5",
          isFullscreen
            ? "border-gray-200/80 dark:border-gray-700/80"
            : "border-gray-200/70 dark:border-gray-700/60",
          // Компактная полоска всегда на виду: время со статусом и переход к
          // следующему бою судья не должен искать прокруткой.
          !isFullscreen &&
            isCompactDesk &&
            // Непрозрачный фон: под липкой шапкой не должно просвечивать
            // содержимое — иначе судья не читает ни шапку, ни карточку.
            "sticky top-0 z-30 bg-gray-50 shadow-sm dark:bg-zinc-900",
        )}
      >
        {/* Свёрнутая шапка телефона: одна полоска — закрыть, категория (под ней
            мелко время со статусом), развернуть. Не отъедает место у карточек. */}
        {isCompactDesk ? (
          <div className="flex items-center gap-2">
            <Button
              onClick={closeDesk}
              variant="ghost"
              size="sm"
              aria-label={openedAsOverlay ? "Закрыть" : "К коврам"}
              className="h-8 shrink-0 px-2 text-gray-500 dark:text-gray-400"
            >
              {openedAsOverlay ? (
                <X className="h-4 w-4" />
              ) : (
                <ArrowLeft className="h-4 w-4" />
              )}
            </Button>
            {/* Время со статусом ушло под название категории мелкой строкой:
                плашка справа отнимала у названия всю ширину, а название в
                альбоме длинное («Категория · вес · Финал»). */}
            <div className="min-w-0 flex-1 text-center">
              <p className="truncate text-xs text-muted-foreground">
                {categoryLabel}
                {fight.isFinal ? " · Финал" : ""}
              </p>
              {eventLocked || eventNotStarted || foreignJudgeLabel ? (
                <p className="flex items-center justify-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  <Lock className="h-3 w-3 shrink-0" />
                  {eventLocked
                    ? eventLockedLabel
                    : eventNotStarted
                      ? eventNotStartedLabel
                      : foreignJudgeLabel}
                </p>
              ) : (
                <FightTimer
                  startTime={fight.actualStartTime}
                  endTime={fight.actualEndTime}
                  isRunning={isFightRunning}
                  isPaused={isFightPaused}
                  pausedAt={fight.pausedAt}
                  totalPausedDuration={fight.totalPausedDuration}
                  variant="caption"
                  isCompleted={fight.status === "COMPLETED"}
                />
              )}
            </div>
            {/* Кнопка «Свернуть / Полный экран» — только настольный браузер и только когда есть что управлять */}
            {!isTouchPrimary && !showResultView && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={
                  documentFullscreen
                    ? "Выйти из полноэкранного режима"
                    : "Развернуть окно на весь экран"
                }
                className="h-8 shrink-0 px-2 text-gray-500 dark:text-gray-400"
                onClick={() => void toggleNativeFullscreen()}
              >
                {documentFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex shrink-0 flex-col items-stretch gap-1">
                <Button
                  onClick={closeDesk}
                  variant="ghost"
                  size="sm"
                  className="h-8 justify-start px-2 text-gray-500 dark:text-gray-400"
                >
                  {openedAsOverlay ? (
                    <X className="h-4 w-4 sm:mr-1.5" />
                  ) : (
                    <ArrowLeft className="h-4 w-4 sm:mr-1.5" />
                  )}
                  <span className="hidden sm:inline">
                    {openedAsOverlay ? "Закрыть" : "К коврам"}
                  </span>
                </Button>

                {fight.status === "COMPLETED" && nextFight ? (
                  <Button
                    onClick={() => openNextFight(nextFight.id)}
                    size="sm"
                    className="h-8 justify-start bg-[var(--main-red)] px-2.5 text-white hover:bg-[var(--main-red)] hover:opacity-90"
                  >
                    Следующий бой
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                ) : null}
              </div>

              <div className="min-w-0 flex-1 px-2">
                <p className="truncate text-center text-xs text-muted-foreground sm:text-sm">
                  {categoryLabel}
                  {fight.isFinal ? " · Финал" : ""}
                </p>
                {eventLocked || eventNotStarted || foreignJudgeReason ? (
                  <p className="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    {eventLocked
                      ? eventLockedReason
                      : eventNotStarted
                        ? eventNotStartedReason
                        : foreignJudgeReason}
                  </p>
                ) : null}
              </div>

              {/* Кнопка «Свернуть / Полный экран» — только настольный браузер: на
                телефоне она не нужна (раскладка всегда модалка), а на iPad/
                Android в фуллскрин входит сам браузер по тапу. */}
              {!isTouchPrimary && !showResultView && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleFullscreen}
                  className="mt-0.5 h-8 shrink-0 gap-1.5 border-gray-300 px-3 dark:border-gray-600"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? "Свернуть" : "Полный экран"}
                  </span>
                </Button>
              )}
            </div>

            {!showResultView && (
              <div
                className={cn(
                  "items-stretch",
                  isFullscreen
                    ? "mt-6 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4"
                    : "mt-5 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3",
                )}
              >
                <div className="hidden min-w-0 sm:block" aria-hidden />

                <div className="flex justify-center">
                  <FightTimer
                    startTime={fight.actualStartTime}
                    endTime={fight.actualEndTime}
                    isRunning={isFightRunning}
                    isPaused={isFightPaused}
                    pausedAt={fight.pausedAt}
                    totalPausedDuration={fight.totalPausedDuration}
                    variant="box"
                    compact={!isFullscreen}
                    isCompleted={fight.status === "COMPLETED"}
                  />
                </div>

                {/* Те же кнопки на телефоне живут в панели управления
                (FightControls): в портрете — полоса снизу, в альбоме — полоса
                у правого края. */}
                <div className="flex min-w-0 items-start justify-center gap-1.5 sm:justify-end">
                  {!showResultView && fight.status !== "COMPLETED" ? (
                    <Button
                      type="button"
                      onClick={() => void handleUndo()}
                      disabled={!canUndo}
                      tabIndex={canUndo ? undefined : -1}
                      aria-hidden={!canUndo}
                      className={
                        isFullscreen
                          ? `h-10 shrink-0 gap-1 bg-amber-600 px-2.5 text-sm font-semibold text-white hover:bg-amber-700 w-[6.5rem] ${canUndo ? "" : "pointer-events-none invisible"}`
                          : `h-9 shrink-0 gap-1 bg-amber-600 px-2 text-xs font-semibold text-white hover:bg-amber-700 w-[6.5rem] ${canUndo ? "" : "pointer-events-none invisible"}`
                      }
                    >
                      <Undo2 className="h-3.5 w-3.5 shrink-0" />
                      Отмена
                    </Button>
                  ) : null}

                  {fight.status === "COMPLETED" ? (
                    canReopen ? (
                      <div
                        className={
                          isFullscreen
                            ? "flex flex-col items-end gap-1.5"
                            : "flex flex-col items-end gap-1"
                        }
                      >
                        <Button
                          type="button"
                          onClick={() => setPending({ type: "reopen" })}
                          disabled={updatingScores}
                          className={
                            isFullscreen
                              ? "h-10 gap-1.5 bg-amber-600 px-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                              : "h-9 gap-1.5 bg-amber-600 px-2.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                          Отменить результат
                        </Button>
                        <p className="max-w-full text-right text-[11px] leading-snug text-muted-foreground sm:whitespace-nowrap sm:text-xs sm:leading-none">
                          Допускается пересмотр зафиксированного результата боя
                        </p>
                      </div>
                    ) : null
                  ) : (
                    <div
                      className={
                        isFullscreen
                          ? "flex w-full max-w-[23rem] flex-col justify-center gap-1.5"
                          : "flex w-full max-w-[22rem] flex-col justify-center gap-1"
                      }
                    >
                      <div className="grid grid-cols-[1fr_1.45fr_1fr] gap-1.5">
                        <Button
                          onClick={handleStartFight}
                          disabled={!canStart}
                          className={
                            isFullscreen
                              ? "h-10 gap-1 bg-green-600 px-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                              : "h-9 gap-1 bg-green-600 px-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                          }
                          title={
                            eventLocked
                              ? eventLockedReason
                              : (startBlockedReason ?? undefined)
                          }
                        >
                          <Play className="h-3.5 w-3.5 shrink-0" />
                          Старт
                        </Button>

                        {canResume ? (
                          <Button
                            onClick={handleResumeFight}
                            className={
                              isFullscreen
                                ? "h-10 gap-1 bg-green-600 px-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-green-700 max-sm:w-auto max-sm:px-3"
                                : "h-9 gap-1 bg-green-600 px-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-green-700 max-sm:w-auto max-sm:px-3"
                            }
                          >
                            <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                            Возобновить
                          </Button>
                        ) : (
                          <Button
                            onClick={handlePauseFight}
                            disabled={!canPause}
                            className={
                              isFullscreen
                                ? "h-10 gap-1 bg-yellow-600 px-2 text-sm font-semibold text-white hover:bg-yellow-700 disabled:cursor-not-allowed disabled:opacity-40"
                                : "h-9 gap-1 bg-yellow-600 px-1.5 text-xs font-semibold text-white hover:bg-yellow-700 disabled:cursor-not-allowed disabled:opacity-40"
                            }
                          >
                            <Pause className="h-3.5 w-3.5 shrink-0" />
                            Пауза
                          </Button>
                        )}

                        <Button
                          onClick={handleStopClick}
                          disabled={!canStop || requestingStop}
                          className={
                            isFullscreen
                              ? "h-10 gap-1 bg-red-600 px-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                              : "h-9 gap-1 bg-red-600 px-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          }
                        >
                          <Square className="h-3.5 w-3.5 shrink-0" />
                          Стоп
                        </Button>
                      </div>

                      {!isFightRunning && !isFightPaused ? (
                        <div className="mb-1 flex min-h-[1rem] items-center justify-end sm:mb-1.5 sm:min-h-[1.125rem]">
                          {startBlockedReason ? (
                            <p className="max-w-full text-right text-[11px] leading-snug text-muted-foreground sm:whitespace-nowrap sm:text-xs sm:leading-none">
                              {startBlockedReason}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {/* На телефоне корректировка времени вынесена в плавающую
                      панель — здесь только планшеты и десктоп. */}
                      <div className="flex items-center gap-1.5">
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Время
                        </span>
                        <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5">
                          {(
                            [
                              [
                                { s: -1, label: "-1с" },
                                { s: 1, label: "+1с" },
                              ],
                              [
                                { s: -10, label: "-10с" },
                                { s: 10, label: "+10с" },
                              ],
                              [
                                { s: -60, label: "-1мин" },
                                { s: 60, label: "+1мин" },
                              ],
                            ] as const
                          ).map((pair) => (
                            <div key={pair[0].label} className="flex gap-1">
                              {pair.map((item) => (
                                <Button
                                  key={item.label}
                                  type="button"
                                  onClick={() => handleAddTime(item.s)}
                                  disabled={!canEditScores}
                                  className={
                                    isFullscreen
                                      ? "h-7 min-w-0 flex-1 bg-gray-700 px-0 text-[11px] font-semibold text-white hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
                                      : "h-6 min-w-0 flex-1 bg-gray-700 px-0 text-[10px] font-semibold text-white hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
                                  }
                                >
                                  {item.label}
                                </Button>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <div
        style={
          // В полноэкранном режиме карточки идут до самых краёв экрана:
          // отступаем от системных полос и скруглений (в альбоме на iPhone вырез
          // слева, снизу — полоска «домой»), иначе крайний ряд кнопок окажется
          // под ними. Это `max(...)` с обычными отступами: где выреза нет, всё
          // остаётся как было.
          isFullscreen
            ? {
                paddingLeft: `max(${isCompactDesk ? "0.5rem" : "1.25rem"}, env(safe-area-inset-left))`,
                paddingRight: `max(${isCompactDesk ? "0.5rem" : "1.25rem"}, env(safe-area-inset-right))`,
                paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
              }
            : undefined
        }
        className={cn(
          "min-h-0 flex-1 px-3 sm:px-5",
          // На телефоне/в альбоме карточки ужимаются под высоту вьюпорта, но
          // если содержимое всё равно не влезло — его нужно долистать:
          // `overflow-hidden` обрезал нижнюю карточку вместе с кнопками
          // начисления очков, и половина управлений пропадала из доступа.
          // Компактный экран: минимум отступов, чтобы карточки занимали всю
          // площадь под шапкой и управление не проваливалось под панель браузера.
          isCompactDesk
            ? "overflow-y-auto overscroll-contain px-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-1.5"
            : "overflow-y-auto pb-3 pt-4 sm:pt-5 lg:overflow-hidden",
        )}
      >
        {/* Телефон: размеры карточки не меняются — ни масштаба, ни ужимания. В
            портрете влезает только один угол, поэтому он показан целиком, а угол
            переключается табом со счётом обоих (или свайпом по карточке). В
            альбоме влезают оба: они стоят рядом, листается вся область целиком,
            поэтому ряды кнопок у красного и синего всегда на одной высоте. */}
        {/* Режим просмотра заблокированного пульта: только итог боя,
            без единого элемента управления. */}
        {showResultView ? (
          <FightResultView fight={fight} />
        ) : isCompactDesk ? (
          <div className="mx-auto w-full max-w-[90rem]">
            {isPhonePortrait ? (
              <>
                {/* Табы липкие: на низком экране карточка долистывается, а
                    переключатель углов и счёт обоих остаются на виду. */}
                {/* Отступ снизу больше, чем сверху: карточка не должна липнуть к
                    переключателю углов, а в портрете на это есть запас высоты
                    (карточка 483 px при ~754 доступных). */}
                <div className="sticky top-0 z-20 grid grid-cols-2 gap-1.5 bg-gray-50 pb-4 dark:bg-zinc-900">
                  {renderSideTab("P1")}
                  {renderSideTab("P2")}
                </div>
                {/* Свайп влево/вправо меняет угол; тап и вертикальное движение
                    угол не трогают. `touch-pan-y` отдаёт нам горизонтальный жест
                    и оставляет браузеру вертикальную прокрутку. */}
                <div
                  className="touch-pan-y"
                  onTouchStart={onTouchStart}
                  onTouchEnd={onTouchEnd}
                  onTouchCancel={() => {
                    swipeStart.current = null;
                  }}
                  onPointerDown={onPointerDownSwipe}
                  onPointerUp={onPointerUpSwipe}
                >
                  {renderFighterCard(activeSide)}
                  {/* Запас под нижнюю полосу управления: на низком экране
                      карточка долистывается, и её нижний ряд кнопок не должен
                      оказаться под панелью. Плюс немного воздуха между ними. */}
                  <div className="h-[4.75rem]" aria-hidden />
                </div>
              </>
            ) : (
              // В альбоме справа стоит полоса управления — оставляем под неё
              // место, чтобы она не легла на синий угол.
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2 pr-14">
                {renderFighterCard("P1")}
                <div
                  className="flex items-center justify-center px-1.5"
                  aria-hidden
                >
                  <span className="font-extrabold tracking-[0.18em] text-gray-400 dark:text-gray-500">
                    VS
                  </span>
                </div>
                {renderFighterCard("P2")}
              </div>
            )}
          </div>
        ) : (
          // Планшет и десктоп: оба угла рядом, между ними «VS».
          <div className="mx-auto grid h-full min-h-0 max-w-[90rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
            {renderFighterCard("P1")}
            <div
              className="flex items-center justify-center px-2 py-1"
              aria-hidden
            >
              <span className="font-extrabold tracking-[0.18em] text-gray-400 dark:text-gray-500 sm:text-xl lg:text-3xl">
                VS
              </span>
            </div>
            {renderFighterCard("P2")}
          </div>
        )}
      </div>

      {/* Управление боем — только на телефоне/компактном экране: в портрете
          полоса снизу, в альбоме — пришвартованная полоса справа. */}
      {isCompactDesk && showControls && !showResultView ? (
        <FightControls
          variant={isPhonePortrait ? "bar" : "strip"}
          isCompleted={fight.status === "COMPLETED"}
          canReopen={canReopen}
          canUndo={canUndo}
          canStart={canStart}
          canResume={canResume}
          canPause={canPause}
          canStop={canStop}
          startBlockedReason={startBlockedReason}
          requestingStop={requestingStop}
          updatingScores={updatingScores}
          canAdjustTime={canEditScores}
          onStart={handleStartFight}
          onResume={handleResumeFight}
          onPause={handlePauseFight}
          onStop={handleStopClick}
          onUndo={() => void handleUndo()}
          onReopen={() => setPending({ type: "reopen" })}
          onAdjustTime={handleAddTime}
          canGoNext={fight.status === "COMPLETED" && Boolean(nextFight)}
          eventLocked={eventLocked}
          eventLockedReason={eventLockedReason}
          onNext={() => {
            if (nextFight) openNextFight(nextFight.id);
          }}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open && !confirming) {
            if (pending && pending.type !== "reopen") {
              void handleEnsurePaused();
            }
            setPending(null);
          }
        }}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description}
        cancelLabel={confirmCopy?.cancelLabel}
        confirmLabel={confirmCopy?.confirmLabel ?? "Подтвердить"}
        confirmPendingLabel="Сохранение..."
        pending={confirming || updatingScores}
        variant="destructive"
        onConfirm={() => void runPending()}
      />

      <Modal
        open={decisionOpen}
        onOpenChange={(open) => {
          setDecisionOpen(open);
          if (!open) {
            fightDesk.setDecisionReason("");
            setDecisionReasonPreset("");
            void handleEnsurePaused();
          }
        }}
        title="Решение судьи"
        description={
          <>
            Ничья по очкам{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {fight.participant1Score ?? 0}:{fight.participant2Score ?? 0}
            </span>
            . Укажите причину и выберите победителя — бой будет завершён.
          </>
        }
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={() => setDecisionOpen(false)}
            disabled={submittingDecision}
          >
            Отмена
          </Button>
        }
      >
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="judge-decision-reason" required>
              Причина решения
            </Label>
            <Select
              value={decisionReasonPreset || undefined}
              onValueChange={(value) => {
                setDecisionReasonPreset(value);
                if (value === JUDGE_DECISION_REASON_OTHER) {
                  fightDesk.setDecisionReason("");
                } else {
                  fightDesk.setDecisionReason(value);
                }
              }}
              disabled={submittingDecision}
            >
              <SelectTrigger id="judge-decision-reason" className="w-full">
                <SelectValue placeholder="Выберите причину" />
              </SelectTrigger>
              <SelectContent>
                {JUDGE_DECISION_REASON_PRESETS.map((preset) => (
                  <SelectItem key={preset} value={preset}>
                    {preset}
                  </SelectItem>
                ))}
                <SelectItem value={JUDGE_DECISION_REASON_OTHER}>
                  Другое…
                </SelectItem>
              </SelectContent>
            </Select>
            <div className="min-h-9">
              {decisionReasonPreset === JUDGE_DECISION_REASON_OTHER ? (
                <Input
                  value={decisionReason}
                  onChange={(e) => fightDesk.setDecisionReason(e.target.value)}
                  placeholder="Укажите причину"
                  maxLength={255}
                  disabled={submittingDecision}
                  autoFocus
                />
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Победитель</p>
            <div className="grid gap-2">
              <Button
                type="button"
                size="lg"
                className="h-auto justify-start gap-3 whitespace-normal bg-red-600/70 py-3.5 text-left text-white hover:bg-red-600/85 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={
                  submittingDecision ||
                  !fight.participant1 ||
                  !decisionReason.trim()
                }
                onClick={() =>
                  fight.participant1 &&
                  handleSubmitDecision(fight.participant1.id)
                }
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="font-semibold">
                    {fighterName(fight.participant1)}
                  </span>
                  {fight.participant1?.organization ? (
                    <span className="text-xs font-normal text-red-100/80">
                      {fight.participant1.organization}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-lg font-bold tabular-nums">
                  {fight.participant1Score ?? 0}
                </span>
              </Button>
              <Button
                type="button"
                size="lg"
                className="h-auto justify-start gap-3 whitespace-normal bg-blue-600/70 py-3.5 text-left text-white hover:bg-blue-600/85 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={
                  submittingDecision ||
                  !fight.participant2 ||
                  !decisionReason.trim()
                }
                onClick={() =>
                  fight.participant2 &&
                  handleSubmitDecision(fight.participant2.id)
                }
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="font-semibold">
                    {fighterName(fight.participant2)}
                  </span>
                  {fight.participant2?.organization ? (
                    <span className="text-xs font-normal text-blue-100/80">
                      {fight.participant2.organization}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-lg font-bold tabular-nums">
                  {fight.participant2Score ?? 0}
                </span>
              </Button>
            </div>
            {!decisionReason.trim() ? (
              <p className="text-xs text-muted-foreground">
                Сначала выберите причину — затем победителя.
              </p>
            ) : null}
          </div>
        </div>
      </Modal>
    </div>
  );
}
