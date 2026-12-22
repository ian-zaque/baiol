import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { CurrencyField } from '@/components/CurrencyField';
import { PrimaryButton, Screen, TextField, Title } from '@/components/ui';
import { showAlert } from '@/lib/alert';
import { placeholders } from '@/lib/catalog';
import { hostCreateList } from '@/lib/host-actions';

export default function NewListScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onCreate() {
    if (!name.trim()) {
      showAlert('Name required', 'Give this list a name.');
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
      showAlert('Could not create list', (error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>New grocery list</Title>
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder={placeholders.listName}
          autoCapitalize="sentences"
        />
        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder={placeholders.listDescription}
          autoCapitalize="sentences"
          multiline
        />
        <CurrencyField value={currency} onChange={setCurrency} />
        <PrimaryButton label="Create list" onPress={() => void onCreate()} loading={loading} />
      </ScrollView>
    </Screen>
  );
}
