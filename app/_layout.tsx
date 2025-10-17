import { ApolloProvider, useQuery } from '@apollo/client/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import 'react-native-reanimated';
import client, { REFRESH_TOKEN_MUTATION } from '../lib/apolloClient';
import { ME_QUERY } from '../lib/meQuery';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthCheck() {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  const { data, error, loading, refetch } = useQuery(ME_QUERY, {
    fetchPolicy: 'cache-and-network',
  });

  const checkAuth = useCallback(async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      console.log('Access token:', accessToken ? 'Mavjud' : 'Yo‘q');
      console.log('Refresh token:', refreshToken ? 'Mavjud' : 'Yo‘q');

      if (!accessToken || !refreshToken) {
        console.log('Tokenlar yo‘q, login sahifasiga');
        router.replace('/login');
        return;
      }

      console.log('ME_QUERY javobi:', { data, error, loading });

      if (!loading && (!data?.me?.username || error)) {
        console.log('ME_QUERY null yoki xato, refreshToken sinovi...');
        try {
          const { data: refreshData, errors } = await client.mutate({
            mutation: REFRESH_TOKEN_MUTATION,
            variables: { input: { refreshToken } },
            context: { headers: { 'Content-Type': 'application/json' } },
          });

          console.log('Refresh javobi:', { refreshData, errors });

          if (errors || !refreshData?.refresh?.access_token) {
            console.warn('⚠️ Refresh token muvaffaqiyatsiz, login sahifasiga');
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
            router.replace('/login');
            return;
          }

          const newAccess = refreshData.refresh.access_token;
          console.info('✅ Yangi access token olindi:', newAccess.substring(0, 20) + '...');
          await AsyncStorage.setItem('accessToken', newAccess);

          // ME_QUERY ni qayta yuborish
          const { data: refetchedData } = await refetch();
          console.log('Refetch javobi:', refetchedData);

          if (refetchedData?.me?.username) {
            console.log('✅ Refetch muvaffaqiyatli, tabs sahifasiga');
            router.replace('/(tabs)');
          } else {
            console.warn('⚠️ Refetchdan keyin ham null, login sahifasiga');
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
            router.replace('/login');
          }
        } catch (err) {
          console.error('Refresh xatosi:', err);
          await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
          router.replace('/login');
        }
        return;
      }

      if (!loading && data?.me?.username) {
        console.log('✅ Foydalanuvchi autentifikatsiyadan o‘tdi, tabs sahifasiga');
        router.replace('/(tabs)');
      }
    } catch (err) {
      console.error('Auth tekshiruv xatosi:', err);
      router.replace('/login');
    } finally {
      setIsReady(true);
      await SplashScreen.hideAsync();
    }
  }, [data, error, loading, router, refetch]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (!isReady) {
    return null;
  }

  return null;
}

export default function RootLayout() {
  return (
    <ApolloProvider client={client}>
      <ThemeProvider value={DefaultTheme}>
        <Stack
          initialRouteName="(tabs)"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        <AuthCheck />
        <StatusBar style="dark" />
      </ThemeProvider>
    </ApolloProvider>
  );
}