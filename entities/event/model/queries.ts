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
    }
  }
`;

export const GET_EVENT = gql`
query Event($eventId: ID!) {
  event(id: $eventId) {
    id
    title
    description
    date
    location
    imageUrl
    createdAt
    updatedAt
  }
}
`;
