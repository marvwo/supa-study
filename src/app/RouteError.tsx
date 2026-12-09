import { Compass, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/misc';

export function RouteError() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-xl p-6">
      <EmptyState
        icon={<TriangleAlert className="size-8" />}
        title={t('errors.unexpectedTitle')}
        text={t('errors.unexpectedText')}
        action={
          <Button variant="primary" onClick={() => window.location.assign('/')}>
            {t('errors.reload')}
          </Button>
        }
      />
    </main>
  );
}

export function NotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<Compass className="size-8" />}
      title={t('errors.notFoundTitle')}
      text={t('errors.notFoundText')}
      action={
        <ButtonLink to="/" variant="primary">
          {t('nav.home')}
        </ButtonLink>
      }
    />
  );
}
