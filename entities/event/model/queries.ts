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
      createdAt
      updatedAt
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
