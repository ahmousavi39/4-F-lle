import { useAppSelector } from '../hook';
import { selectLanguage } from '../../features/settings/settingsSlice';
import translations, { Locale, AppTranslations, SUPPORTED_LOCALES } from './translations';

/** Languages that are written right-to-left. */
const RTL_LOCALES: Locale[] = ['ar', 'fa'];

/**
 * Returns the translated UI strings for the currently selected language.
 * Falls back to English if the selected language is not in the supported list.
 */
export const useTranslation = (): AppTranslations => {
  const language = useAppSelector(selectLanguage);
  const key = language?.key as Locale;
  return translations[key] ?? translations['en'];
};

/**
 * Returns RTL layout helpers for the currently selected language.
 *
 * - `isRTL`    — true for Arabic and Persian
 * - `dirStyle` — `{ direction: 'rtl' }` or `{}`, apply to root containers
 *                so React Native mirrors all flex layouts automatically
 */
export const useRTL = (): { isRTL: boolean; dirStyle: object } => {
  const language = useAppSelector(selectLanguage);
  const isRTL = RTL_LOCALES.includes(language?.key as Locale);
  return {
    isRTL,
    dirStyle: isRTL ? { direction: 'rtl' } : {},
  };
};

/**
 * Replaces {s} placeholder in a template string.
 * Example: formatTemplate("Continue in {s}s", 3) → "Continue in 3s"
 */
export const formatTemplate = (template: string, value: number | string): string => {
  return template.replace('{s}', String(value));
};

export { SUPPORTED_LOCALES };
export type { Locale, AppTranslations };
