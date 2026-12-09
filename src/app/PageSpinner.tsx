import { useTranslation } from 'react-i18next';
import { Spinner } from '@/shared/ui/misc';

export function PageSpinner() {
  const { t } = useTranslation();
  return <Spinner label={t('common.loading')} />;
}
