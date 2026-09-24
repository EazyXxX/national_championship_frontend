export type UserProfile = {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  idDoc?: string | null;
  organization?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  emailVerified: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isJudge: boolean;
  isRegistrar: boolean;
  /** Согласие 152-ФЗ: когда подтверждено (null — не подтверждалось). */
  consentAt?: string | null;
  /** Версия редакции политики, с которой ознакомился пользователь. */
  consentVersion?: string | null;
  /** Когда согласие отозвано (null — действует). */
  consentRevokedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};
