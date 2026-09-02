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
  createdAt: string;
  updatedAt: string;
};
