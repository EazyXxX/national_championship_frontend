import { gql } from "@apollo/client";

export const GET_DISCIPLINES = gql`
  query Disciplines {
    disciplines {
      id
      name
      displayName
    }
  }
`;

export const FIND_WEIGHT_CATEGORY = gql`
  query FindWeightCategory($age: Int!, $weight: Float!, $gender: Gender!, $disciplineId: ID!) {
    findWeightCategory(age: $age, weight: $weight, gender: $gender, disciplineId: $disciplineId) {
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
        dateOfBirth
        gender
        weight
      }
      weightCategory {
        id
        label
        weight
        gender
        ageGroup {
          name
        }
        discipline {
          displayName
        }
      }
      status
      registrationDate
    }
  }
`;


