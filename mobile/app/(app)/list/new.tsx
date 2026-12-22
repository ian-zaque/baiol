import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { CurrencyField } from '@/components/CurrencyField';
import { PrimaryButton, Screen, TextField, Title } from '@/components/ui';
import { showAlert } from '@/lib/alert';
import { hostCreateList } from '@/lib/host-actions';
import { translateError, useI18n } from '@/lib/i18n';

export default function NewListScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onCreate() {
    if (!name.trim()) {
      showAlert(t('nameRequired'), t('giveListName'));
      return;
    }
    try {
      setLoading(true);
      const list = await hostCreateList({
        name: name.trim(),
        description: description.trim(),
        currency,
      });
      await queryClient.invalidateQueries({ queryKey: ['lists'] });
      router.replace(`/(app)/list/${list.id}`);
    } catch (error) {
      showAlert(t('couldNotCreateList'), translateError((error as Error).message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>{t('newGroceryList')}</Title>
        <TextField
          label={t('name')}
          value={name}
          onChangeText={setName}
          placeholder={t('placeholderListName')}
          autoCapitalize="sentences"
        />
        <TextField
          label={t('description')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('placeholderListDescription')}
          autoCapitalize="sentences"
          multiline
        />
        <CurrencyField value={currency} onChange={setCurrency} />
        <PrimaryButton label={t('createList')} onPress={() => void onCreate()} loading={loading} />
      </ScrollView>
    </Screen>
  );
}
