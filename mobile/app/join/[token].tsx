import { useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IconButton } from '@/components/Icon';
import { LanguagePicker } from '@/components/LanguagePicker';
import { ListEditor } from '@/components/ListEditor';
import { Body, Screen, Sheet, Title, useTheme } from '@/components/ui';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { asParam } from '@/lib/params';
import { ListStatus } from '@/lib/types';
import { useSharedList } from '@/lib/use-shared-list';

export default function JoinListScreen() {
  const { token: tokenParam } = useLocalSearchParams<{ token: string }>();
  const token = asParam(tokenParam);
  const router = useRouter();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { locale, setLanguage, t } = useI18n();
  const { listQuery, status, presence, selfId, canEdit } = useSharedList(token);
  const [languageOpen, setLanguageOpen] = useState(false);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: listQuery.data?.name ?? t('sharedList'),
          headerRight: () => (
            <View style={{ flexDirection: 'row', marginRight: 4 }}>
              <IconButton
                name="settings"
                label={t('language')}
                color={theme.text}
                onPress={() => setLanguageOpen(true)}
              />
              <IconButton
                name="exit"
                label={t('exit')}
                color={theme.text}
                onPress={() => router.replace('/')}
              />
            </View>
          ),
        }}
      />
      <Sheet
        visible={languageOpen}
        onClose={() => setLanguageOpen(false)}
        background={theme.background}>
        <Title>{t('language')}</Title>
        <Body>{t('languageSavedHint')}</Body>
        <LanguagePicker
          value={locale}
          onChange={(next) => {
            void setLanguage(next);
            setLanguageOpen(false);
          }}
        />
      </Sheet>
      <StatusBanner status={status} />
      {status === 'deleted' ? (
        <Screen variant="form">
          <Title>{t('listDeleted')}</Title>
          <Body>{t('guestDeletedMessage')}</Body>
        </Screen>
      ) : status === 'offline' && !listQuery.data && !listQuery.isLoading ? (
        <Screen variant="form">
          <Title>{t('hostOffline')}</Title>
          <Body>{t('guestOfflineMessage')}</Body>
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
            try {
              const list = await api.createSharedItem(token!, values);
              queryClient.setQueryData(['shared', token], { ...list, status: 'online' });
            } catch (error) {
              await queryClient.invalidateQueries({ queryKey: ['shared', token] });
              throw error;
            }
          }}
          onUpdateItem={async (itemId, values) => {
            try {
              const list = await api.updateSharedItem(token!, itemId, values);
              queryClient.setQueryData(['shared', token], { ...list, status: 'online' });
            } catch (error) {
              await queryClient.invalidateQueries({ queryKey: ['shared', token] });
              throw error;
            }
          }}
          onDeleteItem={async (itemId) => {
            try {
              await api.deleteSharedItem(token!, itemId);
              await queryClient.invalidateQueries({ queryKey: ['shared', token] });
            } catch (error) {
              await queryClient.invalidateQueries({ queryKey: ['shared', token] });
              throw error;
            }
          }}
        />
      )}
    </>
  );
}

function StatusBanner({ status }: { status: ListStatus }) {
  const theme = useTheme();
  const { t } = useI18n();
  const label =
    status === 'online'
      ? t('guestOnline')
      : status === 'deleted'
        ? t('guestDeleted')
        : t('guestOffline');
  const detail =
    status === 'online'
      ? t('hostOnlineDetail')
      : status === 'deleted'
        ? t('guestDeletedMessage')
        : t('guestOfflineMessage');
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
