import { useTranslation } from 'react-i18next';

export function useLanguage() {
  const { i18n, t } = useTranslation();
  const bisaya = i18n.resolvedLanguage === 'ceb';
  return {
    bisaya,
    copy: (english: string, cebuano: string) => (bisaya ? cebuano : english),
    label: (english: string) =>
      t('labels.' + english, { defaultValue: english }),
  };
}
