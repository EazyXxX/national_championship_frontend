import { gql } from '@apollo/client';

export const CREATE_EVENT = gql`
  mutation CreateEvent($title: String!, $description: String!, $date: DateTime!, $location: String!, $imageUrl: String) {
    createEvent(title: $title, description: $description, date: $date, location: $location, imageUrl: $imageUrl) {
      id
      title
      date
      location
      imageUrl
      description
    }
  }
`;

export const UPDATE_EVENT = gql`
  mutation UpdateEvent($id: ID!, $title: String!, $description: String!, $date: DateTime!, $location: String!, $imageUrl: String) {
    updateEvent(id: $id, title: $title, description: $description, date: $date, location: $location, imageUrl: $imageUrl) {
      id
      title
      date
      location
      imageUrl
      description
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
