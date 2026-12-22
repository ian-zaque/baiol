import { useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { IconButton } from '@/components/Icon';
import { ListEditor } from '@/components/ListEditor';
import { Body, Screen, Title, useTheme } from '@/components/ui';
import { api } from '@/lib/api';
import { placeholders } from '@/lib/catalog';
import { asParam } from '@/lib/params';
import { ListStatus } from '@/lib/types';
import { useSharedList } from '@/lib/use-shared-list';

export default function JoinListScreen() {
  const { token: tokenParam } = useLocalSearchParams<{ token: string }>();
  const token = asParam(tokenParam);
  const router = useRouter();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { listQuery, status, presence, selfId, canEdit } = useSharedList(token);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: listQuery.data?.name ?? 'Shared list',
          headerRight: () => (
            <IconButton
              name="exit"
              label="Exit"
              color={theme.text}
              onPress={() => router.replace('/')}
            />
          ),
        }}
      />
      <StatusBanner status={status} />
      {status === 'deleted' && !listQuery.data ? (
        <Screen variant="form">
          <Title>List deleted</Title>
          <Body>{placeholders.guestDeleted}</Body>
        </Screen>
      ) : status === 'offline' && !listQuery.data && !listQuery.isLoading ? (
        <Screen variant="form">
          <Title>Host offline</Title>
          <Body>{placeholders.guestOffline}</Body>
        </Screen>
      ) : (
        <ListEditor
          listQuery={listQuery}
          queryKey={['shared', token]}
          presence={presence}
          selfId={selfId}
          readOnly={!canEdit}
          onRename={
            canEdit
              ? async (name) => {
                  const list = await api.updateSharedList(token!, { name });
                  queryClient.setQueryData(['shared', token], { ...list, status: 'online' });
                }
              : undefined
          }
          onCreateItem={async (values) => {
            const list = await api.createSharedItem(token!, values);
            queryClient.setQueryData(['shared', token], { ...list, status: 'online' });
          }}
          onUpdateItem={async (itemId, values) => {
            const list = await api.updateSharedItem(token!, itemId, values);
            queryClient.setQueryData(['shared', token], { ...list, status: 'online' });
          }}
          onDeleteItem={async (itemId) => {
            await api.deleteSharedItem(token!, itemId);
            await queryClient.invalidateQueries({ queryKey: ['shared', token] });
          }}
        />
      )}
    </>
  );
}

function StatusBanner({ status }: { status: ListStatus }) {
  const theme = useTheme();
  const label =
    status === 'online'
      ? placeholders.guestOnline
      : status === 'deleted'
        ? placeholders.guestDeletedLabel
        : placeholders.guestOfflineLabel;
  const detail =
    status === 'online'
      ? 'The host is online. Changes save on the host device.'
      : status === 'deleted'
        ? placeholders.guestDeleted
        : placeholders.guestOffline;
  const color = status === 'online' ? theme.tint : status === 'deleted' ? theme.danger : theme.muted;

  return (
    <View
      style={{
        backgroundColor: theme.card,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
      }}>
      <Text style={{ color, fontWeight: '800', fontSize: 13, letterSpacing: 0.4 }}>
        {label.toUpperCase()}
      </Text>
      <Text style={{ color: theme.muted, marginTop: 4 }}>{detail}</Text>
    </View>
  );
}
