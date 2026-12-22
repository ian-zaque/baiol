import { Stack } from 'expo-router';
import { useI18n } from '@/lib/i18n';

export default function ListStackLayout() {
  const { t } = useI18n();
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: '#121212' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700', color: '#FFFFFF' },
        contentStyle: { backgroundColor: '#121212' },
      }}>
      <Stack.Screen name="new" options={{ title: t('newList'), headerTitle: '' }} />
      <Stack.Screen name="[id]" options={{ headerShown: false }} />
    </Stack>
  );
}
