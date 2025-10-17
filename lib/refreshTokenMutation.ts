import { gql } from '@apollo/client';

export const REFRESH_TOKEN_MUTATION = gql`
  mutation Refresh($input: RefreshInput!) {
    refresh(input: $input) {
      access_token
    }
  }
`;