export type BracketParticipant = {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  organization?: string | null;
};

export type BracketFight = {
  id: string;
  round: number;
  position: number;
  isFinal: boolean;
  isBye: boolean;
  /** Явные ссылки на матчи-фидеры (single elimination как дерево). */
  parentFight1Id?: string | null;
  parentFight2Id?: string | null;
  scheduledTime: string | null;
  status: string;
  participant1: BracketParticipant | null;
  participant2: BracketParticipant | null;
  winner: BracketParticipant | null;
  participant1Score?: number;
  participant2Score?: number;
  mat: { id: string; name: string; number: number } | null;
  judge?: { id: string; firstName: string; lastName: string } | null;
};

export type WeightCategoryView = {
  id?: string;
  label: string;
  weight?: number;
  gender: "MALE" | "FEMALE" | string;
  ageGroup: { id?: string; name: string; minAge?: number; maxAge?: number };
  discipline: { id?: string; name?: string; displayName: string };
};

export type BracketDto = {
  id: string;
  bracketSize: number;
  startTime?: string | null;
  createdAt?: string;
  weightCategory: WeightCategoryView;
  fights: BracketFight[];
};

export type MatJudgeAssignment = {
  id: string;
  role?: string | null;
  judge: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
  };
};

export type MatDto = {
  id: string;
  name: string;
  number: number;
  eventId?: string;
  judges: MatJudgeAssignment[];
  createdAt?: string;
  updatedAt?: string;
};

export type JudgeDto = {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type FightDto = {
  id: string;
  bracketId: string;
  round: number;
  position: number;
  isFinal: boolean;
  isBye: boolean;
  status: string;
  scheduledTime: string | null;
  actualStartTime: string | null;
  actualEndTime: string | null;
  pausedAt: string | null;
  totalPausedDuration: number;
  participant1Score: number;
  participant2Score: number;
  participant1Penalty: number;
  participant2Penalty: number;
  participant1Submission: boolean;
  participant2Submission: boolean;
  judgeDecision: boolean;
  judgeDecisionReason: string | null;
  participant1: BracketParticipant | null;
  participant2: BracketParticipant | null;
  winner: Pick<BracketParticipant, "id" | "firstName" | "lastName"> | null;
  mat: {
    id: string;
    name: string;
    number?: number;
    judges?: unknown[];
  } | null;
  /**
   * Судья боя. `id` — запись судьи, а `userId` — её пользователь: сравнивать
   * с текущим пользователем нужно именно `userId` (см. useJudgeEventAccess).
   */
  judge: {
    id: string;
    userId?: string | null;
    firstName: string;
    lastName: string;
  } | null;
  bracket?: {
    id: string;
    weightCategory?: WeightCategoryView;
  };
};

/** Категория, для которой сетка не построена, — с причиной на русском. */
export type SkippedCategory = {
  weightCategoryId: string;
  /** Готовая причина от бэкенда («В категории меньше 2 участников…»). */
  reason: string;
  /** Человекочитаемая метка: «53 кг · Ж». */
  label: string;
  /** Сколько участников нашлось в категории. */
  participantsCount: number;
};

/** Что вернул POST /events/:id/brackets/generate. */
export type BracketGenerationResult = {
  eventId: string;
  generated: Array<{ weightCategoryId: string; bracketId: string }>;
  skipped: SkippedCategory[];
};
