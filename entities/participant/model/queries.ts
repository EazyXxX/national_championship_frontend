import { gql } from "@apollo/client";

// Константы дисциплин (не нужно загружать с бэкенда)
export const DISCIPLINES = {
  TRADITIONAL: {
    name: "traditional",
    displayName: "Традиционный панкратион",
  },
  CLASSICAL: {
    name: "classical",
    displayName: "Классический панкратион",
  },
} as const;

export const FIND_WEIGHT_CATEGORY = gql`
  query FindWeightCategory($age: Int!, $weight: Float!, $gender: Gender!, $disciplineName: String!) {
    findWeightCategory(age: $age, weight: $weight, gender: $gender, disciplineName: $disciplineName) {
      id
      externalId
      weight
      isOpen
      label
      gender
      ageGroup {
        id
        name
        minAge
        maxAge
      }
      discipline {
        id
        name
        displayName
      }
    }
  }
`;

export const GET_COMPETITION_REGISTRATIONS_BY_EVENT = gql`
  query CompetitionRegistrationsByEvent($eventId: ID!) {
    competitionRegistrationsByEvent(eventId: $eventId) {
      id
      participant {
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
      weightCategory {
        id
        externalId
        label
        weight
        isOpen
        gender
        ageGroup {
          name
        }
        discipline {
          id
          name
          displayName
        }
      }
      status
      isPaid
      registrationDate
    }
  }
`;


