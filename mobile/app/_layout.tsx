import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { bindHostQueryClient, startHostSync, stopHostSync } from '@/lib/host-sync';

export { ErrorBoundary } from 'expo-router';

const screenOptions = {
  headerShown: false,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: '#121212' },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontWeight: '700' as const, color: '#FFFFFF' },
  contentStyle: { backgroundColor: '#121212' },
};

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    bindHostQueryClient(queryClient);
    startHostSync();
    return () => stopHostSync();
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="join/[token]" options={{ headerShown: true, title: 'Shared list' }} />
      </Stack>
    </QueryClientProvider>
  );
}
