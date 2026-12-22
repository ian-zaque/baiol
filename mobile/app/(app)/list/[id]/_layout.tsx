import { Stack } from 'expo-router';
import { useI18n } from '@/lib/i18n';

export default function ListIdLayout() {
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
      <Stack.Screen name="index" options={{ title: t('list') }} />
      <Stack.Screen name="edit" options={{ title: t('editList'), headerTitle: '' }} />
      <Stack.Screen name="share" options={{ title: t('shareList'), headerTitle: '' }} />
    </Stack>
  );
}
