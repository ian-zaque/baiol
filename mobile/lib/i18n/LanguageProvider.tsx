import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import {
  applyLocale,
  LANGUAGE_STORE_KEY,
  localeFromLanguageCode,
  t,
  type Locale,
  isLocale,
} from '@/lib/i18n/translate';
import type { MessageKey } from '@/lib/i18n/messages';

type LanguageContextValue = {
  ready: boolean;
  locale: Locale;
  hasChosenLanguage: boolean;
  setLanguage: (locale: Locale) => Promise<void>;
  previewLanguage: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function deviceLocale(): Locale {
  try {
    return localeFromLanguageCode(getLocales()[0]?.languageCode);
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');
  const [hasChosenLanguage, setHasChosenLanguage] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORE_KEY);
        if (cancelled) return;
        if (isLocale(saved)) {
          applyLocale(saved);
          setLocale(saved);
          setHasChosenLanguage(true);
        } else {
          const detected = deviceLocale();
          applyLocale(detected);
          setLocale(detected);
          setHasChosenLanguage(false);
        }
      } catch {
        const detected = deviceLocale();
        applyLocale(detected);
        if (!cancelled) {
          setLocale(detected);
          setHasChosenLanguage(false);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const previewLanguage = useCallback((next: Locale) => {
    applyLocale(next);
    setLocale(next);
  }, []);

  const setLanguage = useCallback(async (next: Locale) => {
    applyLocale(next);
    setLocale(next);
    setHasChosenLanguage(true);
    await AsyncStorage.setItem(LANGUAGE_STORE_KEY, next);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      ready,
      locale,
      hasChosenLanguage,
      setLanguage,
      previewLanguage,
      t: (key, vars) => t(key, vars),
    }),
    [hasChosenLanguage, locale, previewLanguage, ready, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useI18n must be used within LanguageProvider');
  }
  return context;
}
