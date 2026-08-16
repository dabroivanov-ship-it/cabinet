import i18n, { type ResourceLanguage } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import ruResources from './locales/ru.json';
import { importWithChunkRetry } from './utils/chunkLoad';

/** Russian is bundled inline — avoids a separate chunk fetch on login (Telegram cache issues). */
const localeLoaders: Record<string, () => Promise<{ default: ResourceLanguage }>> = {
  en: () => importWithChunkRetry(() => import('./locales/en.json')),
  zh: () => importWithChunkRetry(() => import('./locales/zh.json')),
  fa: () => importWithChunkRetry(() => import('./locales/fa.json')),
};

const SUPPORTED_LANGS = ['ru', ...Object.keys(localeLoaders)];
const FALLBACK_LNG = 'ru';

const loadedLanguages = new Set<string>(['ru']);

async function loadLanguage(lng: string): Promise<void> {
  if (lng === FALLBACK_LNG || loadedLanguages.has(lng)) return;

  const loader = localeLoaders[lng];
  if (!loader) return;

  const mod = await loader();
  if (!mod || typeof mod !== 'object' || !('default' in mod) || mod.default == null) {
    throw new Error('ChunkLoadError: locale bundle missing default export');
  }
  i18n.addResourceBundle(lng, 'translation', mod.default, true, true);
  loadedLanguages.add(lng);
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: FALLBACK_LNG,
    supportedLngs: SUPPORTED_LANGS,
    partialBundledLanguages: true,
    resources: {
      ru: { translation: ruResources },
    },

    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'cabinet_language',
    },

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: false,
    },

    showSupportNotice: false,
  });

// Lazy-load non-Russian locales on startup when needed
const detectedLng = i18n.language?.split('-')[0] || FALLBACK_LNG;
if (detectedLng !== FALLBACK_LNG) {
  void loadLanguage(detectedLng);
}

i18n.on('languageChanged', (lng: string) => {
  const code = lng.split('-')[0];
  void loadLanguage(code);
});

export default i18n;
