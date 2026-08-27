import { gql } from "@apollo/client";

/** @deprecated Nest REST under `@/entities/participant/api/*` */
export const CREATE_PARTICIPANT = gql`
  mutation CreateParticipant(
    $firstName: String!
    $lastName: String!
    $middleName: String!
    $dateOfBirth: DateTime!
    $gender: Gender!
    $weight: Float!
    $organization: String
    $phone: String
    $email: String
    $emergencyContact: String
    $medicalInfo: String
  ) {
    createParticipant(
      firstName: $firstName
      lastName: $lastName
      middleName: $middleName
      dateOfBirth: $dateOfBirth
      gender: $gender
      weight: $weight
      organization: $organization
      phone: $phone
      email: $email
      emergencyContact: $emergencyContact
      medicalInfo: $medicalInfo
    ) {
      id
      firstName
      lastName
      middleName
      dateOfBirth
      gender
      weight
      organization
      phone
      email
    }
  }
`;

export const REGISTER_FOR_COMPETITION = gql`
  mutation RegisterForCompetition(
    $participantId: ID!
    $eventId: ID!
    $weightCategoryId: ID!
  ) {
    registerForCompetition(
      participantId: $participantId
      eventId: $eventId
      weightCategoryId: $weightCategoryId
    ) {
      id
      participant {
        id
        firstName
        lastName
        middleName
        dateOfBirth
        gender
        weight
      }
      weightCategory {
        id
        label
        weight
        isOpen
        gender
        ageGroup {
          name
        }
        discipline {
          displayName
        }
      }
      status
      isPaid
      registrationDate
    }
  }
`;

export const UPDATE_PARTICIPANT = gql`
  mutation UpdateParticipant(
    $id: ID!
    $firstName: String
    $lastName: String
    $middleName: String
    $dateOfBirth: DateTime
    $gender: Gender
    $weight: Float
    $organization: String
    $phone: String
    $email: String
  ) {
    updateParticipant(
      id: $id
      firstName: $firstName
      lastName: $lastName
      middleName: $middleName
      dateOfBirth: $dateOfBirth
      gender: $gender
      weight: $weight
      organization: $organization
      phone: $phone
      email: $email
    ) {
      id
      firstName
      lastName
      middleName
      dateOfBirth
      gender
      weight
      organization
      phone
      email
    }
  }
`;

export const UPDATE_COMPETITION_REGISTRATION = gql`
  mutation UpdateCompetitionRegistration(
    $id: ID!
    $weightCategoryId: ID
    $status: RegistrationStatus
    $isPaid: Boolean
  ) {
    updateCompetitionRegistration(
      id: $id
      weightCategoryId: $weightCategoryId
      status: $status
      isPaid: $isPaid
    ) {
      id
      participant {
        id
        firstName
        lastName
        middleName
        dateOfBirth
        gender
        weight
      }
      weightCategory {
        id
        label
        weight
        isOpen
        gender
        ageGroup {
          name
        }
        discipline {
          displayName
        }
      }
      status
      isPaid
      registrationDate
    }
  }
`;

export const UNREGISTER_FROM_COMPETITION = gql`
  mutation UnregisterFromCompetition($id: ID!) {
    unregisterFromCompetition(id: $id) {
      id
      participant {
        id
        firstName
        lastName
        middleName
      }
      event {
        id
      }
    }
  }
`;


