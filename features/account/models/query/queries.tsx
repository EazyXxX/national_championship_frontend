import { gql } from "@apollo/client";

export const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      name
      avatar
      organization
      gender
      dateOfBirth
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
