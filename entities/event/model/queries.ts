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
