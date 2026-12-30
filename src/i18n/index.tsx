import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setRequestLanguage } from '@/src/api/client';
import { queryClient } from '@/src/lib/query-client';

import { en } from './en';
import { hi } from './hi';
import { ml } from './ml';
import { ta } from './ta';

export type Language = 'en' | 'hi' | 'ta' | 'ml';

export const DEFAULT_LANGUAGE: Language = 'en';
export const LANGUAGE_STORAGE_KEY = '@kerala-lottery:language';

export interface LanguageOption {
  value: Language;
  label: string;
  nativeLabel: string;
  apiTag: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { value: 'en', label: 'English', nativeLabel: 'English', apiTag: 'en' },
  { value: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', apiTag: 'hi' },
  { value: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', apiTag: 'ta' },
  { value: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', apiTag: 'ml' },
];

type TranslationParams = Record<string, string | number>;
type TranslationTable = Record<string, string>;

const TRANSLATIONS: Record<Language, TranslationTable> = {
  en: en as TranslationTable,
  hi: hi as TranslationTable,
  ta: ta as TranslationTable,
  ml: ml as TranslationTable,
};

let currentLanguage: Language = DEFAULT_LANGUAGE;

setRequestLanguage('en');

export function getCurrentLanguage(): Language {
  return currentLanguage;
}

export function getCurrentApiLanguage(): string {
  return LANGUAGE_OPTIONS.find((option) => option.value === currentLanguage)?.apiTag ?? 'en';
}

export function isLanguage(value: string | null | undefined): value is Language {
  return value === 'en' || value === 'hi' || value === 'ta' || value === 'ml';
}

export function translate(language: Language, key: string, params?: TranslationParams): string {
  const template = TRANSLATIONS[language][key] ?? (en as TranslationTable)[key] ?? key;
  if (!params) return template;
  return Object.entries(params).reduce(
    (value, [name, replacement]) => value.replaceAll(`{${name}}`, String(replacement)),
    template,
  );
}

interface I18nContextValue {
  language: Language;
  apiLanguage: string;
  languageOption: LanguageOption;
  options: readonly LanguageOption[];
  setLanguage: (language: Language) => void;
  t: (key: string, params?: TranslationParams) => string;
  /** 语言气泡（我方 UI）是否打开；由页头胶囊切换，选完/切 tab 收起。 */
  bubbleOpen: boolean;
  toggleBubble: () => void;
  closeBubble: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const [bubbleOpen, setBubbleOpen] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (!active || !isLanguage(stored) || stored === currentLanguage) return;
        currentLanguage = stored;
        setRequestLanguage(getCurrentApiLanguage());
        setLanguageState(stored);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    if (next === currentLanguage) return;
    currentLanguage = next;
    setRequestLanguage(getCurrentApiLanguage());
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
    queryClient.invalidateQueries().catch(() => undefined);
    if (typeof document !== 'undefined') document.documentElement.lang = next;
  }, []);

  const toggleBubble = useCallback(() => setBubbleOpen((open) => !open), []);
  const closeBubble = useCallback(() => setBubbleOpen(false), []);

  useEffect(() => {
    if (typeof document !== 'undefined') document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(() => {
    const option = LANGUAGE_OPTIONS.find((candidate) => candidate.value === language) ?? LANGUAGE_OPTIONS[0];
    return {
      language,
      apiLanguage: option.apiTag,
      languageOption: option,
      options: LANGUAGE_OPTIONS,
      setLanguage,
      t: (key, params) => translate(language, key, params),
      bubbleOpen,
      toggleBubble,
      closeBubble,
    };
  }, [language, setLanguage, bubbleOpen, toggleBubble, closeBubble]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
