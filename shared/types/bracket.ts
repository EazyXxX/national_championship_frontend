// 代码位置：[shared/types/bracket.ts](./shared/types/bracket.ts)
export interface BracketFight {
  id: string;
  participant1: BracketParticipant | null;
  participant2: BracketParticipant | null;
  winner: BracketParticipant | null;
  status: string;
  scheduledTime?: string;
  mat?: {
    id: string;
    name: string;
  };
  round: number;
  position: number;
  isFinal?: boolean;
  participant1Score?: number;
  participant2Score?: number;
}

export interface BracketParticipant {
  id: string;
  lastName: string;
  firstName: string;
  middleName?: string;
  organization?: string;
}
