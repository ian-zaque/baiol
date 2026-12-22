import * as Clipboard from 'expo-clipboard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import {
  Body,
  Card,
  GhostButton,
  PrimaryButton,
  Screen,
  Title,
  useTheme,
} from '@/components/ui';
import { confirmAction, showAlert } from '@/lib/alert';
import { shareLinksFor } from '@/lib/api';
import { placeholders } from '@/lib/catalog';
import { hostRotateShare } from '@/lib/host-actions';
import { getHostList } from '@/lib/local-store';
import { asParam } from '@/lib/params';

export default function ShareListScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = asParam(idParam);
  const theme = useTheme();
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['list', id],
    queryFn: () => getHostList(id!),
    enabled: Boolean(id),
  });

  async function copy(value: string) {
    await Clipboard.setStringAsync(value);
    showAlert('Copied', 'Anyone with this link can open and edit the list while this device has Baiol open.');
  }

  const token = listQuery.data?.shareToken ?? '';
  const links = token ? shareLinksFor(token) : null;

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>Share this list</Title>
        <Body>{placeholders.shareBlurb}</Body>
        <Card>
          <Text style={{ fontWeight: '700', color: theme.muted, marginBottom: 8, fontSize: 12 }}>
            APP LINK
          </Text>
          <Text selectable style={{ color: theme.text, fontSize: 15 }}>
            {links?.app_link || 'Loading…'}
          </Text>
        </Card>
        <PrimaryButton
          label="Copy link"
          onPress={() => void copy(links?.app_link || links?.web_link || '')}
          disabled={!links}
        />
        {links?.web_link ? (
          <>
            <Card>
              <Text style={{ fontWeight: '700', color: theme.muted, marginBottom: 8, fontSize: 12 }}>
                WEB LINK
              </Text>
              <Text selectable style={{ color: theme.text, fontSize: 15 }}>
                {links.web_link}
              </Text>
            </Card>
            <GhostButton label="Copy web link" onPress={() => void copy(links.web_link)} />
          </>
        ) : null}
        <GhostButton
          danger
          label="Reset link"
          onPress={() =>
            confirmAction(
              'Reset share link?',
              'People with the old link will lose access.',
              'Reset',
              () => {
                if (!id) return;
                void hostRotateShare(id)
                  .then(async () => {
                    await queryClient.invalidateQueries({ queryKey: ['list', id] });
                    showAlert('Link reset', 'The old link no longer works.');
                  })
                  .catch((error: Error) => showAlert('Could not reset link', error.message));
              },
            )
          }
        />
      </ScrollView>
    </Screen>
  );
}
