import { gql } from "@apollo/client";

export const GET_ME = gql`
query Me {
  me {
    id
    email
    name
    avatar
    createdAt
    updatedAt
    isAdmin
  }
}
`;
