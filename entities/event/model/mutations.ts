import { gql } from '@apollo/client';

export const CREATE_EVENT = gql`
  mutation CreateEvent($title: String!, $description: String!, $date: DateTime!, $location: String!, $imageUrl: String, $imageUrls: [String!]) {
    createEvent(title: $title, description: $description, date: $date, location: $location, imageUrl: $imageUrl, imageUrls: $imageUrls) {
      id
      title
      date
      location
      imageUrl
      imageUrls
      description
    }
  }
`;

export const UPDATE_EVENT = gql`
  mutation UpdateEvent($id: ID!, $title: String!, $description: String!, $date: DateTime!, $location: String!, $imageUrl: String, $imageUrls: [String!]) {
    updateEvent(id: $id, title: $title, description: $description, date: $date, location: $location, imageUrl: $imageUrl, imageUrls: $imageUrls) {
      id
      title
      date
      location
      imageUrl
      imageUrls
      description
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_EVENT = gql`
  mutation DeleteEvent($id: ID!) {
    deleteEvent(id: $id) {
      id
    }
  }
`;

export const END_EVENT = gql`
  mutation EndEvent($id: ID!) {
    endEvent(id: $id) {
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

export const REGISTER_FOR_EVENT = gql`
  mutation Mutation($eventId: ID!) {
    registerForEvent(eventId: $eventId) {
      id
      isPaid
      event {
        id
        title
      }
    }
  }
`;

export const UNREGISTER_FROM_EVENT = gql`
  mutation UnregisterFromEvent($eventId: ID!) {
    unregisterFromEvent(eventId: $eventId) {
      event {
        title
        id
      }
      user {
        name
        id
      }
    }
  }
`;

export const UPDATE_EVENT_REGISTRATION = gql`
  mutation UpdateEventRegistration($id: ID!, $isPaid: Boolean) {
    updateEventRegistration(id: $id, isPaid: $isPaid) {
      id
      isPaid
      user {
        id
        name
        email
      }
      event {
        id
        title
      }
    }
  }
`;

export const DELETE_EVENT_REGISTRATION = gql`
  mutation DeleteEventRegistration($id: ID!) {
    deleteEventRegistration(id: $id) {
      id
      user {
        id
        name
        email
      }
      event {
        id
        title
      }
    }
  }
`;
