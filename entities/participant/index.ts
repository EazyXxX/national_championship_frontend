export { createParticipant, updateParticipant } from "./api/participants";
export { findWeightCategory } from "./api/categories";
export {
  getCompetitionRegistrationsByEvent,
  registerForCompetition,
  updateCompetitionRegistration,
  updateCompetitionRegistrationStatus,
  unregisterFromCompetition,
} from "./api/competitionRegistrations";
export type {
  WeightCategoryDto,
  ParticipantDto,
  CreateParticipantInput,
  UpdateParticipantInput,
  CompetitionRegistrationDto,
} from "./model/types";
export { useCompetitionRegistrations } from "./model/useCompetitionRegistrations";
export { isSamePersonAsCompetitionReg } from "./model/athlete";
export { DISCIPLINES, genderShort } from "./model/disciplines";
