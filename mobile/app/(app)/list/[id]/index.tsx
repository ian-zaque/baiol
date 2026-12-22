import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { IconButton } from '@/components/Icon';
import { ListEditor } from '@/components/ListEditor';
import { useTheme } from '@/components/ui';
import { hostCreateItem, hostDeleteItem, hostUpdateItem } from '@/lib/host-actions';
import { useI18n } from '@/lib/i18n';
import { asParam } from '@/lib/params';
import { useHostList } from '@/lib/use-host-list';

export default function ListDetailScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = asParam(idParam);
  const theme = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { listQuery, presence, selfId } = useHostList(id);
  const { t } = useI18n();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: listQuery.data?.name ?? t('list'),
      headerRight: () => (
        <View style={{ flexDirection: 'row', marginRight: 4 }}>
          <IconButton
            name="share"
            label={t('share')}
            color={theme.text}
            onPress={() => router.push(`/(app)/list/${id}/share`)}
          />
          <IconButton
            name="edit"
            label={t('editList')}
            color={theme.text}
            onPress={() => router.push(`/(app)/list/${id}/edit`)}
          />
        </View>
      ),
    });
  }, [id, listQuery.data?.name, navigation, router, t, theme.text]);

  return (
    <ListEditor
      listQuery={listQuery}
      queryKey={['list', id]}
      presence={presence}
      selfId={selfId}
      onCreateItem={async (values) => {
        await hostCreateItem(id!, values);
        await queryClient.invalidateQueries({ queryKey: ['list', id] });
        await queryClient.invalidateQueries({ queryKey: ['lists'] });
      }}
      onUpdateItem={async (itemId, values) => {
        await hostUpdateItem(id!, itemId, values);
        await queryClient.invalidateQueries({ queryKey: ['list', id] });
        await queryClient.invalidateQueries({ queryKey: ['lists'] });
      }}
      onDeleteItem={async (itemId) => {
        await hostDeleteItem(id!, itemId);
        await queryClient.invalidateQueries({ queryKey: ['list', id] });
        await queryClient.invalidateQueries({ queryKey: ['lists'] });
      }}
    />
  );
}
