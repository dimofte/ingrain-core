/**
 * i18n initialization module
 * Configures i18next for Expo (native + web) with English baseline
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './en';

i18n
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

export { i18n };
export { useTranslation } from 'react-i18next';
