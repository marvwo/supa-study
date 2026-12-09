import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/shared/ui/toastStore';
import { Button } from '@/shared/ui/Button';

/** Meldet „offline bereit“ und bietet bei neuer Version ein Update an. */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (offlineReady) {
      toast.success(t('pwa.offlineReady'));
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady, t]);

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="card animate-rise fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 p-3 pl-4"
    >
      <p className="flex-1 text-sm font-medium">{t('pwa.updateAvailable')}</p>
      <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
        {t('pwa.later')}
      </Button>
      <Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>
        {t('pwa.update')}
      </Button>
    </div>
  );
}
