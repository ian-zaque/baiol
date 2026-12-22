import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Body, PrimaryButton, Screen, Title } from '@/components/ui';
import { useI18n, type Locale } from '@/lib/i18n';

export default function LanguageScreen() {
  const router = useRouter();
  const { locale, previewLanguage, setLanguage, t } = useI18n();
  const [selected, setSelected] = useState<Locale>(locale);
  const [saving, setSaving] = useState(false);

  function onSelect(next: Locale) {
    setSelected(next);
    previewLanguage(next);
  }

  async function onContinue() {
    try {
      setSaving(true);
      await setLanguage(selected);
      router.replace('/');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Title>{t('chooseLanguage')}</Title>
        <Body>{t('chooseLanguageHint')}</Body>
        <LanguagePicker value={selected} onChange={onSelect} />
        <PrimaryButton
          label={t('continue')}
          onPress={() => void onContinue()}
          loading={saving}
        />
      </ScrollView>
    </Screen>
  );
}
