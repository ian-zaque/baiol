import { ScrollView, Text } from 'react-native';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Body, Screen, Title, useTheme } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function SettingsScreen() {
  const theme = useTheme();
  const { locale, setLanguage, t } = useI18n();

  return (
    <Screen inset>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <Title>{t('settings')}</Title>
        <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800', marginBottom: 8 }}>
          {t('language')}
        </Text>
        <Body>{t('languageSavedHint')}</Body>
        <LanguagePicker
          value={locale}
          onChange={(next) => {
            void setLanguage(next);
          }}
        />
      </ScrollView>
    </Screen>
  );
}
