import { ApolloClient, InMemoryCache, createHttpLink, from, gql } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { RetryLink } from '@apollo/client/link/retry';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';

// Muhit o'zgaruvchilari
const GRAPHQL_URL = process.env.REACT_NATIVE_API_URL || 'http://192.168.1.17:9090/graphql';

// HTTP Link
const httpLink = createHttpLink({
  uri: GRAPHQL_URL,
});

// Autentifikatsiya uchun header
const authLink = setContext(async (_, { headers }) => {
  try {
    const accessToken = await AsyncStorage.getItem('accessToken');
    return {
      headers: {
        ...headers,
        authorization: accessToken ? `Bearer ${accessToken}` : '',
      },
    };
  } catch (error) {
    console.error('AsyncStorage xatosi (authLink):', error);
    return { headers };
  }
});

// Refresh Token mutation
export const REFRESH_TOKEN_MUTATION = gql`
  mutation Refresh($input: RefreshInput!) {
    refresh(input: $input) {
      access_token
    }
  }
`;

// Xatolarni boshqarish va token yangilash
const errorLink = onError(({ graphQLErrors, networkError, operation, forward, response }) => {
  console.log('err ----> ', graphQLErrors, networkError, operation);
  console.log('Operation javobi:', response, operation.getContext().response);
  console.log('Response data:', response?.data);

  // Unauthorized xatosini tekshirish
  const isUnauthorized =
    (networkError && networkError.statusCode === 401) ||
    (graphQLErrors &&
      graphQLErrors.some(
        (err) =>
          err.message === 'Unauthorized' ||
          err.message.includes('token') ||
          err.message.includes('expired') ||
          err.extensions?.code === 'UNAUTHENTICATED' ||
          err.extensions?.code === 'UNAUTHORIZED'
      ));

  // Null javobni tekshirish
  const isNullResponse =
    response?.data &&
    (response.data.me === null ||
     response.data.products === null ||
     response.data[operation.operationName.toLowerCase()] === null);

  if (isUnauthorized || isNullResponse) {
    console.log('🔄 Unauthorized yoki null javob aniqlandi, refresh boshlanmoqda...');
    return new Promise((resolve, reject) => {
      (async () => {
        try {
          const refreshToken = await AsyncStorage.getItem('refreshToken');
          console.log('Saqlangan refresh token:', refreshToken ? 'Mavjud' : 'Yo‘q');

          if (!refreshToken) {
            console.warn('❌ Refresh token yo‘q, login sahifasiga');
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
            return reject(new Error('No refresh token'));
          }

          // JWT muddatini tekshirish
          let isRefreshValid = true;
          try {
            const decoded = jwtDecode(refreshToken);
            if (decoded.exp * 1000 < Date.now()) {
              console.warn('❌ Refresh token muddati tugagan');
              isRefreshValid = false;
            }
          } catch (e) {
            console.warn('JWT dekod xatosi, refresh davom etmoqda:', e);
          }

          if (!isRefreshValid) {
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
            return reject(new Error('Refresh token expired'));
          }

          // Refresh so'rovi
          console.log('Refresh mutation yuborilmoqda...');
          const { data, errors } = await client.mutate({
            mutation: REFRESH_TOKEN_MUTATION,
            variables: { input: { refreshToken } },
            context: { headers: { 'Content-Type': 'application/json' } },
          });

          console.log('Refresh javobi:', { data, errors });

          if (errors || !data?.refresh?.access_token) {
            console.warn('⚠️ Token yangilash muvaffaqiyatsiz');
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
            return reject(new Error('Refresh token failed'));
          }

          const newAccess = data.refresh.access_token;
          console.info('✅ Yangi access token olindi:', newAccess.substring(0, 20) + '...');
          await AsyncStorage.setItem('accessToken', newAccess);

          // Yangi token bilan so'rovni qayta yuborish
          operation.setContext(({ headers = {} }) => ({
            headers: {
              ...headers,
              authorization: `Bearer ${newAccess}`,
            },
          }));

          resolve(forward(operation));
        } catch (err) {
          console.error('Refresh jarayonida xato:', err);
          await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
          reject(err);
        }
      })();
    });
  }

  // Boshqa xatolar uchun davom etish
  if (networkError) {
    console.log('Tarmoq xatosi, retryLink ishlaydi:', networkError);
  }
  return forward(operation);
});

// Qayta urinish linki
const retryLink = new RetryLink({
  attempts: {
    max: 3,
    retryIf: (error, operation) => {
      const isAuthError = operation.getContext().response?.status === 401;
      return !!error && !isAuthError;
    },
  },
});

// Apollo Client sozlamasi
const client = new ApolloClient({
  link: from([retryLink, errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
    query: {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
    mutate: {
      errorPolicy: 'all',
    },
  },
});

export default client;