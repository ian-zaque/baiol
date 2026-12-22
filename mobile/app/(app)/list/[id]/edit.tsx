import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import { CurrencyField } from '@/components/CurrencyField';
import { GhostButton, Screen, TextField, Title, useTheme } from '@/components/ui';
import { confirmAction, showAlert } from '@/lib/alert';
import { hostDeleteList, hostUpdateList } from '@/lib/host-actions';
import { translateError, useI18n } from '@/lib/i18n';
import { getHostList } from '@/lib/local-store';
import { asParam } from '@/lib/params';
import { PublicList } from '@/lib/types';

export default function EditListScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = asParam(idParam);
  const theme = useTheme();
  const listQuery = useQuery({
    queryKey: ['list', id],
    queryFn: () => getHostList(id!),
    enabled: Boolean(id),
  });

  if (listQuery.isLoading || !listQuery.data || !id) {
    return (
      <Screen>
        <ActivityIndicator color={theme.tint} style={{ marginTop: 48 }} />
      </Screen>
    );
  }

  return <EditListForm id={id} list={listQuery.data} />;
}

function EditListForm({ id, list }: { id: string; list: PublicList }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [name, setName] = useState(list.name);
  const [description, setDescription] = useState(list.description);
  const [currency, setCurrency] = useState<string | null>(list.currency ?? 'BRL');
  const skipFirstSave = useRef(true);

  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    if (!name.trim()) return;
    void hostUpdateList(id, {
      name: name.trim(),
      description: description.trim(),
      currency: currency ?? 'BRL',
    })
      .then(async () => {
        await queryClient.invalidateQueries({ queryKey: ['list', id] });
        await queryClient.invalidateQueries({ queryKey: ['lists'] });
      })
      .catch((error: Error) => showAlert(t('couldNotUpdateList'), translateError(error.message)));
  }, [currency, description, id, name, queryClient, t]);

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>{t('editList')}</Title>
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
        <GhostButton
          danger
          label={t('deleteList')}
          onPress={() =>
            confirmAction(
              t('deleteList'),
              t('deleteListMessage'),
              t('delete'),
              () => {
                void hostDeleteList(id)
                  .then(async () => {
                    await queryClient.invalidateQueries({ queryKey: ['lists'] });
                    router.replace('/(app)/(tabs)');
                  })
                  .catch((error: Error) =>
                    showAlert(t('couldNotDeleteList'), translateError(error.message)),
                  );
              },
            )
          }
        />
      </ScrollView>
    </Screen>
  );
}
