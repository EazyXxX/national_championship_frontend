export type WeightCategoryDto = {
  id: string;
  externalId: string;
  weight: number;
  isOpen: boolean;
  label: string;
  gender: string;
  ageGroup: {
    id: string;
    name: string;
    minAge: number;
    maxAge: number;
  };
  discipline: {
    id: string;
    name: string;
    displayName: string;
  };
};

export type ParticipantDto = {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  dateOfBirth: string;
  gender: string;
  weight: number;
  organization?: string | null;
  phone?: string | null;
  email?: string | null;
};

export type CompetitionRegistrationDto = {
  id: string;
  participant: ParticipantDto;
  weightCategory: WeightCategoryDto;
  status: string;
  isPaid: boolean;
  registrationDate: string;
};

export type CreateParticipantInput = {
  firstName: string;
  lastName: string;
  middleName?: string | null;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | string;
  weight: number;
  organization?: string | null;
  phone?: string | null;
  email?: string | null;
};

export type UpdateParticipantInput = Partial<CreateParticipantInput>;
