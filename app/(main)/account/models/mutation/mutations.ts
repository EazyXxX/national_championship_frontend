import { gql } from "@apollo/client";

export const UPDATE_AVATAR_MUTATION = gql`
  mutation UpdateAvatar($avatar: String!) {
    updateAvatar(avatar: $avatar) {
      id
      avatar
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
  mutation UpdateIdDoc($idDoc: String!) {
    updateIdDoc(idDoc: $idDoc) {
      id
      idDoc
    }
  }
`;

export const DELETE_USER_ID_DOC_MUTATION = gql`
  mutation DeleteUserIdDoc {
    deleteUserIdDoc {
      id
      idDoc
    }
  }
`;
