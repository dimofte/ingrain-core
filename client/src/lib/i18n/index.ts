/**
 * i18n initialization module
 * Configures i18next for Expo (native + web) with English baseline
 */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './en';

const i18nInstance = i18next;

i18nInstance
  .use(initReactI18next)
  .init({
    resources: {
      en,
    },
    lng: 'en',
    fallbackLng: 'en',
    compatibilityJSON: 'v4', // Required for React Native
    react: {
      useSuspense: false, // Avoid Suspense-related runtime/test issues
    },
    interpolation: {
      escapeValue: false, // React already escapes values
    },
  })
  .catch((error) => {
    console.error('i18n initialization failed:', error);
  });

export const i18n = i18nInstance;
