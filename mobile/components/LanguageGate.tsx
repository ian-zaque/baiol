import { Redirect, useSegments } from 'expo-router';
import { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function LanguageGate({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { ready, hasChosenLanguage } = useI18n();
  const segments = useSegments();
  const root = segments[0];
  const onJoin = root === 'join';
  const onLanguage = root === 'language';

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.background,
        }}>
        <ActivityIndicator color={theme.tint} />
      </View>
    );
  }

  if (!hasChosenLanguage && !onJoin && !onLanguage) {
    return <Redirect href="/language" />;
  }

  if (hasChosenLanguage && onLanguage) {
    return <Redirect href="/" />;
  }

  return <>{children}</>;
}
