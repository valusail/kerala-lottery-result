import { Platform } from 'react-native';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VConsole } from 'react-native-vconsole';

import { PlaceholderScreen } from '@/src/components/PlaceholderScreen';
import { queryClient } from '@/src/lib/query-client';
import { Colors } from '@/src/theme';
import { ToastHost } from '@/src/lib/toast';
import { getCurrentLanguage, I18nProvider, translate } from '@/src/i18n';

export const unstable_settings = { anchor: '(tabs)' };

const isVConsoleEnabled = Platform.OS === 'android' && process.env.EXPO_PUBLIC_ENABLE_VCONSOLE === '1';

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const language = getCurrentLanguage();
  return (
    <PlaceholderScreen onRetry={retry} retryLabel={translate(language, 'common.retry')}>
      {translate(language, 'error.unexpected')}
    </PlaceholderScreen>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="draw-list" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="draw-detail" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="lottery-history" options={{ animation: 'slide_from_right' }} />
          </Stack>
          <ToastHost />
          {isVConsoleEnabled ? <VConsole enable /> : null}
        </I18nProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
