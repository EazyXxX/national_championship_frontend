import { gql } from "@apollo/client";

export const GET_ALL_EVENTS = gql`
  query Events {
    events {
      description
      title
      id
      date
      location
      imageUrl
      imageUrls
      isOver
    }
  }
`;

export const GET_EVENT = gql`
  query GetEvent($eventId: ID!) {
    event(id: $eventId) {
      id
      title
      description
      date
      location
      imageUrl
      imageUrls
      isOver
      createdAt
      updatedAt
      createdBy {
        id
      }
    }
  }
`;

export const GET_EVENT_PARTICIPANTS = gql`
  query EventParticipants($eventId: ID!) {
    eventParticipants(eventId: $eventId) {
      id
      name
      isAdmin
      avatar
    }
  }
`;

export const GET_EVENT_REGISTRATIONS_BY_EVENT = gql`
  query EventRegistrationsByEvent($eventId: ID!) {
    eventRegistrationsByEvent(eventId: $eventId) {
      id
      createdAt
      isPaid
      user {
        id
        name
        email
        avatar
        organization
        gender
        dateOfBirth
      }
      event {
        id
        title
      }
    }
  }
`;

/** @deprecated use Nest REST `getMyJudgeEvents` */
export const GET_MY_JUDGE_EVENTS = gql`
  query MyJudgeEvents {
    myJudgeEvents {
      id
      title
      description
      date
      location
      imageUrl
      imageUrls
      isOver
      createdAt
      updatedAt
    }
  }
`;
