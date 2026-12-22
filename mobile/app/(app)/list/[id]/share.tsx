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
import { hostRotateShare } from '@/lib/host-actions';
import { translateError, useI18n } from '@/lib/i18n';
import { getHostList } from '@/lib/local-store';
import { asParam } from '@/lib/params';

export default function ShareListScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = asParam(idParam);
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const listQuery = useQuery({
    queryKey: ['list', id],
    queryFn: () => getHostList(id!),
    enabled: Boolean(id),
  });

  async function copy(value: string) {
    await Clipboard.setStringAsync(value);
    showAlert(t('copied'), t('copiedMessage'));
  }

  const token = listQuery.data?.shareToken ?? '';
  const links = token ? shareLinksFor(token) : null;

  return (
    <Screen variant="form">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Title>{t('shareThisList')}</Title>
        <Body>{t('shareBlurb')}</Body>
        <Card>
          <Text style={{ fontWeight: '700', color: theme.muted, marginBottom: 8, fontSize: 12 }}>
            {t('appLink')}
          </Text>
          <Text selectable style={{ color: theme.text, fontSize: 15 }}>
            {links?.app_link || t('loading')}
          </Text>
        </Card>
        <PrimaryButton
          label={t('copyLink')}
          onPress={() => void copy(links?.app_link || links?.web_link || '')}
          disabled={!links}
        />
        {links?.web_link ? (
          <>
            <Card>
              <Text style={{ fontWeight: '700', color: theme.muted, marginBottom: 8, fontSize: 12 }}>
                {t('webLink')}
              </Text>
              <Text selectable style={{ color: theme.text, fontSize: 15 }}>
                {links.web_link}
              </Text>
            </Card>
            <GhostButton label={t('copyWebLink')} onPress={() => void copy(links.web_link)} />
          </>
        ) : null}
        <GhostButton
          danger
          label={t('resetLink')}
          onPress={() =>
            confirmAction(
              t('resetShareLink'),
              t('resetShareLinkMessage'),
              t('reset'),
              () => {
                if (!id) return;
                void hostRotateShare(id)
                  .then(async () => {
                    await queryClient.invalidateQueries({ queryKey: ['list', id] });
                    showAlert(t('linkReset'), t('linkResetMessage'));
                  })
                  .catch((error: Error) =>
                    showAlert(t('couldNotResetLink'), translateError(error.message)),
                  );
              },
            )
          }
        />
      </ScrollView>
    </Screen>
  );
}
