import { gql } from "@apollo/client";

export const CREATE_PARTICIPANT = gql`
  mutation CreateParticipant(
    $firstName: String!
    $lastName: String!
    $dateOfBirth: DateTime!
    $gender: Gender!
    $weight: Float!
    $phone: String
    $email: String
    $emergencyContact: String
    $medicalInfo: String
  ) {
    createParticipant(
      firstName: $firstName
      lastName: $lastName
      dateOfBirth: $dateOfBirth
      gender: $gender
      weight: $weight
      phone: $phone
      email: $email
      emergencyContact: $emergencyContact
      medicalInfo: $medicalInfo
    ) {
      id
      firstName
      lastName
      dateOfBirth
      gender
      weight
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
      }
      weightCategory {
        id
        label
        weight
      }
      status
      registrationDate
    }
  }
`;


