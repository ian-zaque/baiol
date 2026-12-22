import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { useTheme } from '@/components/ui';
import { LANGUAGE_OPTIONS, type Locale } from '@/lib/i18n';

export function LanguagePicker({
  value,
  onChange,
}: {
  value: Locale;
  onChange: (locale: Locale) => void;
}) {
  const theme = useTheme();

  return (
    <View style={{ gap: 8 }}>
      {LANGUAGE_OPTIONS.map((option) => {
        const selected = option.locale === value;
        return (
          <Pressable
            key={option.locale}
            onPress={() => onChange(option.locale)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.nativeName}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: pressed || selected ? theme.elevated : theme.card,
              borderRadius: 8,
              paddingHorizontal: 16,
              paddingVertical: 16,
            })}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
              {option.nativeName}
            </Text>
            {selected ? <Icon name="check" color={theme.tint} size={22} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
