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
    isSuperAdmin
    isJudge
  }
}
`;

export const GET_USER = gql`
  query GetUser($userId: ID!) {
    user(id: $userId) {
      id
      name
      email
      avatar
      createdAt
      updatedAt
      isAdmin
    }
  }
`;
