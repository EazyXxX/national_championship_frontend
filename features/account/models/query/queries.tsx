import { gql } from "@apollo/client";

export const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      name
      avatar
      createdAt
      updatedAt
      registrations {
        event {
          title
          id
          location
          date
          imageUrl
        }
      }
    }
  }
`;
