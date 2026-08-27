import { gql } from "@apollo/client";

/** @deprecated import from `@/entities/participant/model/disciplines` */
export { DISCIPLINES } from "./disciplines";

/** @deprecated use Nest REST `findWeightCategory` */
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

/** @deprecated use Nest REST `getCompetitionRegistrationsByEvent` */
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


