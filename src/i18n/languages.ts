import type { LanguageType } from '../types';

export interface LanguageInfo {
  code: LanguageType;
  name: string;
  nativeName: string;
}

export const LANGUAGES: Partial<Record<LanguageType, LanguageInfo>> = {
  ceb: { code: 'ceb', name: 'Cebuano', nativeName: 'Bisaya' },
  en: { code: 'en', name: 'English', nativeName: 'English' },
};

export const DEFAULT_LANGUAGE: LanguageType = 'en';
