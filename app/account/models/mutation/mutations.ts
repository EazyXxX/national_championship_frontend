import { gql } from "@apollo/client";

export const UPDATE_AVATAR_MUTATION = gql`
  mutation UpdateAvatar($avatar: String!) {
    updateAvatar(avatar: $avatar) {
      id
      avatar
    }
  }
`;

export const ADD_USER_AVATAR_MUTATION = gql`
  mutation AddUserAvatar($avatarUrl: String!) {
    addUserAvatar(avatarUrl: $avatarUrl) {
      avatar
      name
    }
  }
`;

export const DELETE_USER_AVATAR_MUTATION = gql`
  mutation DeleteUserAvatar {
    deleteUserAvatar {
      id
    }
  }
`;

export const UPDATE_ID_DOCUMENT_MUTATION = gql`
  mutation UpdateIdDocument($idDocumentUrl: String!) {
    updateIdDocument(idDocumentUrl: $idDocumentUrl) {
      id
      idDocumentUrl
    }
  }
`;
