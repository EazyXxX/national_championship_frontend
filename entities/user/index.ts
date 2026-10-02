export {
  signIn,
  signUp,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getMe,
} from "./api/auth";
export type { SignUpInput, UserProfile } from "./api/auth";
export { deleteAccount } from "./api/deleteAccount";
export {
  getPublicProfile,
  updateProfile,
  uploadAvatar,
  removeAvatar,
  uploadIdDoc,
  removeIdDoc,
  getIdDocStatus,
  fetchIdDocBlob,
} from "./api/profile";
export type { PublicUserProfile, UpdateProfileInput } from "./api/profile";
export {
  listUsers,
  getUserProfile,
  updateUserRoles,
  USERS_LIST_PAGE_SIZE,
} from "./api/usersAdmin";
export type {
  UpdateUserRolesInput,
  PaginatedUsers,
  ListUsersQuery,
} from "./api/usersAdmin";
export { useMe } from "./model/useMe";
export { useAuthReady } from "./model/useAuthReady";
export { usePublicProfile } from "./model/usePublicProfile";
export { useUserProfile } from "./model/useUserProfile";
export {
  saveMeSnapshot,
  loadMeSnapshot,
  clearMeSnapshot,
} from "./model/meSnapshot";
export { usePermissionsStore } from "./permissions/store/permissionsStore";
export {
  isPlatformAdmin,
  isEventOwner,
  canAccessEventAdmin,
} from "./lib/adminAccess";
export { default as IdDocumentUploader } from "./ui/IdDocumentUploader";
